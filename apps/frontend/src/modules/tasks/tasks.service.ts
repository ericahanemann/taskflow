import { api } from "@/lib/api";
import type { Task, TaskPriority, TaskStatus } from "@/modules/kanban/types";
import type { AxiosProgressEvent } from "axios";

/**
 * @interface CreateTaskDto
 * @description Payload for creating a new task. Only title is required.
 */
export interface CreateTaskDto {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string;
  assigneeId?: string | null;
  tags?: string[];
}

/**
 * @interface UpdateTaskDto
 * @description Payload for partial task updates. All fields optional.
 */
export interface UpdateTaskDto {
  title?: string;
  description?: string;
  priority?: TaskPriority;
  dueDate?: string | null;
  assigneeId?: string | null;
  tags?: string[];
}

/**
 * @interface UpdateTaskStatusDto
 * @description Payload for updating task status (used in kanban drag-and-drop)
 */
export interface UpdateTaskStatusDto {
  status: TaskStatus;
}

/**
 * @interface ListTasksParams
 * @description Query parameters for task list with filters, pagination, and search
 */
export interface ListTasksParams {
  page?: number;
  limit?: number;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: string;
  search?: string;
  tag?: string;
  dueFrom?: string;
  dueTo?: string;
}

/**
 * @interface ListTasksResponse
 * @description Paginated task list response with metadata
 */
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

export interface TaskAttachment {
  id: string;
  taskId: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

/**
 * @interface UploadTaskAttachmentOptions
 * @description Options for file upload with progress callback
 */
interface UploadTaskAttachmentOptions {
  onUploadProgress?: (event: AxiosProgressEvent) => void;
}

/**
 * @service tasksService
 * @description API client for task CRUD operations, status updates, history, and file attachments
 */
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

  async listAttachments(id: string): Promise<TaskAttachment[]> {
    const response = await api.get<TaskAttachment[]>(
      `/tasks/${id}/attachments`,
    );
    return response.data;
  },

  async uploadAttachment(
    id: string,
    file: File,
    options?: UploadTaskAttachmentOptions,
  ): Promise<TaskAttachment> {
    const formData = new FormData();
    formData.append("file", file);

    const response = await api.post<TaskAttachment>(
      `/tasks/${id}/attachments`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        onUploadProgress: options?.onUploadProgress,
      },
    );

    return response.data;
  },

  async deleteAttachment(taskId: string, attachmentId: string): Promise<void> {
    await api.delete(`/tasks/${taskId}/attachments/${attachmentId}`);
  },

  getAttachmentDownloadUrl(taskId: string, attachmentId: string): string {
    const baseURL =
      api.defaults.baseURL ?? process.env.NEXT_PUBLIC_API_URL ?? "";
    return `${baseURL}/tasks/${taskId}/attachments/${attachmentId}/download`;
  },
};
