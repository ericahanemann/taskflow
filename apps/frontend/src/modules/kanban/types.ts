export type TaskStatus = "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE";

export type TaskPriority = "LOW" | "MEDIUM" | "HIGH";

// backend API response type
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
}

// frontend display type (backward compatible)
export interface TaskItem {
  id: string;
  title: string;
  description: string;
  assignee: string;
  priority: TaskPriority;
  dueDate: string | null;
  tags: string[];
  status: TaskStatus;
}

// convert backend Task to frontend TaskItem
export function taskToTaskItem(task: Task): TaskItem {
  return {
    id: task.id,
    title: task.title,
    description: task.description ?? "",
    assignee: task.assignee?.name ?? "Sem responsavel",
    priority: task.priority,
    dueDate: task.dueDate,
    tags: [], // Tags will be added later if needed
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
  IN_REVIEW: "Em Revisao",
  DONE: "Concluido",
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
