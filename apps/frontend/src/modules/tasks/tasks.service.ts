import { api } from "@/lib/api";
import type { Task, TaskPriority, TaskStatus } from "@/modules/kanban/types";

export interface CreateTaskDto {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string;
  assigneeId?: string;
}

export interface UpdateTaskDto {
  title?: string;
  description?: string;
  priority?: TaskPriority;
  dueDate?: string;
  assigneeId?: string;
}

export interface UpdateTaskStatusDto {
  status: TaskStatus;
}

export interface ListTasksParams {
  page?: number;
  limit?: number;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: string;
  search?: string;
  dueFrom?: string;
  dueTo?: string;
}

export interface ListTasksResponse {
  data: Task[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface TaskHistoryEntry {
  id: string;
  taskId: string;
  fromStatus: TaskStatus | null;
  toStatus: TaskStatus;
  changedAt: string;
  changedBy: {
    id: string;
    name: string;
    email: string;
  };
}

export interface ListTaskHistoryResponse {
  data: TaskHistoryEntry[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const tasksService = {
  async list(params?: ListTasksParams): Promise<ListTasksResponse> {
    const response = await api.get<ListTasksResponse>("/tasks", { params });
    return response.data;
  },

  async create(dto: CreateTaskDto): Promise<Task> {
    const response = await api.post<Task>("/tasks", dto);
    return response.data;
  },

  async update(id: string, dto: UpdateTaskDto): Promise<Task> {
    const response = await api.patch<Task>(`/tasks/${id}`, dto);
    return response.data;
  },

  async updateStatus(id: string, dto: UpdateTaskStatusDto): Promise<Task> {
    const response = await api.patch<Task>(`/tasks/${id}/status`, dto);
    return response.data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/tasks/${id}`);
  },

  async getHistory(
    id: string,
    params?: { page?: number; limit?: number },
  ): Promise<ListTaskHistoryResponse> {
    const response = await api.get<ListTaskHistoryResponse>(
      `/tasks/${id}/history`,
      { params },
    );
    return response.data;
  },
};
