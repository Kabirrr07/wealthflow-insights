import { useMemo } from "react";
import { CalendarDays, ArrowLeft, Award, Zap, Coins } from "lucide-react";
import { CategoryLink } from "@/components/CategoryModalProvider";
import type { Category, Transaction } from "@/lib/store";

interface MonthDrillDownProps {
  monthKey: string;
  onClose: () => void;
  modeTx: Transaction[];
  categories: Category[];
  formatAmount: (n: number) => string;
  isIncome: boolean;
}

export function MonthDrillDown({
  monthKey,
  onClose,
  modeTx,
  categories,
  formatAmount,
  isIncome,
}: MonthDrillDownProps) {
  const monthTx = useMemo(
    () => modeTx.filter((t) => t.date.substring(0, 7) === monthKey),
    [modeTx, monthKey],
  );
  const total = monthTx.reduce((s, t) => s + t.amount, 0);
  const received = monthTx
    .filter((t) => t.flowType === "received")
    .reduce((s, t) => s + t.amount, 0);
  const given = monthTx.filter((t) => t.flowType === "given").reduce((s, t) => s + t.amount, 0);
  const highest = monthTx.length ? [...monthTx].sort((a, b) => b.amount - a.amount)[0]! : null;
  const avg = monthTx.length ? Math.round(total / monthTx.length) : 0;

  const catMap = new Map<string, number>();
  monthTx.forEach((t) => catMap.set(t.category, (catMap.get(t.category) || 0) + t.amount));
  const catList = Array.from(catMap.entries()).sort((a, b) => b[1] - a[1]);
  const topCat = catList[0];
  const colorMap = new Map(categories.map((c) => [c.name, c.color]));

  const label = new Date(monthKey + "-01T00:00:00").toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="rounded-2xl border border-blue-200 dark:border-blue-900/50 bg-blue-50/60 dark:bg-blue-950/30 p-5 animate-in fade-in-50 slide-in-from-top-2 duration-200">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h3 className="text-lg font-bold text-foreground">{label} — Insights</h3>
        </div>
        <button
          onClick={onClose}
          className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Close
        </button>
      </div>

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <div className="p-3 rounded-xl bg-card border border-border">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Total
          </p>
          <p className="text-lg font-extrabold text-foreground">{formatAmount(total)}</p>
        </div>
        <div className="p-3 rounded-xl bg-card border border-border">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {isIncome ? "Received" : "Borrowed"}
          </p>
          <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
            {formatAmount(received)}
          </p>
        </div>
        <div className="p-3 rounded-xl bg-card border border-border">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {isIncome ? "Given" : "Lent"}
          </p>
          <p className="text-lg font-extrabold text-blue-600 dark:text-blue-400">
            {formatAmount(given)}
          </p>
        </div>
        <div className="p-3 rounded-xl bg-card border border-border">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Avg / Entry
          </p>
          <p className="text-lg font-extrabold text-foreground">{formatAmount(avg)}</p>
        </div>
      </div>

      <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 mt-3">
        <div className="p-3 rounded-xl bg-card border border-border flex items-center justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Top Category
            </p>
            <p className="text-sm font-bold text-foreground">{topCat ? topCat[0] : "—"}</p>
          </div>
          {topCat && (
            <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <Award className="w-4 h-4" />
            </div>
          )}
        </div>
        <div className="p-3 rounded-xl bg-card border border-border flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Highest Entry
            </p>
            <p className="text-sm font-bold text-foreground truncate">
              {highest ? `${highest.title} • ${formatAmount(highest.amount)}` : "—"}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
            <Zap className="w-4 h-4" />
          </div>
        </div>
      </div>

      {catList.length > 0 && (
        <div className="mt-3 space-y-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Category breakdown
          </p>
          {catList.map(([name, val]) => {
            const pct = total > 0 ? (val / total) * 100 : 0;
            return (
              <div key={name} className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: colorMap.get(name) || "#3b82f6" }}
                />
                <span className="text-xs font-medium text-foreground w-28 sm:w-40 truncate">
                  <CategoryLink name={name} />
                </span>
                <div className="flex-1 bg-muted h-1.5 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${pct}%`, backgroundColor: colorMap.get(name) || "#3b82f6" }}
                  />
                </div>
                <span className="text-xs font-semibold text-foreground w-20 text-right">
                  {formatAmount(val)}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
        <Coins className="w-3.5 h-3.5" />
        <span>
          {monthTx.length} entries in {label}
        </span>
      </div>
    </div>
  );
}
