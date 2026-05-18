"use client";

import { useState } from "react";
import { DateRange } from "react-day-picker";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDashboardMetrics } from "@/modules/dashboard/use-dashboard";
import { Skeleton } from "@/components/ui/skeleton";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { StatusPieChart } from "./status-pie-chart";
import { CompletionFlowChart } from "./completion-flow-chart";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

type PeriodFilter = "today" | "7days" | "30days";

export function DashboardMetrics() {
  const [globalDateRange, setGlobalDateRange] = useState<
    DateRange | undefined
  >();
  const [completionPeriod, setCompletionPeriod] =
    useState<PeriodFilter>("30days");

  // Calculate date range based on completion period filter
  const getCompletionDateRange = () => {
    const to = new Date();
    const from = new Date();

    switch (completionPeriod) {
      case "today":
        from.setHours(0, 0, 0, 0);
        break;
      case "7days":
        from.setDate(from.getDate() - 7);
        break;
      case "30days":
        from.setDate(from.getDate() - 30);
        break;
    }

    return { from, to };
  };

  // Determine which date range to use for the API call
  const effectiveDateRange =
    globalDateRange?.from && globalDateRange?.to
      ? {
          from: globalDateRange.from.toISOString(),
          to: globalDateRange.to.toISOString(),
        }
      : (() => {
          const range = getCompletionDateRange();
          return {
            from: range.from.toISOString(),
            to: range.to.toISOString(),
          };
        })();

  const { data, isLoading, error } = useDashboardMetrics(effectiveDateRange);

  const isGlobalFilterActive = !!(globalDateRange?.from && globalDateRange?.to);

  const handleClearGlobalFilter = () => {
    setGlobalDateRange(undefined);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-75" />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-87.5" />
          <Skeleton className="h-87.5" />
        </div>
        <Skeleton className="h-125" />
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
      {/* Global Date Range Filter */}
      <div className="flex items-center gap-4">
        <DateRangePicker
          date={globalDateRange}
          onDateChange={setGlobalDateRange}
        />
        {isGlobalFilterActive && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClearGlobalFilter}
            className="h-10"
          >
            <X className="h-4 w-4 mr-2" />
            Limpar filtro
          </Button>
        )}
      </div>

      {/* Status Pie Chart and Overdue/Assignee Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <StatusPieChart data={data.cardsByStatus} />

        <div className="space-y-4">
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
                {data.tasksByAssignee.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Nenhum responsável atribuído
                  </p>
                ) : (
                  data.tasksByAssignee.slice(0, 5).map((assignee, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between"
                    >
                      <span className="text-sm">
                        {assignee.assigneeName ?? "Sem responsável"}
                      </span>
                      <span className="text-sm font-medium">
                        {assignee.count}
                      </span>
                    </div>
                  ))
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
          disabled={isGlobalFilterActive}
          onPeriodChange={setCompletionPeriod}
        />
      )}
    </div>
  );
}
