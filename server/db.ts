import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { randomUUID } from "node:crypto";
import { InsertUser, Task, TaskSubtask, InsertTaskSubtask, taskSubtasks, tasks, users } from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export type TaskPriority = "high" | "medium" | "low";
export type RepeatRule = "daily" | "weekly" | "weekdays" | "custom-2" | "custom-3" | null;
export type TaskWithSubtasks = Omit<Task, "tags"> & { tags: string[]; subtasks: TaskSubtask[] };

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch {
      console.warn("[Database] Failed to connect");
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  for (const field of textFields) {
    if (user[field] === undefined) continue;
    const value = user[field] ?? null;
    values[field] = value;
    updateSet[field] = value;
  }
  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("Database is unavailable");
  return db;
}

function parseTags(value: string | null | undefined): string[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((tag): tag is string => typeof tag === "string").slice(0, 8);
  } catch {
    return [];
  }
}

function toTaskRecord(task: Task, subtasks: TaskSubtask[]): TaskWithSubtasks {
  return { ...task, tags: parseTags(task.tags), subtasks };
}

async function attachSubtasks(
  db: Awaited<ReturnType<typeof requireDb>>,
  rows: Task[],
): Promise<TaskWithSubtasks[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.id);
  const children = await db
    .select()
    .from(taskSubtasks)
    .where(inArray(taskSubtasks.taskId, ids))
    .orderBy(asc(taskSubtasks.sortOrder), asc(taskSubtasks.createdAt));
  const byTask = new Map<string, TaskSubtask[]>();
  for (const child of children) {
    const current = byTask.get(child.taskId) ?? [];
    current.push(child);
    byTask.set(child.taskId, current);
  }
  return rows.map((row) => toTaskRecord(row, byTask.get(row.id) ?? []));
}

/** Repository list: unfinished first, then due date, priority, manual order and creation time. */
export async function listTasks(installationId: string): Promise<TaskWithSubtasks[]> {
  const db = await requireDb();
  const rows = await db
    .select()
    .from(tasks)
    .where(eq(tasks.installationId, installationId))
    .orderBy(asc(tasks.completed), asc(tasks.dueDate), asc(tasks.sortOrder), desc(tasks.createdAt));
  const now = Date.now();
  const normalized = rows.map((task) =>
    task.reminderAt && task.reminderAt.getTime() <= now ? { ...task, reminderAt: null } : task,
  );
  return attachSubtasks(db, normalized);
}

export type CreateTaskInput = {
  title: string;
  reminderAt?: Date | null;
  dueDate?: Date | null;
  priority?: TaskPriority;
  tags?: string[];
  note?: string | null;
  repeatRule?: RepeatRule;
  subtasks?: string[];
};

function normalizeTags(tags: string[] = []) {
  return [...new Set(tags.map((tag) => tag.trim()).filter(Boolean))].slice(0, 8);
}

function normalizeSubtasks(subtasks: string[] = []) {
  return subtasks.map((title) => title.trim()).filter(Boolean).slice(0, 20);
}

export async function createTask(
  installationId: string,
  input: CreateTaskInput,
): Promise<TaskWithSubtasks> {
  const db = await requireDb();
  const id = randomUUID();
  const now = new Date();
  const safeReminderAt = input.reminderAt && input.reminderAt > now ? input.reminderAt : null;
  const safeDueDate = input.dueDate && input.dueDate > now ? input.dueDate : input.dueDate ?? null;
  const tags = normalizeTags(input.tags);
  const subtasks = normalizeSubtasks(input.subtasks);

  await db.insert(tasks).values({
    id,
    installationId,
    title: input.title.trim(),
    completed: false,
    createdAt: now,
    completedAt: null,
    reminderAt: safeReminderAt,
    dueDate: safeDueDate,
    priority: input.priority ?? "medium",
    tags: JSON.stringify(tags),
    note: input.note?.trim() || null,
    repeatRule: input.repeatRule ?? null,
    sortOrder: 0,
    updatedAt: now,
  });

  if (subtasks.length > 0) {
    await db.insert(taskSubtasks).values(
      subtasks.map((title, index): InsertTaskSubtask => ({
        id: randomUUID(),
        taskId: id,
        title,
        completed: false,
        sortOrder: index,
        createdAt: now,
        updatedAt: now,
      })),
    );
  }
  const created = await db.select().from(tasks).where(and(eq(tasks.id, id), eq(tasks.installationId, installationId))).limit(1);
  if (!created[0]) throw new Error("Task was created but could not be read back");
  return (await attachSubtasks(db, created))[0];
}

