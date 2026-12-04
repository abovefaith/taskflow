import { sql } from 'drizzle-orm';
import {
  date,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const taskStatus = pgEnum('task_status', ['todo', 'in_progress', 'done']);
// Declaration order matters: Postgres sorts enum values by it, so ORDER BY priority works.
export const taskPriority = pgEnum('task_priority', ['low', 'medium', 'high']);

const timestamps = {
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const users = pgTable(
  'users',
  {
    id: uuid().primaryKey().defaultRandom(),
    email: varchar({ length: 254 }).notNull(),
    name: varchar({ length: 100 }).notNull(),
    passwordHash: text().notNull(),
    ...timestamps,
  },
  (t) => [
    // Case-insensitive uniqueness: "Ada@x.com" and "ada@x.com" are the same account.
    uniqueIndex('users_email_lower_idx').on(sql`lower(${t.email})`),
  ],
);

export const tasks = pgTable(
  'tasks',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: varchar({ length: 200 }).notNull(),
    description: text().notNull().default(''),
    status: taskStatus().notNull().default('todo'),
    priority: taskPriority().notNull().default('medium'),
    dueDate: date({ mode: 'string' }),
    completedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index('tasks_user_status_idx').on(t.userId, t.status),
    index('tasks_user_created_idx').on(t.userId, t.createdAt),
  ],
);

export type User = typeof users.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
export type TaskStatus = (typeof taskStatus.enumValues)[number];
export type TaskPriority = (typeof taskPriority.enumValues)[number];
