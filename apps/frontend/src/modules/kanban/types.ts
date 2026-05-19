/**
 * @type TaskStatus
 * @description Task workflow statuses matching backend enum
 */
export type TaskStatus = "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE";

/**
 * @type TaskPriority
 * @description Task priority levels
 */
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH";

/**
 * @interface Task
 * @description Backend API response type for tasks with full relations
 */
export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  assigneeId: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  assignee: {
    id: string;
    name: string;
    email: string;
  } | null;
  tags: string[];
}

/**
 * @interface TaskItem
 * @description Frontend-optimized task type used by kanban board and dialogs
 */
export interface TaskItem {
  id: string;
  title: string;
  description: string;
  assigneeId: string | null;
  assigneeName: string | null;
  priority: TaskPriority;
  dueDate: string | null;
  tags: string[];
  status: TaskStatus;
}

/**
 * @function taskToTaskItem
 * @description Converts backend Task to frontend TaskItem, flattening nested relations
 */
export function taskToTaskItem(task: Task): TaskItem {
  return {
    id: task.id,
    title: task.title,
    description: task.description ?? "",
    assigneeId: task.assigneeId,
    assigneeName: task.assignee?.name ?? null,
    priority: task.priority,
    dueDate: task.dueDate,
    tags: task.tags ?? [],
    status: task.status,
  };
}

export type TasksByStatus = Record<TaskStatus, TaskItem[]>;

export const STATUS_ORDER: TaskStatus[] = [
  "TODO",
  "IN_PROGRESS",
  "IN_REVIEW",
  "DONE",
];

export const STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: "A Fazer",
  IN_PROGRESS: "Em Andamento",
  IN_REVIEW: "Em Revisão",
  DONE: "Concluído",
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: "Baixa",
  MEDIUM: "Media",
  HIGH: "Alta",
};

export function createEmptyBoard(): TasksByStatus {
  return {
    TODO: [],
    IN_PROGRESS: [],
    IN_REVIEW: [],
    DONE: [],
  };
}
