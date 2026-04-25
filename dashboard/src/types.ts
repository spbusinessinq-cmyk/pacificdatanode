export interface DashboardFilters {
  protocol: string;
  range: "24H" | "7D" | "30D";
  category: string;
  region: string;
  severity: string;
}
