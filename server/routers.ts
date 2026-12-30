import { TRPCError } from "@trpc/server";
import { z } from "zod";

import {
  createTask,
  deleteSubtask,
  deleteTask,
  listTasks,
  reorderTasks,
  setTaskCompleted,
  toggleSubtask,
  updateTask,
} from "./db";
import { getSessionCookieName, getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";

const installationIdSchema = z.string().trim().min(8, "安装标识无效").max(64, "安装标识无效").regex(/^[a-zA-Z0-9_-]+$/, "安装标识无效");
const taskIdSchema = z.string().uuid("任务标识无效");
const prioritySchema = z.enum(["high", "medium", "low"]);
const repeatRuleSchema = z.enum(["daily", "weekly", "weekdays", "custom-2", "custom-3"]).nullable();
const tagsSchema = z.array(z.string().trim().min(1).max(24)).max(8);
const subtasksSchema = z.array(z.string().trim().min(1).max(180)).max(20);
const taskFields = {
  title: z.string().trim().min(1, "请写下任务内容").max(280, "任务不能超过 280 个字"),
  reminderAt: z.date().nullable().optional(),
  dueDate: z.date().nullable().optional(),
  priority: prioritySchema.optional(),
  tags: tagsSchema.optional(),
  note: z.string().max(1000, "备注不能超过 1000 个字").nullable().optional(),
  repeatRule: repeatRuleSchema.optional(),
  subtasks: subtasksSchema.optional(),
};
const updateTaskFields = {
  ...taskFields,
  title: taskFields.title.optional(),
};

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(getSessionCookieName(ctx.req), { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  tasks: router({
    list: publicProcedure.input(z.object({ installationId: installationIdSchema })).query(({ input }) => listTasks(input.installationId)),
    create: publicProcedure.input(z.object({ installationId: installationIdSchema, ...taskFields })).mutation(({ input }) => createTask(input.installationId, input)),
    update: publicProcedure.input(z.object({ installationId: installationIdSchema, id: taskIdSchema, ...updateTaskFields })).mutation(async ({ input }) => {
      const updated = await updateTask(input.installationId, input);
      if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "没有找到这件任务" });
      return updated;
    }),
    setCompleted: publicProcedure.input(z.object({ installationId: installationIdSchema, id: taskIdSchema, completed: z.boolean() })).mutation(async ({ input }) => {
      const updated = await setTaskCompleted(input.installationId, input.id, input.completed);
      if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "没有找到这件任务" });
      return updated;
    }),
    reorder: publicProcedure.input(z.object({ installationId: installationIdSchema, ids: z.array(taskIdSchema).max(100) })).mutation(({ input }) => reorderTasks(input.installationId, input.ids)),
    toggleSubtask: publicProcedure.input(z.object({ installationId: installationIdSchema, id: z.string().uuid(), completed: z.boolean() })).mutation(async ({ input }) => {
      const updated = await toggleSubtask(input.installationId, input.id, input.completed);
      if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "没有找到这个子任务" });
      return updated;
    }),
    removeSubtask: publicProcedure.input(z.object({ installationId: installationIdSchema, id: z.string().uuid() })).mutation(async ({ input }) => {
      const removed = await deleteSubtask(input.installationId, input.id);
      if (!removed) throw new TRPCError({ code: "NOT_FOUND", message: "没有找到这个子任务" });
      return { success: true } as const;
    }),
    remove: publicProcedure.input(z.object({ installationId: installationIdSchema, id: taskIdSchema })).mutation(async ({ input }) => {
      await deleteTask(input.installationId, input.id);
      return { success: true } as const;
    }),
  }),
});

export type AppRouter = typeof appRouter;
