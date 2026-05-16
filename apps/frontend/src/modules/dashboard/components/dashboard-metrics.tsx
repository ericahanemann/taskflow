"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { STATUS_LABELS, type TaskStatus } from "@/modules/kanban/types";
import { useDashboardMetrics } from "@/modules/dashboard/use-dashboard";
import { Skeleton } from "@/components/ui/skeleton";

export function DashboardMetrics() {
  const { data, isLoading, error } = useDashboardMetrics();

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <Skeleton className="h-4 w-24" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-16" />
            </CardContent>
          </Card>
        ))}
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

  const totalTasks = data.cardsByStatus.reduce(
    (acc, card) => acc + card.count,
    0,
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {data.cardsByStatus.map((card) => (
          <Card key={card.status}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {STATUS_LABELS[card.status as TaskStatus]}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.count}</div>
              <p className="text-xs text-muted-foreground">
                {totalTasks > 0
                  ? `${Math.round((card.count / totalTasks) * 100)}% do total`
                  : "0% do total"}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Tarefas Atrasadas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-destructive">
              {data.overdueCount}
            </div>
            <p className="text-sm text-muted-foreground">
              {data.overdueCount === 1
                ? "tarefa atrasada"
                : "tarefas atrasadas"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Distribuição por Responsável</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.tasksByAssignee.slice(0, 5).map((assignee, index) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-sm">
                    {assignee.assigneeName ?? "Sem responsável"}
                  </span>
                  <span className="text-sm font-medium">{assignee.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {data.completionSeriesOverTime.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Conclusões nos Últimos 30 Dias</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Total de tarefas concluídas:{" "}
              {data.completionSeriesOverTime.reduce(
                (acc, entry) => acc + entry.count,
                0,
              )}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
