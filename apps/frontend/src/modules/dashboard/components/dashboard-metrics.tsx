"use client";

import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDashboardMetrics } from "@/modules/dashboard/use-dashboard";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusPieChart } from "./status-pie-chart";
import { CompletionFlowChart } from "./completion-flow-chart";
import { AlertCircle, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";

type PeriodFilter = "today" | "7days" | "30days";

const ASSIGNEE_COLORS = [
  "oklch(0.811 0.111 293.571)", // chart-1
  "oklch(0.606 0.25 292.717)", // chart-2
  "oklch(0.541 0.281 293.009)", // chart-3
  "oklch(0.491 0.27 292.581)", // chart-4
  "oklch(0.432 0.232 292.759)", // chart-5
];

const PRIORITY_LABELS: Record<string, string> = {
  HIGH: "Alta",
  MEDIUM: "Média",
  LOW: "Baixa",
};

const PRIORITY_STYLES: Record<string, string> = {
  LOW: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  MEDIUM:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  HIGH: "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
};

/**
 * @component DashboardMetrics
 * @description Main dashboard view with metrics cards, pie chart, assignee distribution, and completion timeline.
 * Uses memoized date range to prevent infinite re-renders caused by object recreation.
 */
export function DashboardMetrics() {
  const [completionPeriod, setCompletionPeriod] =
    useState<PeriodFilter>("30days");

  // Memoize the effective date range to prevent infinite re-renders
  const effectiveDateRange = useMemo(() => {
    const to = new Date();
    const from = new Date();

    switch (completionPeriod) {
      case "today":
        from.setHours(0, 0, 0, 0);
        to.setHours(23, 59, 59, 999);
        break;
      case "7days":
        from.setDate(from.getDate() - 7);
        from.setHours(0, 0, 0, 0);
        break;
      case "30days":
        from.setDate(from.getDate() - 30);
        from.setHours(0, 0, 0, 0);
        break;
    }

    // Round to start/end of day to get stable query keys
    return {
      from: from.toISOString().split("T")[0] + "T00:00:00.000Z",
      to: to.toISOString().split("T")[0] + "T23:59:59.999Z",
    };
  }, [completionPeriod]);

  const { data, isLoading, error } = useDashboardMetrics(effectiveDateRange);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-[350px]" />
          <Skeleton className="h-[350px]" />
        </div>
        <Skeleton className="h-[450px]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
        <p className="text-sm text-destructive">
          Erro ao carregar métricas do dashboard
        </p>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Status Pie Chart and Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        <StatusPieChart data={data.cardsByStatus} />

        <div className="grid gap-4 grid-cols-2">
          {/* Tarefas Atrasadas */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Atrasadas</CardTitle>
              <AlertCircle className="h-6 w-6 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div
                className={`text-2xl font-bold ${
                  data.overdueCount > 0 ? "text-destructive" : ""
                }`}
              >
                {data.overdueCount}
              </div>
              <p className="text-xs text-muted-foreground">
                {data.overdueCount === 1 ? "tarefa" : "tarefas"}
              </p>
            </CardContent>
          </Card>

          {/* Total Active Tasks */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Ativas</CardTitle>
              <TrendingUp className="h-6 w-6 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.totalActiveTasks}</div>
              <p className="text-xs text-muted-foreground">em progresso</p>
            </CardContent>
          </Card>

          {/* Tasks by Priority */}
          <Card className="col-span-2">
            <CardHeader>
              <CardTitle className="text-sm">Tarefas por Prioridade</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {!data.tasksByPriority || data.tasksByPriority.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Nenhuma tarefa criada
                  </p>
                ) : (
                  data.tasksByPriority.map((priority) => (
                    <div
                      key={priority.priority}
                      className="flex items-center justify-between"
                    >
                      <Badge
                        variant="outline"
                        className={PRIORITY_STYLES[priority.priority]}
                      >
                        {PRIORITY_LABELS[priority.priority]}
                      </Badge>
                      <span className="text-sm font-bold text-white">
                        {priority.count}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Distribuição por Responsável */}
          <Card className="col-span-2">
            <CardHeader>
              <CardTitle className="text-sm">
                Distribuição por Responsável
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {data.tasksByAssignee.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Nenhum responsável atribuído
                  </p>
                ) : (
                  data.tasksByAssignee.slice(0, 5).map((assignee, index) => {
                    const isUnassigned = !assignee.assigneeId;
                    const color = isUnassigned
                      ? ""
                      : ASSIGNEE_COLORS[index % ASSIGNEE_COLORS.length];
                    return (
                      <div
                        key={index}
                        className="flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2">
                          {!isUnassigned && (
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: color }}
                            />
                          )}
                          <span
                            className={`text-sm ${
                              isUnassigned ? "text-muted-foreground/50" : ""
                            }`}
                          >
                            {assignee.assigneeName === "Unassigned"
                              ? "Não atribuído"
                              : (assignee.assigneeName ?? "Não atribuído")}
                          </span>
                        </div>
                        <span
                          className={`text-sm font-medium ${
                            isUnassigned ? "text-muted-foreground/50" : ""
                          }`}
                        >
                          {assignee.count}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Completion Flow Chart */}
      {data.completionSeriesOverTime.length > 0 && (
        <CompletionFlowChart
          data={data.completionSeriesOverTime}
          onPeriodChange={setCompletionPeriod}
        />
      )}
    </div>
  );
}
