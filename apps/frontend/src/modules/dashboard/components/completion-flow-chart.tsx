"use client";

import { useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { CompletionSeriesEntry } from "@/modules/dashboard/dashboard.service";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const chartConfig = {
  count: {
    label: "Conclusões",
    color: "hsl(var(--chart-1))",
  },
} satisfies ChartConfig;

type PeriodFilter = "today" | "7days" | "30days";

interface CompletionFlowChartProps {
  data: CompletionSeriesEntry[];
  disabled?: boolean;
  onPeriodChange?: (period: PeriodFilter) => void;
}

export function CompletionFlowChart({
  data,
  disabled = false,
  onPeriodChange,
}: CompletionFlowChartProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodFilter>("30days");

  const handlePeriodChange = (period: PeriodFilter) => {
    if (disabled) return;
    setSelectedPeriod(period);
    onPeriodChange?.(period);
  };

  const chartData = data.map((item) => ({
    date: item.date,
    count: item.count,
    formattedDate: format(new Date(item.date), "dd/MM", { locale: ptBR }),
  }));

  const totalCompletions = data.reduce((acc, item) => acc + item.count, 0);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-7">
        <div>
          <CardTitle>Fluxo de Conclusão ao Longo do Tempo</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Total de {totalCompletions}{" "}
            {totalCompletions === 1 ? "conclusão" : "conclusões"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={selectedPeriod === "today" ? "default" : "outline"}
            size="sm"
            onClick={() => handlePeriodChange("today")}
            disabled={disabled}
            className={cn(disabled && "cursor-not-allowed opacity-50")}
          >
            Hoje
          </Button>
          <Button
            variant={selectedPeriod === "7days" ? "default" : "outline"}
            size="sm"
            onClick={() => handlePeriodChange("7days")}
            disabled={disabled}
            className={cn(disabled && "cursor-not-allowed opacity-50")}
          >
            7 Dias
          </Button>
          <Button
            variant={selectedPeriod === "30days" ? "default" : "outline"}
            size="sm"
            onClick={() => handlePeriodChange("30days")}
            disabled={disabled}
            className={cn(disabled && "cursor-not-allowed opacity-50")}
          >
            30 Dias
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-100 w-full">
          <BarChart
            data={chartData}
            margin={{ top: 20, right: 20, bottom: 20, left: 20 }}
          >
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="formattedDate"
              tickLine={false}
              tickMargin={10}
              axisLine={false}
            />
            <YAxis
              tickLine={false}
              tickMargin={10}
              axisLine={false}
              allowDecimals={false}
            />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent hideLabel />}
            />
            <Bar dataKey="count" fill="var(--color-count)" radius={8} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
