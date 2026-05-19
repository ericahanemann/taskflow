import { api } from "@/lib/api";
import type { TaskStatus } from "@/modules/kanban/types";

export type TaskPriority = "LOW" | "MEDIUM" | "HIGH";

export interface DashboardMetricsParams {
  from?: string;
  to?: string;
}

export interface CardByStatus {
  status: TaskStatus;
  count: number;
}

export interface CardByPriority {
  priority: TaskPriority;
  count: number;
}

export interface TaskByAssignee {
  assigneeId: string | null;
  assigneeName: string | null;
  count: number;
}

export interface CompletionSeriesEntry {
  date: string;
  count: number;
}

export interface DashboardMetrics {
  cardsByStatus: CardByStatus[];
  tasksByAssignee: TaskByAssignee[];
  tasksByPriority: CardByPriority[];
  overdueCount: number;
  totalActiveTasks: number;
  completionSeriesOverTime: CompletionSeriesEntry[];
}

export const dashboardService = {
  async getMetrics(params?: DashboardMetricsParams): Promise<DashboardMetrics> {
    const response = await api.get<DashboardMetrics>("/dashboard/metrics", {
      params,
    });
    return response.data;
  },
};
