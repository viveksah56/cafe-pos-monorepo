export interface HealthCheckStatus {
  status: "ok" | "ready";
  checkedAt: string;
}
