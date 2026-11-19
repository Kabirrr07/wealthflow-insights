import { useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Award, Zap } from "lucide-react";
import type { Category, Transaction } from "@/lib/store";

interface CategoryPopupProps {
  categoryName: string | null;
  onClose: () => void;
  modeTx: Transaction[];
  categories: Category[];
  formatAmount: (n: number) => string;
  isIncome: boolean;
}

export function CategoryPopup({
  categoryName,
  onClose,
  modeTx,
  categories,
  formatAmount,
  isIncome,
}: CategoryPopupProps) {
  const categoryPopupTx = useMemo(() => {
    if (!categoryName) return [];
    return modeTx
      .filter((t) => t.category === categoryName)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [modeTx, categoryName]);

  const total = categoryPopupTx.reduce((s, t) => s + t.amount, 0);
  const received = categoryPopupTx
    .filter((t) => t.flowType === "received")
    .reduce((s, t) => s + t.amount, 0);
  const given = categoryPopupTx
    .filter((t) => t.flowType === "given")
    .reduce((s, t) => s + t.amount, 0);
  const avg = categoryPopupTx.length > 0 ? Math.round(total / categoryPopupTx.length) : 0;
  const highest = categoryPopupTx.length
    ? [...categoryPopupTx].sort((a, b) => b.amount - a.amount)[0]!
    : null;
  const color = useMemo(() => {
    const c = categories.find((c) => c.name === categoryName);
    return c?.color ?? "#3b82f6";
  }, [categories, categoryName]);

  const monthly = useMemo(() => {
    if (!categoryName) return [];
    const map = new Map<string, number>();
    categoryPopupTx.forEach((t) => {
      const k = t.date.substring(0, 7);
      map.set(k, (map.get(k) || 0) + t.amount);
    });
    return Array.from(map.entries())
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .slice(0, 6)
      .reverse();
  }, [categoryPopupTx, categoryName]);

  return (
    <Dialog open={!!categoryName} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[520px] p-6 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: color }} />
            {categoryName} — Insights
          </DialogTitle>
        </DialogHeader>
        {categoryName && (
          <div className="py-2 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl border border-border bg-card">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Total
                </p>
                <p className="text-base font-extrabold text-foreground">{formatAmount(total)}</p>
              </div>
              <div className="p-3 rounded-xl border border-border bg-card">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {isIncome ? "Received" : "Borrowed"}
                </p>
                <p className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                  {formatAmount(received)}
                </p>
              </div>
              <div className="p-3 rounded-xl border border-border bg-card">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {isIncome ? "Given" : "Lent"}
                </p>
                <p className="text-base font-extrabold text-blue-600 dark:text-blue-400">
                  {formatAmount(given)}
                </p>
              </div>
              <div className="p-3 rounded-xl border border-border bg-card">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Avg / Entry
                </p>
                <p className="text-base font-extrabold text-foreground">{formatAmount(avg)}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl border border-border bg-card flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Entries
                  </p>
                  <p className="text-sm font-bold text-foreground">
                    {categoryPopupTx.length} recorded
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
                  <Zap className="w-4 h-4" />
                </div>
              </div>
              <div className="p-3 rounded-xl border border-border bg-card flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Highest Entry
                  </p>
                  <p className="text-sm font-bold text-foreground truncate">
                    {highest ? formatAmount(highest.amount) : "—"}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
                  <Award className="w-4 h-4" />
                </div>
              </div>
            </div>

            {monthly.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  Monthly trend (last 6 active months)
                </p>
                <div className="space-y-2">
                  {monthly.map(([key, val]) => {
                    const max = Math.max(...monthly.map((m) => m[1]), 1);
                    const pct = (val / max) * 100;
                    const label = new Date(key + "-01T00:00:00").toLocaleDateString("en-US", {
                      month: "short",
                      year: "2-digit",
                    });
                    return (
                      <div key={key} className="flex items-center gap-2">
                        <span className="text-[11px] text-muted-foreground w-12 shrink-0">
                          {label}
                        </span>
                        <div className="flex-1 bg-muted h-2 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(pct, 100)}%`, backgroundColor: color }}
                          />
                        </div>
                        <span className="text-[11px] font-semibold text-foreground w-20 text-right">
                          {formatAmount(val)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                All entries in this category
              </p>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {categoryPopupTx.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between p-2.5 rounded-lg border border-border bg-card"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{t.title}</p>
                      <p className="text-[11px] text-muted-foreground">{t.date}</p>
                    </div>
                    <span
                      className={`text-sm font-bold shrink-0 ${
                        t.flowType === "received"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-blue-600 dark:text-blue-400"
                      }`}
                    >
                      {formatAmount(t.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
