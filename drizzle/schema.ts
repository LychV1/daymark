import {
  boolean,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const tasks = mysqlTable(
  "tasks",
  {
    id: varchar("id", { length: 36 }).primaryKey().notNull(),
    installationId: varchar("installationId", { length: 64 }).notNull(),
    title: varchar("title", { length: 280 }).notNull(),
    completed: boolean("completed").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    completedAt: timestamp("completedAt"),
    reminderAt: timestamp("reminderAt"),
    dueDate: timestamp("dueDate"),
    priority: mysqlEnum("priority", ["high", "medium", "low"]).default("medium").notNull(),
    /** JSON-encoded string[] kept in a bounded varchar for portable MySQL migrations. */
    tags: varchar("tags", { length: 1024 }).default("[]").notNull(),
    note: text("note"),
    repeatRule: varchar("repeatRule", { length: 32 }),
    sortOrder: int("sortOrder").default(0).notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    index("tasks_installation_created_idx").on(table.installationId, table.createdAt),
    index("tasks_installation_query_idx").on(
      table.installationId,
      table.completed,
      table.dueDate,
      table.priority,
      table.sortOrder,
    ),
  ],
);

export const taskSubtasks = mysqlTable(
  "task_subtasks",
  {
    id: varchar("id", { length: 36 }).primaryKey().notNull(),
    taskId: varchar("taskId", { length: 36 }).notNull(),
    title: varchar("title", { length: 180 }).notNull(),
    completed: boolean("completed").default(false).notNull(),
    sortOrder: int("sortOrder").default(0).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    index("task_subtasks_task_idx").on(table.taskId, table.sortOrder, table.createdAt),
  ],
);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Task = typeof tasks.$inferSelect;
export type InsertTask = typeof tasks.$inferInsert;
export type TaskSubtask = typeof taskSubtasks.$inferSelect;
export type InsertTaskSubtask = typeof taskSubtasks.$inferInsert;
