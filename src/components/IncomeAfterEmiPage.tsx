import { useState, useMemo } from "react";
import { useApp } from "@/lib/store";
import { Input } from "@/components/ui/input";
import { computeProjection, computeProjectionRange } from "@/lib/emi-finance";
import type { EMI, Transaction, Settlement } from "@/lib/types";
import { ArrowDownRight, ArrowUpRight, TrendingDown, Wallet, Calendar } from "lucide-react";

interface IncomeAfterEmiPageProps {}

export function IncomeAfterEmiPage({}: IncomeAfterEmiPageProps) {
  const { emis, transactions, settlements, purchases, formatAmount } = useApp();
  const now = new Date();
  const [range, setRange] = useState<"3" | "6" | "12" | "custom">("6");
  const [customDate, setCustomDate] = useState<string>(() => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    return d.toISOString().split("T")[0]!;
  });

  // Income for a given month key — ONLY actual received income, no goal fallback.
  const incomeFor = useMemo(() => {
    const map = new Map<string, number>();
    transactions.forEach((t) => {
      if (t.mode === "income" && t.flowType === "received") {
        const k = t.date.substring(0, 7);
        map.set(k, (map.get(k) || 0) + t.amount);
      }
    });
    return (key: string) => map.get(key) ?? 0;
  }, [transactions]);

  // Borrowed-money settlements (debt "received" payments) for a given month key.
  const borrowedPaidFor = useMemo(() => {
    const map = new Map<string, number>();
    const borrowedTxIds = new Set(
      transactions.filter((t) => t.mode === "debt" && t.flowType === "received").map((t) => t.id),
    );
    settlements.forEach((s) => {
      if (!borrowedTxIds.has(s.transactionId)) return;
      const k = s.date.substring(0, 7);
      map.set(k, (map.get(k) || 0) + s.amount);
    });
    return (key: string) => map.get(key) ?? 0;
  }, [transactions, settlements]);

  // One-time purchases for a given month key.
  const purchasesFor = useMemo(() => {
    const map = new Map<string, number>();
    purchases.forEach((p) => {
      const k = p.date.substring(0, 7);
      map.set(k, (map.get(k) || 0) + p.amount);
    });
    return (key: string) => map.get(key) ?? 0;
  }, [purchases]);

  const projection = useMemo(() => {
    if (range === "custom" && customDate) {
      const from = new Date(customDate + "T00:00:00");
      return computeProjectionRange(emis, now, from, incomeFor);
    }
    return computeProjection(emis, now, parseInt(range), incomeFor);
  }, [emis, now, range, customDate, incomeFor]);

  // Attach borrowed-paid + purchases per month for the "remaining" calc.
  const rows = projection.map((m) => {
    const borrowedPaid = borrowedPaidFor(m.key);
    const purchasesAmt = purchasesFor(m.key);
    const incomeAfterEmi = m.income - m.emi;
    const netRemaining = incomeAfterEmi - borrowedPaid - purchasesAmt;
    return { ...m, borrowedPaid, purchasesAmt, incomeAfterEmi, netRemaining };
  });

  const totalIncome = rows.reduce((s, m) => s + m.income, 0);
  const totalEMI = rows.reduce((s, m) => s + m.emi, 0);
  const totalBorrowedPaid = rows.reduce((s, m) => s + m.borrowedPaid, 0);
  const totalPurchases = rows.reduce((s, m) => s + m.purchasesAmt, 0);
  const totalNet = totalIncome - totalEMI - totalBorrowedPaid - totalPurchases;
  const worstMonth = rows.reduce(
    (worst, m) => (m.netRemaining < worst.netRemaining ? m : worst),
    rows[0] ?? { netRemaining: 0, label: "—", key: "" },
  );

  const round2 = (n: number) => Math.round(n * 100) / 100;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              Cashflow Insight
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
            Income After EMI
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Actual income minus EMI outflow and borrowed-money payments for each month. Uses only
            real logged income — no assumptions when a month has none.
          </p>
        </div>
      </div>

      <div className="bg-card rounded-2xl shadow-xs border border-border p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-1">
          <div>
            <h3 className="text-lg font-bold text-foreground tracking-tight">Past Months</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Income − EMI − borrowed payments, per month.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(["3", "6", "12", "custom"] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  range === r
                    ? "bg-blue-600 text-white"
                    : "bg-muted text-muted-foreground hover:bg-muted/70"
                }`}
              >
                {r === "custom" ? "From date" : `${r}M`}
              </button>
            ))}
          </div>
        </div>

        {range === "custom" && (
          <div className="mt-3 mb-1 flex items-center gap-2">
            <label className="text-xs font-semibold text-muted-foreground">From date:</label>
            <Input
              type="date"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              className="h-8 w-auto text-xs"
            />
            <span className="text-xs text-muted-foreground">({rows.length} months)</span>
          </div>
        )}

        {/* Period totals */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4 mb-4">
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
          <div className="rounded-xl border border-border p-3 bg-rose-500/5">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
              Borrowed Paid
            </p>
            <p className="text-base font-extrabold text-rose-600 dark:text-rose-400 mt-0.5">
              {formatAmount(totalBorrowedPaid)}
            </p>
          </div>
          <div className="rounded-xl border border-border p-3 bg-pink-500/5">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
              Purchases
            </p>
            <p className="text-base font-extrabold text-pink-600 dark:text-pink-400 mt-0.5">
              {formatAmount(totalPurchases)}
            </p>
          </div>
          <div
            className={`rounded-xl border p-3 ${
              totalNet >= 0
                ? "border-emerald-200 dark:border-emerald-900 bg-emerald-500/5"
                : "border-rose-200 dark:border-rose-900 bg-rose-500/5"
            }`}
          >
            <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
              Net Remaining
            </p>
            <p
              className={`text-base font-extrabold mt-0.5 ${
                totalNet >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {totalNet >= 0 ? "+" : "-"}
              {formatAmount(Math.abs(totalNet))}
            </p>
          </div>
        </div>

        {/* Per-month bars */}
        <div className="space-y-2.5">
          {rows.map((m) => {
            const maxIncome = Math.max(...rows.map((x) => x.income), 1);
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
                  {m.borrowedPaid > 0 && (
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-muted h-2 rounded-full overflow-hidden relative">
                        <div
                          className="h-full rounded-full bg-rose-400 transition-all duration-500"
                          style={{ width: `${Math.min(emiPct, 100)}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 w-20 text-right">
                        {formatAmount(m.borrowedPaid)}
                      </span>
                    </div>
                  )}
                  {m.purchasesAmt > 0 && (
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-muted h-2 rounded-full overflow-hidden relative">
                        <div
                          className="h-full rounded-full bg-pink-400 transition-all duration-500"
                          style={{ width: `${Math.min(emiPct, 100)}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-semibold text-pink-600 dark:text-pink-400 w-20 text-right">
                        {formatAmount(m.purchasesAmt)}
                      </span>
                    </div>
                  )}
                </div>
                <span
                  className={`text-[11px] font-bold w-20 text-right shrink-0 ${
                    m.netRemaining >= 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {m.netRemaining >= 0 ? "+" : "-"}
                  {formatAmount(Math.abs(m.netRemaining))}
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-3 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Income
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-500" /> EMI
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" /> Borrowed paid
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-pink-400" /> Purchases
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Net remaining
          </span>
        </div>
      </div>
    </div>
  );
}
