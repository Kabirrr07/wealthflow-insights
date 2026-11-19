import { Button } from "@/components/ui/button";
import type { Transaction } from "@/lib/store";

interface RecentByCategoryProps {
  transactions: Transaction[];
  mode: "income" | "debt";
  formatAmount: (n: number) => string;
  categoryColorMap: Map<string, string>;
  onEdit: (tx: Transaction) => void;
  onSettleDebt: (id: string, isSettled: boolean) => void;
}

export function RecentByCategory({
  transactions,
  mode,
  formatAmount,
  categoryColorMap,
  onEdit,
  onSettleDebt,
}: RecentByCategoryProps) {
  const isIncome = mode === "income";

  // Group recent entries by category, sorted by category total descending.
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

  return (
    <div className="p-4 sm:p-5 space-y-5">
      {grouped.map(([catName, items]) => {
        const catColor = categoryColorMap.get(catName) || "#3b82f6";
        const catTotal = items.reduce((s, t) => s + t.amount, 0);
        return (
          <div key={catName}>
            {/* Category header (main) */}
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: catColor }}
                />
                <h4 className="text-sm font-bold text-foreground">{catName}</h4>
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                  {items.length}
                </span>
              </div>
              <span className="text-xs font-semibold text-muted-foreground">
                {formatAmount(catTotal)}
              </span>
            </div>

            {/* Entries under the category: tags / counterparty / notes nested */}
            <div className="space-y-1.5 pl-1 border-l-2 border-border/60 ml-1">
              {items.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 py-2 pl-3 rounded-lg hover:bg-muted/40 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-foreground truncate max-w-[150px] sm:max-w-xs">
                        {tx.title}
                      </span>
                      {tx.isSettled && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                          Settled
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-0.5 flex-wrap">
                      <span>{tx.date}</span>
                      {tx.counterparty && (
                        <>
                          <span>•</span>
                          <span className="truncate max-w-[100px] sm:max-w-[160px]">
                            {tx.counterparty}
                          </span>
                        </>
                      )}
                      {tx.paymentMethod && (
                        <>
                          <span className="hidden sm:inline">•</span>
                          <span className="hidden sm:inline">{tx.paymentMethod}</span>
                        </>
                      )}
                    </div>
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
                    {tx.notes && (
                      <p className="text-[11px] text-muted-foreground italic mt-1 truncate">
                        &ldquo;{tx.notes}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right">
                      <p
                        className={`text-sm sm:text-base font-bold ${
                          tx.flowType === "received"
                            ? isIncome
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                            : "text-blue-600 dark:text-blue-400"
                        }`}
                      >
                        {tx.flowType === "received" ? "+" : "-"}
                        {formatAmount(tx.amount)}
                      </p>
                    </div>
                    {mode === "debt" && (
                      <button
                        onClick={() => onSettleDebt(tx.id, !tx.isSettled)}
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-colors ${
                          tx.isSettled
                            ? "border-border text-muted-foreground hover:bg-muted"
                            : "border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:border-emerald-800 dark:text-emerald-300"
                        }`}
                      >
                        {tx.isSettled ? "Reopen" : "Settle"}
                      </button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEdit(tx)}
                      className="text-xs text-muted-foreground hover:text-foreground h-8 px-2"
                    >
                      Edit
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
