import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Transaction } from "@/lib/store";
import { SettlementDialog } from "@/components/SettlementDialog";
import { HandCoins } from "lucide-react";

interface RecentByCategoryProps {
  transactions: Transaction[];
  mode: "income" | "debt";
  formatAmount: (n: number) => string;
  categoryColorMap: Map<string, string>;
  onEdit: (tx: Transaction) => void;
  onSettleDebt: (id: string, isSettled: boolean) => void;
  getSettledAmount?: (id: string) => number;
}

export function RecentByCategory({
  transactions,
  mode,
  formatAmount,
  categoryColorMap,
  onEdit,
  onSettleDebt,
  getSettledAmount,
}: RecentByCategoryProps) {
  const isIncome = mode === "income";
  const [settleTarget, setSettleTarget] = useState<Transaction | null>(null);

  // Group entries by category, sorted by category total descending.
  const groups = new Map<string, Transaction[]>();
  transactions.forEach((t) => {
    const arr = groups.get(t.category) ?? [];
    arr.push(t);
    groups.set(t.category, arr);
  });
  const grouped = Array.from(groups.entries()).sort((a, b) => {
    const sumA = a[1].reduce((s, t) => s + t.amount, 0);
    const sumB = b[1].reduce((s, t) => s + t.amount, 0);
    return sumB - sumA;
  });

  // Deterministic color for names without a preset category color
  // (debt mode groups by contact, which has no preset color).
  const colorForName = (name: string): string => {
    const preset = categoryColorMap.get(name);
    if (preset) return preset;
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    const hue = Math.abs(hash) % 360;
    return `hsl(${hue}, 65%, 55%)`;
  };

  return (
    <>
      <div className="p-4 sm:p-6 space-y-6">
        {grouped.map(([catName, items]) => {
          const catColor = colorForName(catName);
          const catTotal = items.reduce((s, t) => s + t.amount, 0);

          return (
            <div key={catName} className="space-y-3">
              {/* Category Header — clean dot, bold name, count badge, total on right */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: catColor }}
                  />
                  <h4 className="text-sm sm:text-base font-bold text-foreground tracking-tight">
                    {catName}
                  </h4>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-muted/80 text-muted-foreground">
                    {items.length}
                  </span>
                </div>
                <span className="text-xs sm:text-sm font-semibold text-muted-foreground tabular-nums">
                  {formatAmount(catTotal)}
                </span>
              </div>

              {/* Transactions list under category — with left accent line matching reference */}
              <div className="space-y-2 pl-3 border-l-2 border-border/70 ml-1">
                {items.map((tx) => {
                  const sa = getSettledAmount ? getSettledAmount(tx.id) : 0;
                  return (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between gap-3 py-1.5 px-2 rounded-lg hover:bg-muted/30 transition-colors group"
                    >
                      {/* Left: Title + subtitle info */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm sm:text-base font-semibold text-foreground truncate max-w-[200px] sm:max-w-md">
                            {tx.title}
                          </span>
                          {tx.isSettled && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                              Settled
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5 flex-wrap">
                          <span>{tx.date}</span>
                          {tx.counterparty && (
                            <>
                              <span>•</span>
                              <span className="font-medium text-foreground/80 truncate max-w-[140px]">
                                {tx.counterparty}
                              </span>
                            </>
                          )}
                          {tx.paymentMethod && (
                            <>
                              <span>•</span>
                              <span className="truncate max-w-[120px]">{tx.paymentMethod}</span>
                            </>
                          )}
                        </div>

                        {tx.notes && (
                          <p className="text-xs text-muted-foreground italic mt-0.5 truncate max-w-full">
                            &ldquo;{tx.notes}&rdquo;
                          </p>
                        )}

                        {tx.tags && tx.tags.length > 0 && (
                          <div className="flex items-center gap-1 mt-1 flex-wrap">
                            {tx.tags.map((tag) => (
                              <span
                                key={tag}
                                className="text-[10px] px-1.5 py-0.2 rounded bg-muted text-muted-foreground font-medium"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Right: Green / red bold amount + Edit button */}
                      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <span
                          className={`text-sm sm:text-base font-extrabold tabular-nums whitespace-nowrap ${
                            tx.flowType === "received"
                              ? isIncome
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                              : "text-blue-600 dark:text-blue-400"
                          }`}
                        >
                          {tx.flowType === "received" ? "+" : "-"}
                          {formatAmount(tx.amount)}
                        </span>

                        {mode === "debt" && (
                          <>
                            <button
                              onClick={() => setSettleTarget(tx)}
                              className="text-[10px] font-semibold px-2 py-1 rounded border border-amber-300 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:border-amber-800 dark:text-amber-300 flex items-center gap-1 cursor-pointer"
                              title="Partial settlement log"
                            >
                              <HandCoins className="w-3 h-3" />
                              <span className="hidden sm:inline">
                                {sa <= 0 ? "Settle" : tx.isSettled ? "Done" : formatAmount(sa)}
                              </span>
                            </button>
                            <button
                              onClick={() => onSettleDebt(tx.id, !tx.isSettled)}
                              className="text-[10px] font-semibold px-2 py-1 rounded border border-border text-muted-foreground hover:bg-muted transition-colors cursor-pointer"
                            >
                              {tx.isSettled ? "Reopen" : "Full"}
                            </button>
                          </>
                        )}

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onEdit(tx)}
                          className="text-xs text-muted-foreground hover:text-foreground h-7 px-2 font-medium cursor-pointer"
                        >
                          Edit
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <SettlementDialog
        open={!!settleTarget}
        onOpenChange={(o) => !o && setSettleTarget(null)}
        transaction={settleTarget}
      />
    </>
  );
}
