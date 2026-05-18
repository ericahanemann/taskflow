"use client";

import { Label, Pie, PieChart } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { STATUS_LABELS, type TaskStatus } from "@/modules/kanban/types";
import { CardByStatus } from "@/modules/dashboard/dashboard.service";

const STATUS_COLORS: Record<TaskStatus, string> = {
  TODO: "hsl(var(--chart-1))",
  IN_PROGRESS: "hsl(var(--chart-2))",
  IN_REVIEW: "hsl(var(--chart-3))",
  DONE: "hsl(var(--chart-4))",
};

interface StatusPieChartProps {
  data: CardByStatus[];
}

export function StatusPieChart({ data }: StatusPieChartProps) {
  const totalTasks = data.reduce((acc, item) => acc + item.count, 0);

  const chartData = data.map((item) => ({
    status: item.status,
    count: item.count,
    label: STATUS_LABELS[item.status],
    fill: STATUS_COLORS[item.status],
  }));

  const chartConfig = data.reduce(
    (acc, item) => ({
      ...acc,
      [item.status]: {
        label: STATUS_LABELS[item.status],
        color: STATUS_COLORS[item.status],
      },
    }),
    {} as ChartConfig,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Distribuição por Status</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 pb-0">
        <ChartContainer
          config={chartConfig}
          className="mx-auto aspect-square max-h-75"
        >
          <PieChart>
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent hideLabel />}
            />
            <Pie
              data={chartData}
              dataKey="count"
              nameKey="label"
              innerRadius={60}
              strokeWidth={5}
            >
              <Label
                content={({ viewBox }) => {
                  if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                    return (
                      <text
                        x={viewBox.cx}
                        y={viewBox.cy}
                        textAnchor="middle"
                        dominantBaseline="middle"
                      >
                        <tspan
                          x={viewBox.cx}
                          y={viewBox.cy}
                          className="fill-foreground text-3xl font-bold"
                        >
                          {totalTasks.toLocaleString()}
                        </tspan>
                        <tspan
                          x={viewBox.cx}
                          y={(viewBox.cy || 0) + 24}
                          className="fill-muted-foreground"
                        >
                          {totalTasks === 1 ? "Tarefa" : "Tarefas"}
                        </tspan>
                      </text>
                    );
                  }
                }}
              />
            </Pie>
          </PieChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
