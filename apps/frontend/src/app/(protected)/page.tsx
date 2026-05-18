import { DashboardMetrics } from "@/modules/dashboard/components/dashboard-metrics";

/**
 * @page DashboardPage
 * @description Main dashboard page showing metrics and statistics overview.
 */
export default function DashboardPage() {
  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Visão geral das métricas e estatísticas do projeto.
        </p>
      </div>

      <DashboardMetrics />
    </section>
  );
}
