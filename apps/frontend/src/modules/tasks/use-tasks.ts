import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { AxiosError } from "axios";
import {
  tasksService,
  type CreateTaskDto,
  type ListTasksParams,
  type ListTasksResponse,
  type TaskAttachment,
  type UpdateTaskDto,
  type UpdateTaskStatusDto,
} from "./tasks.service";

const TASKS_QUERY_KEY = ["tasks"] as const;

/**
 * @hook useTasks
 * @description Fetches paginated task list with optional filters. Data considered fresh for 60 seconds.
 */
export function useTasks(params?: ListTasksParams) {
  return useQuery({
    queryKey: [...TASKS_QUERY_KEY, params],
    queryFn: () => tasksService.list(params),
    staleTime: 60_000, // consider data fresh for 60s
  });
}

/**
 * @hook useTaskHistory
 * @description Fetches task status change history. Always refetches to show latest changes.
 */
export function useTaskHistory(
  taskId: string,
  params?: { page?: number; limit?: number },
  enabled = true,
) {
  return useQuery({
    queryKey: ["task-history", taskId, params],
    queryFn: () => tasksService.getHistory(taskId, params),
    enabled,
    staleTime: 0, // Always refetch to show latest history
  });
}

/**
 * @hook useTaskAttachments
 * @description Fetches task attachments list
 */
export function useTaskAttachments(taskId: string, enabled = true) {
  return useQuery({
    queryKey: ["task-attachments", taskId],
    queryFn: () => tasksService.listAttachments(taskId),
    enabled,
  });
}

/**
 * @hook useCreateTask
 * @description Mutation for creating new task. Invalidates task list on success.
 */
export function useCreateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: CreateTaskDto) => tasksService.create(dto),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY });
      toast.success("Tarefa criada com sucesso");
    },
    onError: (error: AxiosError<{ message?: string }>) => {
      const message = error.response?.data?.message ?? "Erro ao criar tarefa";
      toast.error(message);
    },
  });
}

/**
 * @hook useUpdateTask
 * @description Mutation for updating task properties. Invalidates task list and history on success.
 */
export function useUpdateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateTaskDto }) =>
      tasksService.update(id, dto),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY });
      void queryClient.invalidateQueries({
        queryKey: ["task-history", variables.id],
      });
      toast.success("Tarefa atualizada");
    },
    onError: (error: AxiosError<{ message?: string }>) => {
      const message =
        error.response?.data?.message ?? "Erro ao atualizar tarefa";
      toast.error(message);
    },
  });
}

/**
 * @hook useUpdateTaskStatus
 * @description Mutation for updating task status with optimistic updates. Used in kanban drag-and-drop.
 */
export function useUpdateTaskStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateTaskStatusDto }) =>
      tasksService.updateStatus(id, dto),
    onMutate: async ({ id, dto }) => {
      const previousCaches = queryClient.getQueriesData<ListTasksResponse>({
        queryKey: TASKS_QUERY_KEY,
      });

      for (const [queryKey, cache] of previousCaches) {
        if (!cache) {
          continue;
        }

        queryClient.setQueryData<ListTasksResponse>(queryKey, {
          ...cache,
          data: cache.data.map((task) =>
            task.id === id ? { ...task, status: dto.status } : task,
          ),
        });
      }

      return { previousCaches };
    },
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY });
      void queryClient.invalidateQueries({
        queryKey: ["task-history", variables.id],
      });
    },
    onError: (error: AxiosError<{ message?: string }>, _variables, context) => {
      if (context?.previousCaches) {
        for (const [queryKey, cache] of context.previousCaches) {
          queryClient.setQueryData(queryKey, cache);
        }
      }

      const message = error.response?.data?.message ?? "Erro ao mover tarefa";
      toast.error(message);
    },
  });
}

/**
 * @hook useDeleteTask
 * @description Mutation for deleting a task. Only creators can delete.
 */
export function useDeleteTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => tasksService.delete(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY });
      toast.success("Tarefa excluída");
    },
    onError: (error: AxiosError<{ message?: string }>) => {
      const message = error.response?.data?.message ?? "Erro ao excluir tarefa";
      toast.error(message);
    },
  });
}

/**
 * @hook useUploadTaskAttachment
 * @description Mutation for uploading file attachment to a task with progress tracking
 */
export function useUploadTaskAttachment(taskId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      file,
      onUploadProgress,
    }: {
      file: File;
      onUploadProgress?: (progress: number) => void;
    }) =>
      tasksService.uploadAttachment(taskId, file, {
        onUploadProgress: (event) => {
          const total = event.total ?? file.size;
          const loaded = event.loaded ?? 0;
          const progress = Math.min(100, Math.round((loaded / total) * 100));
          onUploadProgress?.(progress);
        },
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["task-attachments", taskId],
      });
      toast.success("Anexo enviado");
    },
    onError: (error: AxiosError<{ message?: string }>) => {
      const message = error.response?.data?.message ?? "Erro ao enviar anexo";
      toast.error(message);
    },
  });
}

export function useDeleteTaskAttachment(taskId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ attachmentId }: { attachmentId: string }) => {
      await tasksService.deleteAttachment(taskId, attachmentId);
      return attachmentId;
    },
    onMutate: async ({ attachmentId }) => {
      const queryKey = ["task-attachments", taskId] as const;
      const previous = queryClient.getQueryData<TaskAttachment[]>(queryKey);

      queryClient.setQueryData<TaskAttachment[]>(queryKey, (current) =>
        (current ?? []).filter((item) => item.id !== attachmentId),
      );

      return { previous };
    },
    onError: (error: AxiosError<{ message?: string }>, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          ["task-attachments", taskId],
          context.previous,
        );
      }

      const message = error.response?.data?.message ?? "Erro ao excluir anexo";
      toast.error(message);
    },
    onSuccess: () => {
      toast.success("Anexo removido");
    },
  });
}
