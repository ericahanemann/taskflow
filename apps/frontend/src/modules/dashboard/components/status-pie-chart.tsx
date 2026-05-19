"use client";

import { Label, Pie, PieChart, Cell } from "recharts";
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
  TODO: "hsl(263 70% 90%)", // violet-200
  IN_PROGRESS: "hsl(262 70% 70%)", // violet-400
  IN_REVIEW: "hsl(262 70% 55%)", // violet-600
  DONE: "hsl(263 70% 35%)", // violet-800
};

interface StatusPieChartProps {
  data: CardByStatus[];
}

/**
 * @component StatusPieChart
 * @description Donut chart showing task distribution by status with total count in center. Uses distinct violet color variants.
 */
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
          className="mx-auto max-h-[300px] min-h-[200px] w-full aspect-square [&>div]:!aspect-square"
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
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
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
