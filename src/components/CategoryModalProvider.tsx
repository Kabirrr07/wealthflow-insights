import { createContext, useContext, useState, useMemo, useCallback, type ReactNode } from "react";
import { useApp, type Transaction } from "@/lib/store";
import {
  CategoryInsightsDialog,
  type CategoryInsights,
  type RangePreset,
} from "./CategoryInsightsDialog";

interface CategoryModalCtx {
  openCategory: (name: string) => void;
}

const Ctx = createContext<CategoryModalCtx | null>(null);

export function useCategoryModal() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCategoryModal must be used within CategoryModalProvider");
  return c;
}

export const RANGE_PRESETS: { id: RangePreset; label: string }[] = [
  { id: "thisMonth", label: "This Month" },
  { id: "lastMonth", label: "Last Month" },
  { id: "3m", label: "Last 3 Months" },
  { id: "6m", label: "Last 6 Months" },
  { id: "12m", label: "Last 12 Months" },
  { id: "thisYear", label: "This Year" },
  { id: "lastYear", label: "Last Year" },
  { id: "all", label: "All Time" },
];

export function rangeBounds(preset: RangePreset, now = new Date()): { start: Date; end: Date } {
  const cy = now.getFullYear();
  const cm = now.getMonth();
  switch (preset) {
    case "thisMonth":
      return { start: new Date(cy, cm, 1), end: new Date(cy, cm + 1, 0, 23, 59, 59) };
    case "lastMonth":
      return { start: new Date(cy, cm - 1, 1), end: new Date(cy, cm, 0, 23, 59, 59) };
    case "3m":
      return { start: new Date(cy, cm - 2, 1), end: new Date(cy, cm + 1, 0, 23, 59, 59) };
    case "6m":
      return { start: new Date(cy, cm - 5, 1), end: new Date(cy, cm + 1, 0, 23, 59, 59) };
    case "12m":
      return { start: new Date(cy, cm - 11, 1), end: new Date(cy, cm + 1, 0, 23, 59, 59) };
    case "thisYear":
      return { start: new Date(cy, 0, 1), end: new Date(cy, 11, 31, 23, 59, 59) };
    case "lastYear":
      return { start: new Date(cy - 1, 0, 1), end: new Date(cy - 1, 11, 31, 23, 59, 59) };
    case "all":
    default:
      return { start: new Date(1970, 0, 1), end: new Date(cy, cm + 1, 0, 23, 59, 59) };
  }
}

/**
 * A clickable inline category name. Renders as a button that opens the global
 * category insights modal showing every transaction in that category with
 * rich insights (this month, last month, 3-month, history, all editable).
 */
export function CategoryLink({
  name,
  className,
  children,
}: {
  name: string;
  className?: string;
  children?: ReactNode;
}) {
  const { openCategory } = useCategoryModal();
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        openCategory(name);
      }}
      className={`inline-flex items-center gap-1 text-left hover:underline decoration-amber-500/60 hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer ${className ?? ""}`}
    >
      {children ?? name}
    </button>
  );
}

export function CategoryModalProvider({ children }: { children: ReactNode }) {
  const { transactions, categories, getSettledAmount, setEditingTransaction, setIsAddModalOpen } =
    useApp();
  const [name, setName] = useState<string | null>(null);
  const [range, setRange] = useState<RangePreset>("all");
  const [customRange, setCustomRange] = useState<{ start: string; end: string } | null>(null);

  const openCategory = useCallback((n: string) => {
    setName(n);
    setRange("all");
    setCustomRange(null);
  }, []);
  const close = useCallback(() => setName(null), []);

  const insights = useMemo<CategoryInsights | null>(() => {
    if (!name) return null;
    const all = transactions.filter((t) => t.category === name);
    if (all.length === 0) return null;

    // Resolve active range bounds
    let start: Date;
    let end: Date;
    if (customRange && (customRange.start || customRange.end)) {
      start = customRange.start ? new Date(customRange.start + "T00:00:00") : new Date(1970, 0, 1);
      end = customRange.end
        ? new Date(customRange.end + "T23:59:59")
        : new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0, 23, 59, 59);
    } else {
      const b = rangeBounds(range);
      start = b.start;
      end = b.end;
    }

    // Period-scoped transactions + stats
    const inRange = (t: Transaction) => {
      const d = new Date(t.date + "T00:00:00");
      return d >= start && d <= end;
    };
    const period = all.filter(inRange);

    const now = new Date();
    const cy = now.getFullYear();
    const cm = now.getMonth();
    const inMonth = (t: Transaction, y: number, m: number) => {
      const d = new Date(t.date + "T00:00:00");
      return d.getFullYear() === y && d.getMonth() === m;
    };

    const thisMonthTx = all.filter((t) => inMonth(t, cy, cm));
    const lastMonthD = new Date(cy, cm - 1, 1);
    const lastMonthTx = all.filter((t) =>
      inMonth(t, lastMonthD.getFullYear(), lastMonthD.getMonth()),
    );
    const last3Tx = all.filter((t) => {
      const d = new Date(t.date + "T00:00:00");
      return d >= new Date(cy, cm - 2, 1);
    });

    const sum = (arr: Transaction[]) => arr.reduce((s, t) => s + t.amount, 0);
    const totalAll = sum(period);
    const totalLifetime = sum(all);
    const thisMonth = sum(thisMonthTx);
    const lastMonthVal = sum(lastMonthTx);
    const last3 = sum(last3Tx);

    const received = period.filter((t) => t.flowType === "received");
    const given = period.filter((t) => t.flowType === "given");
    const totalReceived = sum(received);
    const totalGiven = sum(given);

    const avg = period.length ? totalAll / period.length : 0;
    const highest = period.length ? [...period].sort((a, b) => b.amount - a.amount)[0]! : null;

    // Monthly trend within range (capped at 12 bars)
    const monthMap = new Map<string, number>();
    period.forEach((t) => {
      const k = t.date.substring(0, 7);
      monthMap.set(k, (monthMap.get(k) || 0) + t.amount);
    });
    const monthly = Array.from(monthMap.entries())
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .slice(0, 12)
      .reverse()
      .map(([k, v]) => ({ key: k, amount: v }));

    const cat = categories.find((c) => c.name === name);
    const color = cat?.color ?? "#f59e0b";
    const sortedTx = [...period].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );

    return {
      name,
      color,
      range,
      rangeStart: start.toISOString(),
      rangeEnd: end.toISOString(),
      transactions: sortedTx,
      total: totalAll,
      lifetimeTotal: totalLifetime,
      thisMonth,
      lastMonth: lastMonthVal,
      last3Months: last3,
      totalReceived,
      totalGiven,
      avg,
      highest,
      monthly,
      count: period.length,
      lifetimeCount: all.length,
    };
  }, [name, range, customRange, transactions, categories]);

  return (
    <Ctx.Provider value={{ openCategory }}>
      {children}
      <CategoryInsightsDialog
        insights={insights}
        onClose={close}
        onEdit={(tx) => {
          close();
          setEditingTransaction(tx);
          setIsAddModalOpen(true);
        }}
        getSettledAmount={getSettledAmount}
        range={range}
        onRangeChange={(r) => {
          setRange(r);
          setCustomRange(null);
        }}
        customRange={customRange}
        onCustomRangeChange={setCustomRange}
      />
    </Ctx.Provider>
  );
}
