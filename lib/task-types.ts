export type TaskPriority = "high" | "medium" | "low";
export type RepeatRule = "daily" | "weekly" | "weekdays" | "custom-2" | "custom-3" | null;

export type SubtaskRecord = {
  id: string;
  taskId: string;
  title: string;
  completed: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
};

export type TaskRecord = {
  id: string;
  installationId: string;
  title: string;
  completed: boolean;
  createdAt: Date;
  completedAt: Date | null;
  reminderAt: Date | null;
  dueDate: Date | null;
  priority: TaskPriority;
  tags: string[];
  note: string | null;
  repeatRule: RepeatRule;
  sortOrder: number;
  updatedAt: Date;
  subtasks: SubtaskRecord[];
};

export type TaskDraft = {
  title: string;
  reminderAt: Date | null;
  dueDate: Date | null;
  priority: TaskPriority;
  tags: string[];
  note: string;
  repeatRule: RepeatRule;
  subtasks: string[];
};
