import type { Transaction, Mode } from "@/lib/store";

export type AnalyticsPeriod =
  "this_month" | "last_month" | "this_quarter" | "this_year" | "last_year" | "all_time";

export type RangeMonths = 3 | 6 | 12 | 0;

export interface FilterState {
  search: string;
  flowFilter: string;
  categoryFilter: string;
  sortFilter: string;
  minAmount: string;
  maxAmount: string;
  settlementFilter: string;
}

export const PERIODS: { key: AnalyticsPeriod; label: string }[] = [
  { key: "this_month", label: "This Month" },
  { key: "last_month", label: "Last Month" },
  { key: "this_quarter", label: "This Quarter" },
  { key: "this_year", label: "This Year" },
  { key: "last_year", label: "Last Year" },
  { key: "all_time", label: "All Time" },
];

export const RANGES: { key: RangeMonths; label: string }[] = [
  { key: 3, label: "3M" },
  { key: 6, label: "6M" },
  { key: 12, label: "12M" },
  { key: 0, label: "All" },
];

export const DEFAULT_FILTERS: FilterState = {
  search: "",
  flowFilter: "all",
  categoryFilter: "all",
  sortFilter: "amount_desc",
  minAmount: "",
  maxAmount: "",
  settlementFilter: "all",
};

export function filterByPeriod(modeTx: Transaction[], period: AnalyticsPeriod): Transaction[] {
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
    const prev = new Date(curYear, curMonth - 1, 1);
    return modeTx.filter((t) => {
      const d = new Date(t.date);
      return d.getFullYear() === prev.getFullYear() && d.getMonth() === prev.getMonth();
    });
  }
  if (period === "this_quarter") {
    const q = Math.floor(curMonth / 3);
    return modeTx.filter((t) => {
      const d = new Date(t.date);
      return d.getFullYear() === curYear && Math.floor(d.getMonth() / 3) === q;
    });
  }
  if (period === "this_year") {
    return modeTx.filter((t) => new Date(t.date).getFullYear() === curYear);
  }
  if (period === "last_year") {
    return modeTx.filter((t) => new Date(t.date).getFullYear() === curYear - 1);
  }
  return modeTx;
}

export function applyFilters(list: Transaction[], f: FilterState): Transaction[] {
  let l = list;
  if (f.search.trim()) {
    const q = f.search.toLowerCase().trim();
    l = l.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        (t.notes && t.notes.toLowerCase().includes(q)) ||
        (t.counterparty && t.counterparty.toLowerCase().includes(q)) ||
        (t.tags && t.tags.some((tg) => tg.toLowerCase().includes(q))) ||
        t.category.toLowerCase().includes(q),
    );
  }
  if (f.flowFilter !== "all") l = l.filter((t) => t.flowType === f.flowFilter);
  if (f.categoryFilter !== "all") l = l.filter((t) => t.category === f.categoryFilter);
  if (f.settlementFilter !== "all") {
    if (f.settlementFilter === "settled") l = l.filter((t) => t.isSettled);
    if (f.settlementFilter === "unsettled") l = l.filter((t) => !t.isSettled);
  }
  const min = parseFloat(f.minAmount);
  const max = parseFloat(f.maxAmount);
  if (!isNaN(min)) l = l.filter((t) => t.amount >= min);
  if (!isNaN(max)) l = l.filter((t) => t.amount <= max);
  l = [...l].sort((a, b) => {
    if (f.sortFilter === "amount_desc") return b.amount - a.amount;
    if (f.sortFilter === "amount_asc") return a.amount - b.amount;
    if (f.sortFilter === "date_desc")
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    if (f.sortFilter === "date_asc") return new Date(a.date).getTime() - new Date(b.date).getTime();
    return 0;
  });
  return l;
}

