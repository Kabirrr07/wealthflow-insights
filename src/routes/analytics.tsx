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
} from "recharts";
import {
  TrendingUp,
  DollarSign,
  PieChart as PieIcon,
  Sparkles,
  ArrowUpRight,
  Target,
  Award,
  Wallet,
  Search,
  X,
  Filter,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MonthDrillDown } from "@/components/MonthDrillDown";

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
  "this_month" | "last_month" | "this_quarter" | "this_year" | "last_year" | "all_time";
type RangeMonths = 3 | 6 | 12 | 0; // 0 = all time (capped at 24m)

function AnalyticsPage() {
  const { mode, transactions, categories, formatAmount, currency } = useApp();
  const isIncome = mode === "income";

  const [period, setPeriod] = useState<AnalyticsPeriod>("all_time");
  const [range, setRange] = useState<RangeMonths>(6);
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [flowFilter, setFlowFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [sortFilter, setSortFilter] = useState<string>("amount_desc");
  const [minAmount, setMinAmount] = useState<string>("");
  const [maxAmount, setMaxAmount] = useState<string>("");
  const [settlementFilter, setSettlementFilter] = useState<string>("all");
  const [showFilters, setShowFilters] = useState(false);

  const modeTx = useMemo(() => transactions.filter((t) => t.mode === mode), [transactions, mode]);

  const applyExtra = (list: typeof modeTx) => {
    let l = list;
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      l = l.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.notes && t.notes.toLowerCase().includes(q)) ||
          (t.counterparty && t.counterparty.toLowerCase().includes(q)) ||
          (t.tags && t.tags.some((tg) => tg.toLowerCase().includes(q))) ||
          t.category.toLowerCase().includes(q),
      );
    }
    if (flowFilter !== "all") l = l.filter((t) => t.flowType === flowFilter);
    if (categoryFilter !== "all") l = l.filter((t) => t.category === categoryFilter);
    if (settlementFilter !== "all") {
      if (settlementFilter === "settled") l = l.filter((t) => t.isSettled);
      if (settlementFilter === "unsettled") l = l.filter((t) => !t.isSettled);
    }
    const min = parseFloat(minAmount);
    const max = parseFloat(maxAmount);
    if (!isNaN(min)) l = l.filter((t) => t.amount >= min);
    if (!isNaN(max)) l = l.filter((t) => t.amount <= max);
    // sort
    l = [...l].sort((a, b) => {
      if (sortFilter === "amount_desc") return b.amount - a.amount;
      if (sortFilter === "amount_asc") return a.amount - b.amount;
      if (sortFilter === "date_desc")
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      if (sortFilter === "date_asc") return new Date(a.date).getTime() - new Date(b.date).getTime();
      return 0;
    });
    return l;
  };

  const filteredTx = useMemo(() => {
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth();
    let base = modeTx;
    if (period === "this_month") {
      base = modeTx.filter((t) => {
        const d = new Date(t.date);
        return d.getFullYear() === curYear && d.getMonth() === curMonth;
      });
    } else if (period === "last_month") {
      const prev = new Date(curYear, curMonth - 1, 1);
      base = modeTx.filter((t) => {
        const d = new Date(t.date);
        return d.getFullYear() === prev.getFullYear() && d.getMonth() === prev.getMonth();
      });
    } else if (period === "this_quarter") {
      const q = Math.floor(curMonth / 3);
      base = modeTx.filter((t) => {
        const d = new Date(t.date);
        return d.getFullYear() === curYear && Math.floor(d.getMonth() / 3) === q;
      });
    } else if (period === "this_year") {
      base = modeTx.filter((t) => new Date(t.date).getFullYear() === curYear);
    } else if (period === "last_year") {
      base = modeTx.filter((t) => new Date(t.date).getFullYear() === curYear - 1);
    }
    return applyExtra(base);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    modeTx,
    period,
    search,
    flowFilter,
    categoryFilter,
    sortFilter,
    minAmount,
    maxAmount,
    settlementFilter,
  ]);

  const totalAmount = useMemo(() => filteredTx.reduce((s, t) => s + t.amount, 0), [filteredTx]);

  // Highest income/debt computed PER MONTH (the best single month's total),
  // not the single largest transaction.
  const highestTx = useMemo(() => {
    if (filteredTx.length === 0) return null;
    const byMonth = new Map<string, number>();
    filteredTx.forEach((t) => {
      const key = t.date.substring(0, 7);
      byMonth.set(key, (byMonth.get(key) || 0) + t.amount);
    });
    let bestKey: string | null = null;
    let bestVal = -Infinity;
    byMonth.forEach((val, key) => {
      if (val > bestVal) {
        bestVal = val;
        bestKey = key;
      }
    });
    if (!bestKey) return null;
    const label = new Date(bestKey + "-01T00:00:00").toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    });
    return { amount: bestVal, label, key: bestKey };
  }, [filteredTx]);

  const averageMonthly = useMemo(() => {
    const monthsSet = new Set<string>();
    modeTx.forEach((t) => monthsSet.add(t.date.substring(0, 7)));
    const count = Math.max(monthsSet.size, 1);
    const sumAll = modeTx.reduce((s, t) => s + t.amount, 0);
    return Math.round(sumAll / count);
  }, [modeTx]);

  // Monthly trend driven by the range selector (3/6/12/All)
  const monthlyTrendData = useMemo(() => {
    const result: { key: string; label: string; amount: number }[] = [];
    const now = new Date();
    const monthsCount = range === 0 ? 24 : range;
    for (let i = monthsCount - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.toISOString().substring(0, 7);
      const label = d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
      result.push({ key, label, amount: 0 });
    }
    const map = new Map(result.map((r) => [r.key, r]));
    modeTx.forEach((t) => {
      const entry = map.get(t.date.substring(0, 7));
      if (entry) entry.amount += t.amount;
    });
    return result;
  }, [modeTx, range]);

  const categoryBreakdownData = useMemo(() => {
    const map = new Map<string, number>();
    filteredTx.forEach((t) => map.set(t.category, (map.get(t.category) || 0) + t.amount));
    const colorMap = new Map<string, string>();
    categories.forEach((c) => colorMap.set(c.name, c.color));
    const defaults = [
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
        color: colorMap.get(name) || defaults[index % defaults.length]!,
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

  const ranges: { key: RangeMonths; label: string }[] = [
    { key: 3, label: "3M" },
    { key: 6, label: "6M" },
    { key: 12, label: "12M" },
    { key: 0, label: "All" },
  ];

  const clearFilters = () => {
    setSearch("");
    setFlowFilter("all");
    setCategoryFilter("all");
    setSortFilter("amount_desc");
    setMinAmount("");
    setMaxAmount("");
    setSettlementFilter("all");
  };
  const activeFilterCount =
    (search.trim() ? 1 : 0) +
    (flowFilter !== "all" ? 1 : 0) +
    (categoryFilter !== "all" ? 1 : 0) +
    (sortFilter !== "amount_desc" ? 1 : 0) +
    (minAmount.trim() ? 1 : 0) +
    (maxAmount.trim() ? 1 : 0) +
    (settlementFilter !== "all" ? 1 : 0);

  return (
    <div className="space-y-6">
      {/* Title & Filters */}
      <div className="flex flex-col gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
            {isIncome ? "Income Analytics" : "Debt Analytics"}
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Visualize velocity, category distribution and historical trends. Tap a chart bar to
            drill into a month.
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

        {/* Advanced filters toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer select-none"
          >
            <Filter className={`w-4 h-4 ${isIncome ? "text-blue-600" : "text-rose-600"}`} />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full text-white ${
                  isIncome ? "bg-blue-600" : "bg-rose-600"
                }`}
              >
                {activeFilterCount}
              </span>
            )}
          </button>
          {activeFilterCount > 0 && (
            <button
              onClick={clearFilters}
              className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Clear
            </button>
          )}
        </div>

        {showFilters && (
          <div className="p-4 rounded-xl border border-border bg-card shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 animate-in fade-in-50 duration-200">
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                Search
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-muted-foreground" />
                <Input
                  placeholder="Title, client, note, tag..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-8 h-9 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                {isIncome ? "Flow Type" : "Debt Type"}
              </label>
              <Select value={flowFilter} onValueChange={setFlowFilter}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="All Flows" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Flows</SelectItem>
                  <SelectItem value="received">
                    {isIncome ? "Earned (Received)" : "Borrowed (Liabilities)"}
                  </SelectItem>
                  <SelectItem value="given">
                    {isIncome ? "Disbursed (Given)" : "Lent (Receivable)"}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                Category
              </label>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories
                    .filter((c) => c.mode === mode || c.mode === "both")
                    .map((c) => (
                      <SelectItem key={c.id} value={c.name}>
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: c.color }}
                          />
                          <span>{c.name}</span>
                        </div>
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                Sort Order
              </label>
              <Select value={sortFilter} onValueChange={setSortFilter}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="amount_desc">Amount: Highest First</SelectItem>
                  <SelectItem value="amount_asc">Amount: Lowest First</SelectItem>
                  <SelectItem value="date_desc">Date: Newest First</SelectItem>
                  <SelectItem value="date_asc">Date: Oldest First</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                Amount Range ({currency.symbol})
              </label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  step="any"
                  placeholder="Min"
                  value={minAmount}
                  onChange={(e) => setMinAmount(e.target.value)}
                  className="h-9 text-xs"
                />
                <span className="text-muted-foreground text-xs">to</span>
                <Input
                  type="number"
                  step="any"
                  placeholder="Max"
                  value={maxAmount}
                  onChange={(e) => setMaxAmount(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                Settlement
              </label>
              <Select value={settlementFilter} onValueChange={setSettlementFilter}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Records</SelectItem>
                  <SelectItem value="settled">Settled Only</SelectItem>
                  <SelectItem value="unsettled">Unsettled Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}
      </div>

      {/* Month drill-down panel */}
      {selectedMonth && (
        <MonthDrillDown
          monthKey={selectedMonth}
          onClose={() => setSelectedMonth(null)}
          modeTx={modeTx}
          categories={categories}
          formatAmount={formatAmount}
          isIncome={isIncome}
        />
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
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
        <div className="rounded-2xl shadow-xs border p-6 bg-purple-50/80 dark:bg-purple-950/30 border-purple-200 dark:border-purple-900/50">
          <p className="text-sm font-medium mb-1 text-purple-600 dark:text-purple-400">
            Highest {isIncome ? "Income" : "Debt"} Month
          </p>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-purple-950 dark:text-purple-100 tracking-tight">
            {highestTx ? formatAmount(highestTx.amount) : formatAmount(0)}
          </h3>
          <p className="text-xs mt-1.5 text-purple-600/80 dark:text-purple-300 truncate">
            {highestTx ? highestTx.label : "No data"}
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 grid-cols-1 lg:grid-cols-3">
        {/* Monthly Trend Bar Chart with range selector */}
        <div className="bg-card rounded-2xl shadow-xs border border-border p-6 lg:col-span-2 min-h-[440px] flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <div>
                <h3 className="text-lg font-bold text-foreground tracking-tight">Monthly Trend</h3>
                <p className="text-xs text-muted-foreground">
                  Tap a bar to drill into that month's insights
                </p>
              </div>
              <div className="flex items-center gap-1 bg-muted/60 p-0.5 rounded-lg border border-border self-start sm:self-auto">
                {ranges.map((r) => (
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
                    if (payload && payload.key) setSelectedMonth(payload.key);
                  }}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Breakdown Donut */}
        <div className="bg-card rounded-2xl shadow-xs border border-border p-6 min-h-[440px] flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-foreground tracking-tight mb-1">
              Category Breakdown
            </h3>
            <p className="text-xs text-muted-foreground mb-4">
              Distribution across categories for this period
            </p>
          </div>
          <div className="w-full h-[300px] flex items-center justify-center">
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

      {/* Income by Category Cards */}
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
                  <div className="w-full bg-muted h-1.5 rounded-full mt-3 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(pct, 100)}%`, backgroundColor: item.color }}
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
