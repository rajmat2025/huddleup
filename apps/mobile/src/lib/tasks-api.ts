import {
  invokeFunction,
  type FunctionResult,
  type HuddleUpSupabaseClient,
} from '@huddleup/api-client';
import type { ContentVisibility, TaskPriority } from '@huddleup/domain';
import type { TaskActivityRow, TaskAssigneeRow, TaskRow } from '@huddleup/types';
import { completeTaskRequestSchema, createTaskRequestSchema } from '@huddleup/validation';

import { friendlyQueryMessage, messageFromFunctionResult } from '@/lib/errors';

export class TasksApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'TasksApiError';
    this.code = code;
  }
}

function unwrapFunctionResult<T>(result: FunctionResult<T>): T {
  if (!result.ok) {
    throw new TasksApiError(result.error.code, messageFromFunctionResult(result));
  }
  return result.data;
}

function throwQueryError(error: { message: string; code?: string }): never {
  throw new TasksApiError(error.code ?? 'query_failed', friendlyQueryMessage(error));
}

export interface TaskWithDetails {
  readonly task: TaskRow;
  readonly assignees: readonly TaskAssigneeRow[];
  readonly activity: readonly TaskActivityRow[];
}

export interface CreateTaskInput {
  readonly circleId: string;
  readonly title: string;
  readonly description?: string;
  readonly dueAt?: string;
  readonly priority?: TaskPriority;
  readonly visibility?: ContentVisibility;
  readonly assigneeMemberIds?: readonly string[];
  readonly visibilityMemberIds?: readonly string[];
  readonly recurrenceRule?: string;
  readonly rotationMemberIds?: readonly string[];
}

export async function createTask(
  client: HuddleUpSupabaseClient,
  input: CreateTaskInput,
): Promise<string> {
  const parsed = createTaskRequestSchema.parse(input);
  const result = await invokeFunction<{ taskId: string }>(client, 'create-task', parsed);
  const data = unwrapFunctionResult(result);
  return data.taskId;
}

export async function completeTask(
  client: HuddleUpSupabaseClient,
  taskId: string,
): Promise<boolean> {
  const parsed = completeTaskRequestSchema.parse({ taskId });
  const result = await invokeFunction<{ completed: boolean }>(client, 'complete-task', parsed);
  const data = unwrapFunctionResult(result);
  return data.completed;
}

export async function listOpenTasks(
  client: HuddleUpSupabaseClient,
  circleId: string,
  options?: { readonly limit?: number },
): Promise<TaskRow[]> {
  const { data, error } = await client
    .from('tasks')
    .select('*')
    .eq('circle_id', circleId)
    .in('status', ['open', 'in_progress'])
    .order('due_at', { ascending: true, nullsFirst: false })
    .order('priority', { ascending: false })
    .limit(options?.limit ?? 100);

  if (error) {
    throwQueryError(error);
  }

  return data;
}

export async function listDueTasks(
  client: HuddleUpSupabaseClient,
  circleId: string,
  timezone: string,
): Promise<TaskRow[]> {
  const endOfDay = endOfLocalDay(startOfLocalDay(new Date(), timezone));

  const { data, error } = await client
    .from('tasks')
    .select('*')
    .eq('circle_id', circleId)
    .in('status', ['open', 'in_progress'])
    .lte('due_at', endOfDay.toISOString())
    .order('due_at', { ascending: true, nullsFirst: false })
    .limit(20);

  if (error) {
    throwQueryError(error);
  }

  return data;
}

export async function getTaskWithDetails(
  client: HuddleUpSupabaseClient,
  taskId: string,
): Promise<TaskWithDetails | null> {
  const { data: task, error: taskError } = await client
    .from('tasks')
    .select('*')
    .eq('id', taskId)
    .maybeSingle();

  if (taskError) {
    throwQueryError(taskError);
  }

  if (!task) {
    return null;
  }

  const [{ data: assignees, error: assigneesError }, { data: activity, error: activityError }] =
    await Promise.all([
      client.from('task_assignees').select('*').eq('task_id', taskId),
      client
        .from('task_activity')
        .select('*')
        .eq('task_id', taskId)
        .order('created_at', { ascending: false })
        .limit(20),
    ]);

  if (assigneesError) {
    throwQueryError(assigneesError);
  }
  if (activityError) {
    throwQueryError(activityError);
  }

  return {
    task,
    assignees: assignees,
    activity: activity,
  };
}

function startOfLocalDay(reference: Date, timezone: string): Date {
  const deviceTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (timezone === deviceTimezone || timezone.length === 0) {
    const start = new Date(reference);
    start.setHours(0, 0, 0, 0);
    return start;
  }

  const localized = new Date(reference.toLocaleString('en-US', { timeZone: timezone }));
  if (Number.isNaN(localized.getTime())) {
    const fallback = new Date(reference);
    fallback.setHours(0, 0, 0, 0);
    return fallback;
  }

  localized.setHours(0, 0, 0, 0);
  return localized;
}

function endOfLocalDay(startOfDay: Date): Date {
  const end = new Date(startOfDay);
  end.setHours(23, 59, 59, 999);
  return end;
}
