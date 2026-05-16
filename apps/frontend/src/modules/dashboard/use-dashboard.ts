import { useQuery } from "@tanstack/react-query";
import {
  dashboardService,
  type DashboardMetricsParams,
} from "./dashboard.service";

const DASHBOARD_QUERY_KEY = ["dashboard"] as const;

export function useDashboardMetrics(params?: DashboardMetricsParams) {
  return useQuery({
    queryKey: [...DASHBOARD_QUERY_KEY, "metrics", params],
    queryFn: () => dashboardService.getMetrics(params),
    staleTime: 60_000, // consider fresh for 1 minute
  });
}
