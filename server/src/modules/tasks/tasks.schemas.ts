import { z } from 'zod';
import { taskPriority, taskStatus } from '../../db/schema.js';

const status = z.enum(taskStatus.enumValues);
const priority = z.enum(taskPriority.enumValues);

export const taskIdSchema = z.object({ id: z.uuid() });

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  description: z.string().trim().max(5000).default(''),
  status: status.default('todo'),
  priority: priority.default('medium'),
  dueDate: z.iso.date().nullable().default(null),
});

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required').max(200),
    description: z.string().trim().max(5000),
    status,
    priority,
    dueDate: z.iso.date().nullable(),
  })
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: 'Provide at least one field to update' });

export const listTasksQuerySchema = z.object({
  status: status.optional(),
  priority: priority.optional(),
  q: z.string().trim().max(200).optional(),
  sort: z.enum(['createdAt', 'updatedAt', 'dueDate', 'priority', 'title']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
