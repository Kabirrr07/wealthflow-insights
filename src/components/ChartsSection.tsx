import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import type { RangeMonths } from "@/lib/analytics-utils";
import { RANGES } from "@/lib/analytics-utils";

interface ChartsSectionProps {
  monthlyTrendData: { key: string; label: string; amount: number }[];
  categoryBreakdownData: { name: string; value: number; color: string }[];
  range: RangeMonths;
  setRange: (r: RangeMonths) => void;
  onBarClick: (key: string) => void;
  onSliceClick: (name: string) => void;
  currencySymbol: string;
  formatAmount: (n: number) => string;
  isIncome: boolean;
}

export function ChartsSection({
  monthlyTrendData,
  categoryBreakdownData,
  range,
  setRange,
  onBarClick,
  onSliceClick,
  currencySymbol,
  formatAmount,
  isIncome,
}: ChartsSectionProps) {
  return (
    <div className="grid gap-6 grid-cols-1 lg:grid-cols-3">
      <div className="bg-card rounded-2xl shadow-xs border border-border p-4 sm:p-6 lg:col-span-2 min-h-[320px] sm:min-h-[440px] flex flex-col justify-between">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h3 className="text-lg font-bold text-foreground tracking-tight">Monthly Trend</h3>
            <p className="text-xs text-muted-foreground">
              Income is shown in the month it was earned. Tap a bar to drill into that month.
            </p>
          </div>
          <div className="flex items-center gap-1 bg-muted/60 p-0.5 rounded-lg border border-border self-start sm:self-auto">
            {RANGES.map((r) => (
              <button
                key={r.key}
                onClick={() => setRange(r.key)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                  range === r.key
                    ? isIncome
                      ? "bg-card text-blue-600 shadow-xs"
                      : "bg-card text-rose-600 shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
        <div className="w-full h-[240px] sm:h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyTrendData} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
              <XAxis
                dataKey="label"
                stroke="#888888"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#888888"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) =>
                  `${currencySymbol}${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`
                }
              />
              <Tooltip
                cursor={{ fill: "rgba(0,0,0,0.04)" }}
                contentStyle={{
                  backgroundColor: "var(--color-card, #ffffff)",
                  borderColor: "var(--color-border, #e5e7eb)",
                  borderRadius: "12px",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                  fontSize: "12px",
                }}
                formatter={(value: any) => [formatAmount(Number(value) || 0), "Total"]}
              />
              <Bar
                dataKey="amount"
                fill={isIncome ? "#2563eb" : "#e11d48"}
                radius={[6, 6, 0, 0]}
                maxBarSize={50}
                cursor="pointer"
                onClick={(payload: any) => {
                  if (payload && payload.key) onBarClick(payload.key);
                }}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-card rounded-2xl shadow-xs border border-border p-4 sm:p-6 min-h-[320px] sm:min-h-[440px] flex flex-col justify-between">
        <div>
          <h3 className="text-lg font-bold text-foreground tracking-tight mb-1">
            Category Breakdown
          </h3>
          <p className="text-xs text-muted-foreground mb-4">
            Tap a slice to view that category's entries
          </p>
        </div>
        <div className="w-full h-[240px] sm:h-[300px] flex items-center justify-center">
          {categoryBreakdownData.length === 0 ? (
            <p className="text-xs text-muted-foreground">No data for this period.</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryBreakdownData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {categoryBreakdownData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.color}
                      cursor="pointer"
                      onClick={() => onSliceClick(entry.name)}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: any) => [formatAmount(Number(value) || 0), "Amount"]}
                  contentStyle={{
                    backgroundColor: "var(--color-card, #ffffff)",
                    borderColor: "var(--color-border, #e5e7eb)",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  iconType="circle"
                  formatter={(val) => (
                    <span className="text-xs text-foreground font-medium">{val}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
