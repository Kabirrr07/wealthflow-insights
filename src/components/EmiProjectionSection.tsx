import { useState, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { computeProjection } from "@/lib/emi-finance";
import type { EMI, Transaction } from "@/lib/types";

interface EmiProjectionSectionProps {
  emis: EMI[];
  transactions: Transaction[];
  monthlyIncomeGoal: number;
  now: Date;
  formatAmount: (n: number) => string;
}

export function EmiProjectionSection({
  emis,
  transactions,
  monthlyIncomeGoal,
  now,
  formatAmount,
}: EmiProjectionSectionProps) {
  const [range, setRange] = useState<"3" | "6" | "12" | "custom">("3");
  const [customDate, setCustomDate] = useState<string>(() => {
    const d = new Date(now.getFullYear(), now.getMonth() + 6, 1);
    return d.toISOString().split("T")[0]!;
  });

  const monthsToShow = useMemo(() => {
    if (range === "custom" && customDate) {
      const target = new Date(customDate + "T00:00:00");
      const diff =
        (target.getFullYear() - now.getFullYear()) * 12 + (target.getMonth() - now.getMonth()) + 1;
      return Math.max(1, Math.min(60, diff));
    }
    return parseInt(range);
  }, [range, customDate, now]);

  // Income for a given month key: real received income, else fall back to goal.
  const incomeFor = useMemo(() => {
    const map = new Map<string, number>();
    transactions.forEach((t) => {
      if (t.mode === "income" && t.flowType === "received") {
        const k = t.date.substring(0, 7);
        map.set(k, (map.get(k) || 0) + t.amount);
      }
    });
    return (key: string) => map.get(key) ?? monthlyIncomeGoal;
  }, [transactions, monthlyIncomeGoal]);

  const projection = useMemo(
    () => computeProjection(emis, now, monthsToShow, incomeFor),
    [emis, now, monthsToShow, incomeFor],
  );

  const totalEMI = projection.reduce((s, m) => s + m.emi, 0);
  const totalIncome = projection.reduce((s, m) => s + m.income, 0);
  const totalRemaining = totalIncome - totalEMI;
  const worstMonth = projection.reduce(
    (worst, m) => (m.remaining < worst.remaining ? m : worst),
    projection[0] ?? { remaining: 0, label: "—", key: "" },
  );

  return (
    <div className="bg-card rounded-2xl shadow-xs border border-border p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-1">
        <div>
          <h3 className="text-lg font-bold text-foreground tracking-tight">
            Remaining Balance — Salary After EMI
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Projects total salary minus EMI outflow for each upcoming month. Falls back to your
            monthly income goal when no income is logged.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["3", "6", "12", "custom"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                range === r
                  ? "bg-teal-600 text-white"
                  : "bg-muted text-muted-foreground hover:bg-muted/70"
              }`}
            >
              {r === "custom" ? "Date" : `${r}M`}
            </button>
          ))}
        </div>
      </div>

      {range === "custom" && (
        <div className="mt-3 mb-1 flex items-center gap-2">
          <label className="text-xs font-semibold text-muted-foreground">Until date:</label>
          <Input
            type="date"
            value={customDate}
            onChange={(e) => setCustomDate(e.target.value)}
            className="h-8 w-auto text-xs"
          />
          <span className="text-xs text-muted-foreground">({monthsToShow} months)</span>
        </div>
      )}

      {/* Period totals */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 mb-4">
        <div className="rounded-xl border border-border p-3 bg-muted/30">
          <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
            Period Income
          </p>
          <p className="text-base font-extrabold text-foreground mt-0.5">
            {formatAmount(totalIncome)}
          </p>
        </div>
        <div className="rounded-xl border border-border p-3 bg-teal-500/5">
          <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
            Period EMI
          </p>
          <p className="text-base font-extrabold text-teal-600 dark:text-teal-400 mt-0.5">
            {formatAmount(totalEMI)}
          </p>
        </div>
        <div
          className={`rounded-xl border p-3 ${
            totalRemaining >= 0
              ? "border-emerald-200 dark:border-emerald-900 bg-emerald-500/5"
              : "border-rose-200 dark:border-rose-900 bg-rose-500/5"
          }`}
        >
          <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
            Remaining
          </p>
          <p
            className={`text-base font-extrabold mt-0.5 ${
              totalRemaining >= 0
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 dark:text-rose-400"
            }`}
          >
            {totalRemaining >= 0 ? "+" : "-"}
            {formatAmount(Math.abs(totalRemaining))}
          </p>
        </div>
        <div className="rounded-xl border border-border p-3 bg-muted/30">
          <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
            Tightest Month
          </p>
          <p className="text-base font-extrabold text-foreground mt-0.5">
            {worstMonth.label}
            <span className="text-xs font-semibold text-muted-foreground ml-1">
              {worstMonth.remaining >= 0 ? "+" : "-"}
              {formatAmount(Math.abs(worstMonth.remaining))}
            </span>
          </p>
        </div>
      </div>

      {/* Per-month bars */}
      <div className="space-y-2.5">
        {projection.map((m) => {
          const maxIncome = Math.max(...projection.map((x) => x.income), 1);
          const incomePct = (m.income / maxIncome) * 100;
          const emiPct = m.income > 0 ? (m.emi / m.income) * 100 : 0;
          return (
            <div key={m.key} className="flex items-center gap-3">
              <span className="text-xs font-medium text-muted-foreground w-12 shrink-0">
                {m.label}
              </span>
              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-muted h-3 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-500 transition-all duration-500"
                      style={{ width: `${Math.min(incomePct, 100)}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-foreground w-20 text-right">
                    {formatAmount(m.income)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-muted h-3 rounded-full overflow-hidden relative">
                    <div
                      className="h-full rounded-full bg-teal-500 transition-all duration-500"
                      style={{ width: `${Math.min(emiPct, 100)}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-teal-600 dark:text-teal-400 w-20 text-right">
                    {formatAmount(m.emi)}
                  </span>
                </div>
              </div>
              <span
                className={`text-[11px] font-bold w-20 text-right shrink-0 ${
                  m.remaining >= 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {m.remaining >= 0 ? "+" : "-"}
                {formatAmount(Math.abs(m.remaining))}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
