import { Task } from './models';

let seq = 0;

/** Test factory for tasks with sensible defaults. */
export function makeTask(overrides: Partial<Task> = {}): Task {
  seq++;
  return {
    id: `00000000-0000-4000-8000-${String(seq).padStart(12, '0')}`,
    title: `Task ${seq}`,
    description: '',
    status: 'todo',
    priority: 'medium',
    dueDate: null,
    completedAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

export const EMPTY_STATS = {
  total: 0,
  todo: 0,
  inProgress: 0,
  done: 0,
  overdue: 0,
  completionRate: 0,
};
