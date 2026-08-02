import * as SQLite from 'expo-sqlite';

import { completeTask } from '@/lib/tasks-api';
import { createListItem, toggleListItem } from '@/lib/lists-api';
import { getSupabaseClient } from '@/lib/supabase';

const DB_NAME = 'huddleup-offline';

export type OfflineMutationKind = 'complete_task' | 'toggle_list_item' | 'create_list_item';

export interface OfflineMutation {
  readonly id: string;
  readonly circleId: string;
  readonly kind: OfflineMutationKind;
  readonly payload: Record<string, unknown>;
  readonly createdAt: string;
}

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  dbPromise ??= SQLite.openDatabaseAsync(DB_NAME).then(async (db) => {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS offline_mutations (
        id TEXT PRIMARY KEY NOT NULL,
        circle_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        payload TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `);
    return db;
  });
  return dbPromise;
}

export async function enqueueOfflineMutation(
  mutation: Omit<OfflineMutation, 'createdAt'>,
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO offline_mutations (id, circle_id, kind, payload, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    mutation.id,
    mutation.circleId,
    mutation.kind,
    JSON.stringify(mutation.payload),
    new Date().toISOString(),
  );
}

export async function listOfflineMutations(circleId?: string): Promise<OfflineMutation[]> {
  const db = await getDb();
  const rows = circleId
    ? await db.getAllAsync<{
        id: string;
        circle_id: string;
        kind: OfflineMutationKind;
        payload: string;
        created_at: string;
      }>(
        `SELECT id, circle_id, kind, payload, created_at
         FROM offline_mutations
         WHERE circle_id = ?
         ORDER BY created_at ASC`,
        circleId,
      )
    : await db.getAllAsync<{
        id: string;
        circle_id: string;
        kind: OfflineMutationKind;
        payload: string;
        created_at: string;
      }>(
        `SELECT id, circle_id, kind, payload, created_at
         FROM offline_mutations
         ORDER BY created_at ASC`,
      );

  return rows.map((row) => ({
    id: row.id,
    circleId: row.circle_id,
    kind: row.kind,
    payload: JSON.parse(row.payload) as Record<string, unknown>,
    createdAt: row.created_at,
  }));
}

async function removeMutation(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(`DELETE FROM offline_mutations WHERE id = ?`, id);
}

export interface OfflineReplayResult {
  readonly replayed: number;
  readonly dropped: number;
  readonly failed: number;
}

/** Replay queued mutations. Drops entries that fail authorization. */
export async function replayOfflineMutations(circleId?: string): Promise<OfflineReplayResult> {
  const client = getSupabaseClient();
  const pending = await listOfflineMutations(circleId);
  let replayed = 0;
  let dropped = 0;
  let failed = 0;

  for (const mutation of pending) {
    try {
      switch (mutation.kind) {
        case 'complete_task':
          await completeTask(client, String(mutation.payload.taskId));
          break;
        case 'toggle_list_item':
          await toggleListItem(client, {
            itemId: String(mutation.payload.itemId),
            completed: Boolean(mutation.payload.completed),
            ...(typeof mutation.payload.expectedVersion === 'number'
              ? { expectedVersion: mutation.payload.expectedVersion }
              : {}),
          });
          break;
        case 'create_list_item':
          await createListItem(client, {
            listId: String(mutation.payload.listId),
            title: String(mutation.payload.title),
            ...(typeof mutation.payload.quantity === 'number'
              ? { quantity: mutation.payload.quantity }
              : {}),
            ...(typeof mutation.payload.unit === 'string' ? { unit: mutation.payload.unit } : {}),
          });
          break;
      }

      await removeMutation(mutation.id);
      replayed += 1;
    } catch (error) {
      let code = '';
      if (error && typeof error === 'object' && 'code' in error) {
        const raw = error.code;
        if (typeof raw === 'string') {
          code = raw;
        }
      }

      if (code === 'forbidden' || code === 'task_not_found' || code === 'list_item_not_found') {
        await removeMutation(mutation.id);
        dropped += 1;
        continue;
      }

      failed += 1;
    }
  }

  return { replayed, dropped, failed };
}

export async function countPendingMutations(circleId?: string): Promise<number> {
  const db = await getDb();
  const row = circleId
    ? await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) as count FROM offline_mutations WHERE circle_id = ?`,
        circleId,
      )
    : await db.getFirstAsync<{ count: number }>(`SELECT COUNT(*) as count FROM offline_mutations`);
  return row?.count ?? 0;
}
