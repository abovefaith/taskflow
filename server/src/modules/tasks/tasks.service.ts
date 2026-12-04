import { and, asc, count, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client.js';
import { tasks, type Task } from '../../db/schema.js';
import { notFound } from '../../lib/errors.js';
import type { CreateTaskInput, ListTasksQuery, UpdateTaskInput } from './tasks.schemas.js';

export interface Paginated<T> {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface TaskStats {
  total: number;
  todo: number;
  inProgress: number;
  done: number;
  overdue: number;
  completionRate: number;
}

/** Escape LIKE wildcards so a search for "100%" matches literally. */
const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

const sortColumns = {
  createdAt: tasks.createdAt,
  updatedAt: tasks.updatedAt,
  dueDate: tasks.dueDate,
  priority: tasks.priority,
  title: tasks.title,
} as const;

/**
 * All queries are scoped by userId. A task owned by someone else is indistinguishable
 * from one that doesn't exist (404, never 403), so ids can't be probed.
 */
export class TaskService {
  constructor(private readonly db: Database) {}

  async list(userId: string, query: ListTasksQuery): Promise<Paginated<Task>> {
    const filters: SQL[] = [eq(tasks.userId, userId)];
    if (query.status) filters.push(eq(tasks.status, query.status));
    if (query.priority) filters.push(eq(tasks.priority, query.priority));
    if (query.q) {
      const pattern = `%${escapeLike(query.q)}%`;
      filters.push(or(ilike(tasks.title, pattern), ilike(tasks.description, pattern))!);
    }
    const where = and(...filters);

    const column = sortColumns[query.sort];
    const direction = query.order === 'asc' ? asc : desc;
    // Tasks without a due date always go last; id makes pagination order deterministic.
    const orderBy =
      query.sort === 'dueDate'
        ? [sql`${column} ${sql.raw(query.order)} nulls last`, asc(tasks.id)]
        : [direction(column), asc(tasks.id)];

    const [rows, [totals]] = await Promise.all([
      this.db
        .select()
        .from(tasks)
        .where(where)
        .orderBy(...orderBy)
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      this.db.select({ total: count() }).from(tasks).where(where),
    ]);

    const total = totals?.total ?? 0;
    return {
      data: rows,
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    };
  }

  async get(userId: string, id: string): Promise<Task> {
    const [task] = await this.db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
      .limit(1);
    if (!task) throw notFound('Task not found');
    return task;
  }

  async create(userId: string, input: CreateTaskInput): Promise<Task> {
    const [task] = await this.db
      .insert(tasks)
      .values({ ...input, userId, completedAt: input.status === 'done' ? new Date() : null })
      .returning();
    return task!;
  }

  async update(userId: string, id: string, input: UpdateTaskInput): Promise<Task> {
    const completedAt =
      input.status === undefined
        ? undefined
        : input.status === 'done'
          ? sql`coalesce(${tasks.completedAt}, now())` // keep the original completion time
          : null;

    const [task] = await this.db
      .update(tasks)
      .set({ ...input, ...(completedAt !== undefined && { completedAt }) })
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
      .returning();
    if (!task) throw notFound('Task not found');
    return task;
  }

  async remove(userId: string, id: string): Promise<void> {
    const deleted = await this.db
      .delete(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
      .returning({ id: tasks.id });
    if (deleted.length === 0) throw notFound('Task not found');
  }

  async stats(userId: string): Promise<TaskStats> {
    // One round-trip using Postgres aggregate FILTER clauses.
    const [row] = await this.db
      .select({
        total: sql<number>`count(*)::int`,
        todo: sql<number>`count(*) filter (where ${tasks.status} = 'todo')::int`,
        inProgress: sql<number>`count(*) filter (where ${tasks.status} = 'in_progress')::int`,
        done: sql<number>`count(*) filter (where ${tasks.status} = 'done')::int`,
        overdue: sql<number>`count(*) filter (where ${tasks.status} <> 'done' and ${tasks.dueDate} < current_date)::int`,
      })
      .from(tasks)
      .where(eq(tasks.userId, userId));

    const s = row ?? { total: 0, todo: 0, inProgress: 0, done: 0, overdue: 0 };
    return { ...s, completionRate: s.total === 0 ? 0 : Math.round((s.done / s.total) * 100) };
  }
}
