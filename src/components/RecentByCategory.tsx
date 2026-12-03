import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Transaction } from "@/lib/store";
import { ContactLink } from "@/components/ContactModalProvider";
import { CategoryLink } from "@/components/CategoryModalProvider";
import { SettlementDialog } from "@/components/SettlementDialog";
import {
  HandCoins,
  CheckCircle2,
  Pencil,
  Calendar,
  User,
  CreditCard,
  Tag,
  ArrowUpRight,
  ArrowDownLeft,
} from "lucide-react";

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

  // Deterministic color for names without a preset category color
  const colorForName = (name: string): string => {
    const preset = categoryColorMap.get(name);
    if (preset) return preset;
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    const hue = Math.abs(hash) % 360;
    return `hsl(${hue}, 65%, 55%)`;
  };

  const sorted = [...transactions].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );

  return (
    <>
      <div className="p-3 sm:p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {sorted.map((tx) => {
            const accent = colorForName(tx.category);
            const sa = getSettledAmount ? getSettledAmount(tx.id) : 0;
            const isReceived = tx.flowType === "received";
            const positive = isIncome ? isReceived : !isReceived;

            return (
              <div
                key={tx.id}
                className="group relative rounded-2xl border border-border bg-card p-3.5 shadow-xs hover:shadow-md hover:border-primary/40 transition-all duration-200 overflow-hidden"
              >
                {/* Left accent bar */}
                <span
                  className="absolute left-0 top-3 bottom-3 w-1 rounded-r-full"
                  style={{ backgroundColor: accent }}
                />

                <div className="flex items-start justify-between gap-2 pl-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`shrink-0 w-9 h-9 rounded-xl flex items-center justify-center ${
                        positive
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {positive ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-foreground truncate max-w-[160px] sm:max-w-[220px]">
                        {tx.title}
                      </p>
                      <p className="text-[11px] font-medium text-muted-foreground truncate max-w-[160px] sm:max-w-[220px]">
                        <CategoryLink name={tx.category} />
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={`text-base font-extrabold tabular-nums whitespace-nowrap ${
                        positive
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {positive ? "+" : "-"}
                      {formatAmount(tx.amount)}
                    </p>
                    {mode === "debt" && sa > 0 && (
                      <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        settled {formatAmount(sa)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Meta row */}
                <div className="flex items-center gap-2.5 flex-wrap mt-2.5 pl-2 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {tx.date}
                  </span>
                  {tx.counterparty && (
                    <span className="inline-flex items-center gap-1 min-w-0">
                      <User className="w-3 h-3 shrink-0" />
                      <ContactLink name={tx.counterparty} className="truncate max-w-[100px]" />
                    </span>
                  )}
                  {tx.paymentMethod && (
                    <span className="inline-flex items-center gap-1">
                      <CreditCard className="w-3 h-3" />
                      {tx.paymentMethod}
                    </span>
                  )}
                  {tx.isSettled && (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-3 h-3" />
                      Settled
                    </span>
                  )}
                </div>

                {tx.notes && (
                  <p className="text-[11px] text-muted-foreground italic mt-1.5 pl-2 truncate">
                    &ldquo;{tx.notes}&rdquo;
                  </p>
                )}

                {tx.tags && tx.tags.length > 0 && (
                  <div className="flex items-center gap-1 mt-1.5 pl-2 flex-wrap">
                    {tx.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center text-[9px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-medium"
                      >
                        <Tag className="w-2.5 h-2.5 mr-0.5" />
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center gap-1.5 mt-2.5 pl-2">
                  {mode === "debt" && (
                    <>
                      <button
                        onClick={() => setSettleTarget(tx)}
                        className="text-[10px] font-semibold px-2 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:border-amber-800 dark:text-amber-300 flex items-center gap-1 cursor-pointer hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors"
                        title="Partial settlement log"
                      >
                        <HandCoins className="w-3 h-3" />
                        {sa <= 0 ? "Settle" : "Log"}
                      </button>
                      <button
                        onClick={() => onSettleDebt(tx.id, !tx.isSettled)}
                        className="text-[10px] font-semibold px-2 py-1 rounded-lg border border-border text-muted-foreground hover:bg-muted transition-colors cursor-pointer"
                      >
                        {tx.isSettled ? "Reopen" : "Full"}
                      </button>
                    </>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onEdit(tx)}
                    className="text-[10px] text-muted-foreground hover:text-foreground h-7 px-2 font-medium cursor-pointer ml-auto"
                  >
                    <Pencil className="w-3 h-3 mr-1" />
                    Edit
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <SettlementDialog
        open={!!settleTarget}
        onOpenChange={(o) => !o && setSettleTarget(null)}
        transaction={settleTarget}
      />
    </>
  );
}
