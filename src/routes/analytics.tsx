import { useState, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useApp } from "@/lib/store";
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
  AreaChart,
  Area,
} from "recharts";
import {
  CalendarRange,
  ChevronDown,
  TrendingUp,
  DollarSign,
  PieChart as PieIcon,
  Sparkles,
  ArrowUpRight,
  Target,
  Award,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/analytics")({
  head: () => ({
    meta: [
      { title: "Analytics & Insights — IncomeTracker Pro" },
      {
        name: "description",
        content:
          "Interactive visualizations, monthly income breakdown, category distribution and financial velocity.",
      },
      { property: "og:title", content: "Analytics & Insights — IncomeTracker Pro" },
      {
        property: "og:description",
        content: "Deep financial analytics and visualizations for your earnings.",
      },
    ],
  }),
  component: AnalyticsPage,
});

type AnalyticsPeriod =
  "this_month" | "last_month" | "this_quarter" | "this_year" | "last_year" | "all_time" | "custom";

function AnalyticsPage() {
  const { mode, transactions, categories, formatAmount, currency } = useApp();
  const isIncome = mode === "income";

  const [period, setPeriod] = useState<AnalyticsPeriod>("all_time");

  const modeTx = useMemo(() => {
    return transactions.filter((t) => t.mode === mode);
  }, [transactions, mode]);

  // Filtered dataset for selected period
  const filteredTx = useMemo(() => {
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth();

    if (period === "this_month") {
      return modeTx.filter((t) => {
        const d = new Date(t.date);
        return d.getFullYear() === curYear && d.getMonth() === curMonth;
      });
    }
    if (period === "last_month") {
      const prevDate = new Date(curYear, curMonth - 1, 1);
      return modeTx.filter((t) => {
        const d = new Date(t.date);
        return d.getFullYear() === prevDate.getFullYear() && d.getMonth() === prevDate.getMonth();
      });
    }
    if (period === "this_quarter") {
      const curQuarter = Math.floor(curMonth / 3);
      return modeTx.filter((t) => {
        const d = new Date(t.date);
        return d.getFullYear() === curYear && Math.floor(d.getMonth() / 3) === curQuarter;
      });
    }
    if (period === "this_year") {
      return modeTx.filter((t) => new Date(t.date).getFullYear() === curYear);
    }
    if (period === "last_year") {
      return modeTx.filter((t) => new Date(t.date).getFullYear() === curYear - 1);
    }
    return modeTx;
  }, [modeTx, period]);

  // Aggregate stats
  const totalAmount = useMemo(() => {
    return filteredTx.reduce((sum, t) => sum + t.amount, 0);
  }, [filteredTx]);

  // Highest transaction
  const highestTx = useMemo(() => {
    if (filteredTx.length === 0) return null;
    return [...filteredTx].sort((a, b) => b.amount - a.amount)[0];
  }, [filteredTx]);

  // Average monthly (over past 6 months)
  const averageMonthly = useMemo(() => {
    const monthsSet = new Set<string>();
    modeTx.forEach((t) => {
      const ym = t.date.substring(0, 7);
      monthsSet.add(ym);
    });
    const count = Math.max(monthsSet.size, 1);
    const sumAll = modeTx.reduce((sum, t) => sum + t.amount, 0);
    return Math.round(sumAll / count);
  }, [modeTx]);

  // Monthly trend chart data (last 6 months chronological)
  const monthlyTrendData = useMemo(() => {
    const monthsMap = new Map<string, number>();

    // Generate last 6 months keys
    const result = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.toISOString().substring(0, 7); // YYYY-MM
      const label = d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
      monthsMap.set(key, 0);
      result.push({ key, label, amount: 0 });
    }

    // Populate with actual data
    modeTx.forEach((t) => {
      const key = t.date.substring(0, 7);
      if (monthsMap.has(key)) {
        monthsMap.set(key, (monthsMap.get(key) || 0) + t.amount);
      }
    });

    return result.map((item) => ({
      ...item,
      amount: monthsMap.get(item.key) || 0,
    }));
  }, [modeTx]);

  // Category breakdown data
  const categoryBreakdownData = useMemo(() => {
    const map = new Map<string, number>();
    filteredTx.forEach((t) => {
      map.set(t.category, (map.get(t.category) || 0) + t.amount);
    });

    const categoryColorMap = new Map<string, string>();
    categories.forEach((c) => categoryColorMap.set(c.name, c.color));

    const defaultColors = [
      "#3b82f6",
      "#10b981",
      "#8b5cf6",
      "#f59e0b",
      "#ec4899",
      "#06b6d4",
      "#6366f1",
      "#64748b",
    ];

    return Array.from(map.entries())
      .map(([name, value], index) => ({
        name,
        value,
        color: categoryColorMap.get(name) || defaultColors[index % defaultColors.length],
      }))
      .sort((a, b) => b.value - a.value);
  }, [filteredTx, categories]);

  const periods: { key: AnalyticsPeriod; label: string }[] = [
    { key: "this_month", label: "This Month" },
    { key: "last_month", label: "Last Month" },
    { key: "this_quarter", label: "This Quarter" },
    { key: "this_year", label: "This Year" },
    { key: "last_year", label: "Last Year" },
    { key: "all_time", label: "All Time" },
  ];

  return (
    <div className="space-y-6">
      {/* Title & Filters */}
      <div className="flex flex-col gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
            {isIncome ? "Income Analytics" : "Debt Analytics"}
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Visualize income velocity, category distribution and historical trends.
          </p>
        </div>

        {/* Period Pills - horizontally scrollable on mobile */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {periods.map((p) => {
            const isActive = period === p.key;
            return (
              <button
                key={p.key}
                onClick={() => setPeriod(p.key)}
                className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-full transition-all border whitespace-nowrap shrink-0 ${
                  isActive
                    ? isIncome
                      ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                      : "bg-rose-600 text-white border-rose-600 shadow-xs"
                    : "bg-card text-muted-foreground border-border hover:bg-muted/60 hover:text-foreground"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Cards (Matches exact look of original app's 3-card analytics row) */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        {/* Total Income */}
        <div className="rounded-2xl shadow-xs border p-6 bg-blue-50/80 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900/50">
          <p className="text-sm font-medium mb-1 text-blue-600 dark:text-blue-400">
            Total {isIncome ? "Income" : "Debt"}
          </p>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-blue-950 dark:text-blue-100 tracking-tight">
            {formatAmount(totalAmount)}
          </h3>
          <p className="text-xs mt-1.5 text-blue-600/80 dark:text-blue-300">
            For selected period ({filteredTx.length} items)
          </p>
        </div>

        {/* Average Monthly */}
        <div className="rounded-2xl shadow-xs border p-6 bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50">
          <p className="text-sm font-medium mb-1 text-emerald-600 dark:text-emerald-400">
            Average Monthly
          </p>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-emerald-950 dark:text-emerald-100 tracking-tight">
            {formatAmount(averageMonthly)}
          </h3>
          <p className="text-xs mt-1.5 text-emerald-600/80 dark:text-emerald-300">
            Based on active historical months
          </p>
        </div>

        {/* Highest Income */}
        <div className="rounded-2xl shadow-xs border p-6 bg-purple-50/80 dark:bg-purple-950/30 border-purple-200 dark:border-purple-900/50">
          <p className="text-sm font-medium mb-1 text-purple-600 dark:text-purple-400">
            Highest {isIncome ? "Income" : "Debt"}
          </p>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-purple-950 dark:text-purple-100 tracking-tight">
            {highestTx ? formatAmount(highestTx.amount) : formatAmount(0)}
          </h3>
          <p className="text-xs mt-1.5 text-purple-600/80 dark:text-purple-300 truncate">
            {highestTx ? `${highestTx.title} (${highestTx.date})` : "No data"}
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 grid-cols-1 lg:grid-cols-3">
        {/* Monthly Trend Bar Chart */}
        <div className="bg-card rounded-2xl shadow-xs border border-border p-6 lg:col-span-2 min-h-[420px] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-foreground tracking-tight">Monthly Trend</h3>
                <p className="text-xs text-muted-foreground">
                  Cashflow trajectory over the last 6 months
                </p>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-muted font-medium text-muted-foreground">
                6M Window
              </span>
            </div>
          </div>

          <div className="w-full h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyTrendData}
                margin={{ top: 10, right: 10, left: 10, bottom: 20 }}
              >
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
                    `${currency.symbol}${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`
                  }
                />
                <Tooltip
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
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Breakdown Donut / Pie Chart */}
        <div className="bg-card rounded-2xl shadow-xs border border-border p-6 min-h-[420px] flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-foreground tracking-tight mb-1">
              Category Breakdown
            </h3>
            <p className="text-xs text-muted-foreground mb-4">
              Distribution across categories for this period
            </p>
          </div>

          <div className="w-full h-[280px] flex items-center justify-center">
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
                      <Cell key={`cell-${index}`} fill={entry.color} />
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

      {/* Income by Category Cards (Exact replica of original bottom grid) */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-foreground tracking-tight">
          {isIncome ? "Income" : "Debt"} by Category
        </h3>

        {categoryBreakdownData.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground bg-muted/20 rounded-2xl border border-dashed border-border">
            No data for this period.
          </div>
        ) : (
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {categoryBreakdownData.map((item) => {
              const pct = totalAmount > 0 ? (item.value / totalAmount) * 100 : 0;
              return (
                <div
                  key={item.name}
                  className="p-5 rounded-2xl border border-border bg-card shadow-xs hover:border-border/80 transition-all"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-sm font-semibold text-foreground">{item.name}</span>
                    </div>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                      {pct.toFixed(1)}%
                    </span>
                  </div>

                  <p className="text-xl font-bold text-foreground tracking-tight">
                    {formatAmount(item.value)}
                  </p>

                  {/* Visual Progress Bar */}
                  <div className="w-full bg-muted h-1.5 rounded-full mt-3 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(pct, 100)}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
