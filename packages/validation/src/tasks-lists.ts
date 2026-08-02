import { z } from 'zod';

import { isoDateTimeSchema, uuidSchema } from './primitives';

export const taskStatusSchema = z.enum([
  'open',
  'in_progress',
  'completed',
  'skipped',
  'cancelled',
]);
export const taskPrioritySchema = z.enum(['low', 'normal', 'high']);
export const listTypeSchema = z.enum([
  'shopping',
  'grocery',
  'packing',
  'school',
  'maintenance',
  'gift',
  'checklist',
]);
export const taskVisibilitySchema = z.enum([
  'circle',
  'adults',
  'selected_members',
  'creator_only',
]);

export const createTaskRequestSchema = z.object({
  circleId: uuidSchema,
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(4000).optional(),
  dueAt: isoDateTimeSchema.optional(),
  priority: taskPrioritySchema.default('normal'),
  visibility: taskVisibilitySchema.default('circle'),
  assigneeMemberIds: z.array(uuidSchema).max(50).optional(),
  visibilityMemberIds: z.array(uuidSchema).max(50).optional(),
  recurrenceRule: z.string().trim().max(512).optional(),
  rotationMemberIds: z.array(uuidSchema).max(50).optional(),
});

export const completeTaskRequestSchema = z.object({
  taskId: uuidSchema,
});

export const createListRequestSchema = z.object({
  circleId: uuidSchema,
  name: z.string().trim().min(1).max(80),
  listType: listTypeSchema.default('shopping'),
  visibility: taskVisibilitySchema.default('circle'),
  visibilityMemberIds: z.array(uuidSchema).max(50).optional(),
  pinned: z.boolean().optional(),
});

export const createListItemRequestSchema = z.object({
  listId: uuidSchema,
  title: z.string().trim().min(1).max(200),
  quantity: z.number().positive().max(999999).optional(),
  unit: z.string().trim().max(32).optional(),
  category: z.string().trim().max(64).optional(),
  note: z.string().trim().max(500).optional(),
  priority: taskPrioritySchema.optional(),
  assigneeMemberId: uuidSchema.optional(),
});

export const toggleListItemRequestSchema = z.object({
  itemId: uuidSchema,
  completed: z.boolean(),
  expectedVersion: z.number().int().min(1).optional(),
});

export const setShoppingNowRequestSchema = z.object({
  listId: uuidSchema,
  active: z.boolean(),
});
