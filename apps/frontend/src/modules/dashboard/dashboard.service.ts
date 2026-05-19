import { api } from "@/lib/api";
import type { TaskStatus } from "@/modules/kanban/types";

/**
 * @type TaskPriority
 * @description Task priority levels
 */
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

/**
 * @interface DashboardMetrics
 * @description Aggregated metrics from dashboard API including tasks by status, priority, assignee, and completion timeline
 */
export interface DashboardMetrics {
  cardsByStatus: CardByStatus[];
  tasksByAssignee: TaskByAssignee[];
  tasksByPriority: CardByPriority[];
  overdueCount: number;
  totalActiveTasks: number;
  completionSeriesOverTime: CompletionSeriesEntry[];
}

/**
 * @service dashboardService
 * @description API client for fetching dashboard analytics and metrics with optional date range filters
 */
export const dashboardService = {
  async getMetrics(params?: DashboardMetricsParams): Promise<DashboardMetrics> {
    const response = await api.get<DashboardMetrics>("/dashboard/metrics", {
      params,
    });
    return response.data;
  },
};
