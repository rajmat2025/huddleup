export const TASK_STATUSES = ['open', 'in_progress', 'completed', 'skipped', 'cancelled'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ['low', 'normal', 'high'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const LIST_TYPES = [
  'shopping',
  'grocery',
  'packing',
  'school',
  'maintenance',
  'gift',
  'checklist',
] as const;
export type ListType = (typeof LIST_TYPES)[number];

export function taskStatusLabel(status: TaskStatus): string {
  switch (status) {
    case 'open':
      return 'Open';
    case 'in_progress':
      return 'In progress';
    case 'completed':
      return 'Completed';
    case 'skipped':
      return 'Skipped';
    case 'cancelled':
      return 'Cancelled';
  }
}

export function taskPriorityLabel(priority: TaskPriority): string {
  switch (priority) {
    case 'low':
      return 'Low';
    case 'normal':
      return 'Normal';
    case 'high':
      return 'High';
  }
}

export function listTypeLabel(listType: ListType): string {
  switch (listType) {
    case 'shopping':
      return 'Shopping';
    case 'grocery':
      return 'Grocery';
    case 'packing':
      return 'Packing';
    case 'school':
      return 'School';
    case 'maintenance':
      return 'Maintenance';
    case 'gift':
      return 'Gift';
    case 'checklist':
      return 'Checklist';
  }
}

export function formatDueDate(iso: string | null | undefined, timezone: string): string {
  if (!iso) {
    return 'No due date';
  }

  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return 'No due date';
  }

  return date.toLocaleString(undefined, {
    timeZone: timezone,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function isTaskOpen(status: TaskStatus): boolean {
  return status === 'open' || status === 'in_progress';
}
