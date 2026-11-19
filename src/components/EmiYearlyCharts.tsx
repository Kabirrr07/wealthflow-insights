import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import type { YearlyPaidStat, MonthlyPaidPoint } from "@/lib/emi-finance";

interface EmiYearlyChartsProps {
  yearly: { thisYear: YearlyPaidStat; lastYear: YearlyPaidStat; byYear: YearlyPaidStat[] };
  paidSeries: MonthlyPaidPoint[];
  currencySymbol: string;
  formatAmount: (n: number) => string;
}

export function EmiYearlyCharts({
  yearly,
  paidSeries,
  currencySymbol,
  formatAmount,
}: EmiYearlyChartsProps) {
  return (
    <>
      {/* Yearly EMI paid breakdown */}
      <div className="bg-card rounded-2xl shadow-xs border border-border p-5">
        <h3 className="text-lg font-bold text-foreground tracking-tight mb-1">
          EMI Paid — Yearly Breakdown
        </h3>
        <p className="text-xs text-muted-foreground mb-4">
          How much you've paid in EMIs this year vs last year, split into interest and principal.
        </p>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="rounded-xl border border-border p-4 bg-teal-500/5">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
              This Year ({yearly.thisYear.year})
            </p>
            <p className="text-xl font-extrabold text-foreground mt-1">
              {formatAmount(yearly.thisYear.paid)}
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              {yearly.thisYear.installments} installments
            </p>
            <div className="flex flex-wrap gap-x-3 mt-2 text-[11px]">
              <span className="text-amber-600 dark:text-amber-400">
                Interest {formatAmount(yearly.thisYear.interest)}
              </span>
              <span className="text-emerald-600 dark:text-emerald-400">
                Principal {formatAmount(yearly.thisYear.principal)}
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-border p-4 bg-muted/40">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
              Last Year ({yearly.lastYear.year})
            </p>
            <p className="text-xl font-extrabold text-foreground mt-1">
              {formatAmount(yearly.lastYear.paid)}
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              {yearly.lastYear.installments} installments
            </p>
            <div className="flex flex-wrap gap-x-3 mt-2 text-[11px]">
              <span className="text-amber-600 dark:text-amber-400">
                Interest {formatAmount(yearly.lastYear.interest)}
              </span>
              <span className="text-emerald-600 dark:text-emerald-400">
                Principal {formatAmount(yearly.lastYear.principal)}
              </span>
            </div>
          </div>
        </div>
        {yearly.byYear.length > 0 && (
          <div className="space-y-2">
            {yearly.byYear.map((y) => {
              const maxPaid = Math.max(...yearly.byYear.map((x) => x.paid), 1);
              const pct = (y.paid / maxPaid) * 100;
              return (
                <div key={y.year} className="flex items-center gap-3">
                  <span className="text-xs font-medium text-muted-foreground w-12 shrink-0">
                    {y.year}
                  </span>
                  <div className="flex-1 bg-muted h-3 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-teal-500 transition-all duration-500"
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-foreground w-24 text-right shrink-0">
                    {formatAmount(y.paid)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Total EMI paid over time */}
      <div className="bg-card rounded-2xl shadow-xs border border-border p-5">
        <h3 className="text-lg font-bold text-foreground tracking-tight mb-1">
          Total EMI Paid Over Time
        </h3>
        <p className="text-xs text-muted-foreground mb-4">
          Monthly EMI payments (bars) and the running total you've paid (line) over the last 12
          months.
        </p>
        <div className="w-full h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={paidSeries} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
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
                formatter={(value: any, name: any) => [
                  formatAmount(Number(value) || 0),
                  name === "cumulative" ? "Cumulative paid" : "Paid this month",
                ]}
              />
              <Legend
                verticalAlign="top"
                iconType="circle"
                formatter={(val) => (
                  <span className="text-xs text-foreground font-medium">
                    {val === "paid" ? "Monthly paid" : "Cumulative total"}
                  </span>
                )}
              />
              <Bar
                dataKey="paid"
                fill="#14b8a6"
                radius={[6, 6, 0, 0]}
                maxBarSize={40}
                name="paid"
              />
              <Line
                type="monotone"
                dataKey="cumulative"
                stroke="#f97316"
                strokeWidth={2.5}
                dot={false}
                name="cumulative"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </>
  );
}
