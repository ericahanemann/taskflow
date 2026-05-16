import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { AxiosError } from "axios";
import {
  tasksService,
  type CreateTaskDto,
  type ListTasksParams,
  type UpdateTaskDto,
  type UpdateTaskStatusDto,
} from "./tasks.service";

const TASKS_QUERY_KEY = ["tasks"] as const;

export function useTasks(params?: ListTasksParams) {
  return useQuery({
    queryKey: [...TASKS_QUERY_KEY, params],
    queryFn: () => tasksService.list(params),
    staleTime: 60_000, // consider data fresh for 60s
  });
}

export function useTaskHistory(taskId: string, enabled = true) {
  return useQuery({
    queryKey: ["task-history", taskId],
    queryFn: () => tasksService.getHistory(taskId),
    enabled,
  });
}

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

export function useUpdateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateTaskDto }) =>
      tasksService.update(id, dto),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY });
      toast.success("Tarefa atualizada");
    },
    onError: (error: AxiosError<{ message?: string }>) => {
      const message =
        error.response?.data?.message ?? "Erro ao atualizar tarefa";
      toast.error(message);
    },
  });
}

export function useUpdateTaskStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateTaskStatusDto }) =>
      tasksService.updateStatus(id, dto),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY });
    },
    onError: (error: AxiosError<{ message?: string }>) => {
      const message = error.response?.data?.message ?? "Erro ao mover tarefa";
      toast.error(message);
    },
  });
}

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
