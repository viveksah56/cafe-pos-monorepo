import { Bar,BarChart,Cell,Pie,PieChart,ResponsiveContainer,Tooltip,XAxis,YAxis } from "recharts";
import { money } from "@/lib/money";
import type { DashboardSummary } from "@/features/dashboards/types/dashboard.types";

export const chartColors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

const initialChartSize = { width: 160, height: 176 };
const tooltipStyle = {
  backgroundColor: "var(--popover)",
  borderColor: "var(--border)",
  borderRadius: "var(--radius-md)",
  color: "var(--popover-foreground)",
  fontSize: "12px",
};

export function ChannelChart({ rows }: { rows: DashboardSummary["executive"]["channelMix"] }) {
  return <ResponsiveContainer width="100%" height="100%" initialDimension={initialChartSize}>
    <PieChart>
      <Pie data={rows} dataKey="salesPaisa" nameKey="channel" innerRadius={48} outerRadius={68} paddingAngle={3} isAnimationActive={false}>
        {rows.map((row, index) => <Cell key={row.channel} fill={chartColors[index % chartColors.length]} />)}
      </Pie>
      <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: "var(--popover-foreground)" }} formatter={(value) => money(Number(value ?? 0))} />
    </PieChart>
  </ResponsiveContainer>;
}

export function HourlyChart({ rows }: { rows: DashboardSummary["executive"]["hourlyDistribution"] }) {
  return <ResponsiveContainer width="100%" height="100%" initialDimension={initialChartSize}>
    <BarChart data={rows}>
      <XAxis dataKey="label" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} minTickGap={14} />
      <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} width={28} />
      <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: "var(--popover-foreground)" }} formatter={(value) => [String(value ?? 0), "Receipts"]} />
      <Bar dataKey="orders" fill="var(--primary)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
    </BarChart>
  </ResponsiveContainer>;
}
