import { createContext, useContext, useState, useMemo, useCallback, type ReactNode } from "react";
import { useApp, type Transaction } from "@/lib/store";
import { CategoryInsightsDialog, type CategoryInsights } from "./CategoryInsightsDialog";

interface CategoryModalCtx {
  openCategory: (name: string) => void;
}

const Ctx = createContext<CategoryModalCtx | null>(null);

export function useCategoryModal() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCategoryModal must be used within CategoryModalProvider");
  return c;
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

  const insights = useMemo<CategoryInsights | null>(() => {
    if (!name) return null;
    const all = transactions.filter((t) => t.category === name);
    if (all.length === 0) return null;
    const now = new Date();
    const cy = now.getFullYear();
    const cm = now.getMonth();
    const last = new Date(cy, cm - 1, 1);
    const ly = last.getFullYear();
    const lm = last.getMonth();
    const threeMonthsAgo = new Date(cy, cm - 2, 1);

    const inMonth = (t: Transaction, y: number, m: number) => {
      const d = new Date(t.date);
      return d.getFullYear() === y && d.getMonth() === m;
    };

    const thisMonthTx = all.filter((t) => inMonth(t, cy, cm));
    const lastMonthTx = all.filter((t) => inMonth(t, ly, lm));
    const last3Tx = all.filter((t) => {
      const d = new Date(t.date);
      return d >= threeMonthsAgo;
    });

    const sum = (arr: Transaction[]) => arr.reduce((s, t) => s + t.amount, 0);

    const totalAll = sum(all);
    const thisMonth = sum(thisMonthTx);
    const lastMonthVal = sum(lastMonthTx);
    const last3 = sum(last3Tx);

    const received = all.filter((t) => t.flowType === "received");
    const given = all.filter((t) => t.flowType === "given");
    const totalReceived = sum(received);
    const totalGiven = sum(given);

    const avg = all.length ? totalAll / all.length : 0;
    const highest = all.length ? [...all].sort((a, b) => b.amount - a.amount)[0]! : null;

    // Monthly trend (last 6 active months)
    const monthMap = new Map<string, number>();
    all.forEach((t) => {
      const k = t.date.substring(0, 7);
      monthMap.set(k, (monthMap.get(k) || 0) + t.amount);
    });
    const monthly = Array.from(monthMap.entries())
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .slice(0, 6)
      .reverse()
      .map(([k, v]) => ({ key: k, amount: v }));

    const cat = categories.find((c) => c.name === name);
    const color = cat?.color ?? "#f59e0b";
    const sortedTx = [...all].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );

    return {
      name,
      color,
      transactions: sortedTx,
      total: totalAll,
      thisMonth,
      lastMonth: lastMonthVal,
      last3Months: last3,
      totalReceived,
      totalGiven,
      avg,
      highest,
      monthly,
      count: all.length,
    };
  }, [name, transactions, categories]);

  const openCategory = useCallback((n: string) => setName(n), []);
  const close = useCallback(() => setName(null), []);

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
      />
    </Ctx.Provider>
  );
}
