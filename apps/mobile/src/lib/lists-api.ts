import {
  invokeFunction,
  type FunctionResult,
  type HuddleUpSupabaseClient,
} from '@huddleup/api-client';
import type { ContentVisibility, ListType, TaskPriority } from '@huddleup/domain';
import type { ListItemRow, ListRow, ProfileRow } from '@huddleup/types';
import {
  createListItemRequestSchema,
  createListRequestSchema,
  setShoppingNowRequestSchema,
  toggleListItemRequestSchema,
} from '@huddleup/validation';

import { friendlyQueryMessage, messageFromFunctionResult } from '@/lib/errors';

export class ListsApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'ListsApiError';
    this.code = code;
  }
}

function unwrapFunctionResult<T>(result: FunctionResult<T>): T {
  if (!result.ok) {
    throw new ListsApiError(result.error.code, messageFromFunctionResult(result));
  }
  return result.data;
}

function throwQueryError(error: { message: string; code?: string }): never {
  throw new ListsApiError(error.code ?? 'query_failed', friendlyQueryMessage(error));
}

export interface ListItemView {
  readonly item: ListItemRow;
  readonly completedByDisplayName: string | null;
}

export interface ListWithItems {
  readonly list: ListRow;
  readonly items: readonly ListItemView[];
}

export interface CreateListInput {
  readonly circleId: string;
  readonly name: string;
  readonly listType?: ListType;
  readonly visibility?: ContentVisibility;
  readonly visibilityMemberIds?: readonly string[];
  readonly pinned?: boolean;
}

export interface CreateListItemInput {
  readonly listId: string;
  readonly title: string;
  readonly quantity?: number;
  readonly unit?: string;
  readonly category?: string;
  readonly note?: string;
  readonly priority?: TaskPriority;
  readonly assigneeMemberId?: string;
}

export async function createList(
  client: HuddleUpSupabaseClient,
  input: CreateListInput,
): Promise<string> {
  const parsed = createListRequestSchema.parse(input);
  const result = await invokeFunction<{ listId: string }>(client, 'create-list', parsed);
  const data = unwrapFunctionResult(result);
  return data.listId;
}

export async function createListItem(
  client: HuddleUpSupabaseClient,
  input: CreateListItemInput,
): Promise<string> {
  const parsed = createListItemRequestSchema.parse(input);
  const result = await invokeFunction<{ itemId: string }>(client, 'create-list-item', parsed);
  const data = unwrapFunctionResult(result);
  return data.itemId;
}

export async function toggleListItem(
  client: HuddleUpSupabaseClient,
  input: {
    readonly itemId: string;
    readonly completed: boolean;
    readonly expectedVersion?: number;
  },
): Promise<boolean> {
  const parsed = toggleListItemRequestSchema.parse(input);
  const result = await invokeFunction<{ updated: boolean }>(client, 'toggle-list-item', parsed);
  const data = unwrapFunctionResult(result);
  return data.updated;
}

export async function setShoppingNow(
  client: HuddleUpSupabaseClient,
  listId: string,
  active: boolean,
): Promise<void> {
  const parsed = setShoppingNowRequestSchema.parse({ listId, active });
  const result = await invokeFunction<{ active: boolean }>(client, 'set-shopping-now', parsed);
  unwrapFunctionResult(result);
}

export async function listCircleLists(
  client: HuddleUpSupabaseClient,
  circleId: string,
): Promise<ListRow[]> {
  const { data, error } = await client
    .from('lists')
    .select('*')
    .eq('circle_id', circleId)
    .order('pinned', { ascending: false })
    .order('updated_at', { ascending: false });

  if (error) {
    throwQueryError(error);
  }

  return data;
}

export async function getActiveShoppingList(
  client: HuddleUpSupabaseClient,
  circleId: string,
): Promise<ListRow | null> {
  const { data, error } = await client
    .from('lists')
    .select('*')
    .eq('circle_id', circleId)
    .eq('shopping_now_active', true)
    .maybeSingle();

  if (error) {
    throwQueryError(error);
  }

  return data;
}

export async function getListWithItems(
  client: HuddleUpSupabaseClient,
  listId: string,
): Promise<ListWithItems | null> {
  const { data: list, error: listError } = await client
    .from('lists')
    .select('*')
    .eq('id', listId)
    .maybeSingle();

  if (listError) {
    throwQueryError(listError);
  }

  if (!list) {
    return null;
  }

  const { data: items, error: itemsError } = await client
    .from('list_items')
    .select('*')
    .eq('list_id', listId)
    .order('completed_at', { ascending: true, nullsFirst: true })
    .order('sort_order', { ascending: true });

  if (itemsError) {
    throwQueryError(itemsError);
  }

  const completerIds = [
    ...new Set(
      items
        .map((item) => item.completed_by)
        .filter((id): id is string => typeof id === 'string' && id.length > 0),
    ),
  ];

  let profilesById = new Map<string, ProfileRow>();
  if (completerIds.length > 0) {
    const { data: profiles, error: profilesError } = await client
      .from('profiles')
      .select('*')
      .in('id', completerIds);

    if (profilesError) {
      throwQueryError(profilesError);
    }

    profilesById = new Map(profiles.map((profile) => [profile.id, profile]));
  }

  return {
    list,
    items: items.map((item) => ({
      item,
      completedByDisplayName: item.completed_by
        ? (profilesById.get(item.completed_by)?.display_name.trim() ?? null)
        : null,
    })),
  };
}