export function countActiveFilters(f: FilterState): number {
  return (
    (f.search.trim() ? 1 : 0) +
    (f.flowFilter !== "all" ? 1 : 0) +
    (f.categoryFilter !== "all" ? 1 : 0) +
    (f.sortFilter !== "amount_desc" ? 1 : 0) +
    (f.minAmount.trim() ? 1 : 0) +
    (f.maxAmount.trim() ? 1 : 0) +
    (f.settlementFilter !== "all" ? 1 : 0)
  );
}

export function buildMonthlyTrend(modeTx: Transaction[], range: RangeMonths) {
  const result: { key: string; label: string; amount: number }[] = [];
  const now = new Date();
  const monthsCount = range === 0 ? 24 : range;
  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
    result.push({ key, label, amount: 0 });
  }
  const map = new Map(result.map((r) => [r.key, r]));
  modeTx.forEach((t) => {
    const entry = map.get(t.date.substring(0, 7));
    if (entry) entry.amount += t.amount;
  });
  return result;
}

export function buildCategoryBreakdown(
  filteredTx: Transaction[],
  categories: { name: string; color: string }[],
) {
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
}

export function computeHighestMonth(filteredTx: Transaction[]) {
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
}

export function computeAverageMonthly(modeTx: Transaction[]) {
  const monthsSet = new Set<string>();
  modeTx.forEach((t) => monthsSet.add(t.date.substring(0, 7)));
  const count = Math.max(monthsSet.size, 1);
  const sumAll = modeTx.reduce((s, t) => s + t.amount, 0);
  return Math.round(sumAll / count);
}

export interface OverviewTotals {
  totalWealth: number;
  totalInvestedAll: number;
  totalInvestmentValue: number;
  monthlyEMI: number;
  monthPurchaseTotal: number;
  monthPurchasesCount: number;
  incomeThisMonth: number;
  remainingSalary: number;
  totalNetWorth: number;
  emisCount: number;
  wealthCount: number;
}

export function computeOverviewTotals(
  wealthItems: { amount: number }[],
  investments: {
    initialValue: number;
    currentValue: number;
    contributions: { amount: number }[];
  }[],
  emis: { startDate: string; endDate: string; monthlyAmount: number }[],
  purchases: { amount: number; date: string }[],
  transactions: Transaction[],
): OverviewTotals {
  const totalWealth = wealthItems.reduce((s, i) => s + i.amount, 0);
  const totalInvestedAll = investments.reduce(
    (s, i) => s + i.initialValue + i.contributions.reduce((a, c) => a + c.amount, 0),
    0,
  );
  const totalInvestmentValue = investments.reduce((s, i) => s + i.currentValue, 0);
  const now = new Date();
  const monthlyEMI = emis.reduce((sum, e) => {
    const start = new Date(e.startDate + "T00:00:00");
    const end = new Date(e.endDate + "T00:00:00");
    if (now >= start && now <= end) return sum + e.monthlyAmount;
    return sum;
  }, 0);
  const currentMonthKey = now.toISOString().substring(0, 7);
  const monthPurchases = purchases.filter((p) => p.date.substring(0, 7) === currentMonthKey);
  const monthPurchaseTotal = monthPurchases.reduce((s, p) => s + p.amount, 0);
  const incomeThisMonth = transactions
    .filter(
      (t) =>
        t.mode === "income" &&
        t.flowType === "received" &&
        t.date.substring(0, 7) === currentMonthKey,
    )
    .reduce((s, t) => s + t.amount, 0);
  const remainingSalary = incomeThisMonth - monthlyEMI - monthPurchaseTotal;
  const totalNetWorth = totalWealth + totalInvestmentValue;
  return {
    totalWealth,
    totalInvestedAll,
    totalInvestmentValue,
    monthlyEMI,
    monthPurchaseTotal,
    monthPurchasesCount: monthPurchases.length,
    incomeThisMonth,
    remainingSalary,
    totalNetWorth,
    emisCount: emis.length,
    wealthCount: wealthItems.length,
  };
}

export function isIncomeMode(mode: Mode): boolean {
  return mode === "income";
}