export type UpdateTaskInput = Partial<Omit<CreateTaskInput, "subtasks">> & {
  id: string;
  subtasks?: string[];
};

export async function updateTask(
  installationId: string,
  input: UpdateTaskInput,
): Promise<TaskWithSubtasks | null> {
  const db = await requireDb();
  const now = new Date();
  const values: Record<string, unknown> = { updatedAt: now };
  if (input.title !== undefined) values.title = input.title.trim();
  if (input.reminderAt !== undefined) values.reminderAt = input.reminderAt && input.reminderAt > now ? input.reminderAt : null;
  if (input.dueDate !== undefined) values.dueDate = input.dueDate;
  if (input.priority !== undefined) values.priority = input.priority;
  if (input.tags !== undefined) values.tags = JSON.stringify(normalizeTags(input.tags));
  if (input.note !== undefined) values.note = input.note?.trim() || null;
  if (input.repeatRule !== undefined) values.repeatRule = input.repeatRule;

  await db.update(tasks).set(values).where(and(eq(tasks.id, input.id), eq(tasks.installationId, installationId)));
  if (input.subtasks !== undefined) {
    const titles = normalizeSubtasks(input.subtasks);
    await db.delete(taskSubtasks).where(eq(taskSubtasks.taskId, input.id));
    if (titles.length > 0) {
      await db.insert(taskSubtasks).values(
        titles.map((title, index): InsertTaskSubtask => ({
          id: randomUUID(), taskId: input.id, title, completed: false, sortOrder: index, createdAt: now, updatedAt: now,
        })),
      );
    }
  }
  const updated = await db.select().from(tasks).where(and(eq(tasks.id, input.id), eq(tasks.installationId, installationId))).limit(1);
  return updated[0] ? (await attachSubtasks(db, updated))[0] : null;
}

export async function setTaskCompleted(
  installationId: string,
  taskId: string,
  completed: boolean,
): Promise<TaskWithSubtasks | null> {
  const db = await requireDb();
  const now = new Date();
  await db.update(tasks).set({ completed, completedAt: completed ? now : null, updatedAt: now }).where(and(eq(tasks.id, taskId), eq(tasks.installationId, installationId)));
  const updated = await db.select().from(tasks).where(and(eq(tasks.id, taskId), eq(tasks.installationId, installationId))).limit(1);
  return updated[0] ? (await attachSubtasks(db, updated))[0] : null;
}

export async function reorderTasks(installationId: string, orderedIds: string[]) {
  const db = await requireDb();
  const now = new Date();
  await Promise.all(
    orderedIds.map((id, index) =>
      db.update(tasks).set({ sortOrder: index, updatedAt: now }).where(and(eq(tasks.id, id), eq(tasks.installationId, installationId))),
    ),
  );
  return listTasks(installationId);
}

export async function toggleSubtask(installationId: string, subtaskId: string, completed: boolean) {
  const db = await requireDb();
  const owner = await db.select({ id: tasks.id }).from(tasks).innerJoin(taskSubtasks, eq(taskSubtasks.taskId, tasks.id)).where(and(eq(tasks.installationId, installationId), eq(taskSubtasks.id, subtaskId))).limit(1);
  if (!owner[0]) return null;
  await db.update(taskSubtasks).set({ completed, updatedAt: new Date() }).where(eq(taskSubtasks.id, subtaskId));
  const rows = await db.select().from(tasks).where(and(eq(tasks.id, owner[0].id), eq(tasks.installationId, installationId))).limit(1);
  return rows[0] ? (await attachSubtasks(db, rows))[0] : null;
}

export async function deleteSubtask(installationId: string, subtaskId: string) {
  const db = await requireDb();
  const owner = await db.select({ id: tasks.id }).from(tasks).innerJoin(taskSubtasks, eq(taskSubtasks.taskId, tasks.id)).where(and(eq(tasks.installationId, installationId), eq(taskSubtasks.id, subtaskId))).limit(1);
  if (!owner[0]) return false;
  await db.delete(taskSubtasks).where(eq(taskSubtasks.id, subtaskId));
  return true;
}

export async function deleteTask(installationId: string, taskId: string): Promise<void> {
  const db = await requireDb();
  await db.delete(taskSubtasks).where(eq(taskSubtasks.taskId, taskId));
  await db.delete(tasks).where(and(eq(tasks.id, taskId), eq(tasks.installationId, installationId)));
}
