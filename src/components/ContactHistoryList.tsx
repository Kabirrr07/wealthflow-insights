import { useState } from "react";
import { useApp, type Transaction } from "@/lib/store";
import { Calendar, CreditCard, Edit2, HandCoins, CheckCircle2, Inbox, Trash2 } from "lucide-react";
import { CategoryLink } from "@/components/CategoryModalProvider";
import { useConfirm } from "@/components/useConfirm";

type HistoryFilter = "all" | "received" | "given";

function txBadge(tx: Transaction): { label: string; chip: string } {
  if (tx.mode === "income") {
    return tx.flowType === "received"
      ? { label: "Income", chip: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300" }
      : {
          label: "Given",
          chip: "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300",
        };
  }
  return tx.flowType === "received"
    ? { label: "Borrowed", chip: "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300" }
    : {
        label: "Lent",
        chip: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
      };
}

interface ContactHistoryListProps {
  txs: Transaction[];
  totalCount: number;
  categoryColorMap: Map<string, string>;
  formatAmount: (val: number) => string;
  getSettledAmount: (id: string) => number;
  onEdit: (tx: Transaction) => void;
  onSettle: (tx: Transaction) => void;
  isIncome: boolean;
}

export function ContactHistoryList({
  txs,
  totalCount,
  categoryColorMap,
  formatAmount,
  getSettledAmount,
  onEdit,
  onSettle,
  isIncome,
}: ContactHistoryListProps) {
  const { deleteTransaction } = useApp();
  const { confirm, dialog: confirmDialog } = useConfirm();
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>("all");

  const displayTx = historyFilter === "all" ? txs : txs.filter((t) => t.flowType === historyFilter);

  // Totals per flow — shown inside the toggle so you can compare at a glance
  const receivedRows = txs.filter((t) => t.flowType === "received");
  const givenRows = txs.filter((t) => t.flowType === "given");
  const receivedTotal = receivedRows.reduce((s, t) => s + t.amount, 0);
  const givenTotal = givenRows.reduce((s, t) => s + t.amount, 0);

  const toggleOptions: { key: HistoryFilter; label: string; amount: number; count: number }[] = [
    { key: "all", label: "All", amount: receivedTotal + givenTotal, count: txs.length },
    { key: "received", label: "Received", amount: receivedTotal, count: receivedRows.length },
    {
      key: "given",
      label: isIncome ? "Given" : "Lent",
      amount: givenTotal,
      count: givenRows.length,
    },
  ];

  return (
    <div className="pt-2">
      <div className="flex items-center justify-between mb-2.5 gap-2">
        <h4 className="text-sm font-bold text-foreground">History</h4>
        <span className="text-[11px] text-muted-foreground">
          {displayTx.length} of {totalCount} entries
        </span>
      </div>

      {/* Received / Lent toggle with totals */}
      <div className="inline-flex p-0.5 rounded-lg bg-muted border border-border mb-2.5 w-full">
        {toggleOptions.map((opt) => {
          const active = historyFilter === opt.key;
          const amountTone = active
            ? opt.key === "received"
              ? "text-emerald-600 dark:text-emerald-400"
              : opt.key === "given"
                ? "text-blue-600 dark:text-blue-400"
                : "text-foreground"
            : "text-muted-foreground";
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setHistoryFilter(opt.key)}
              className={`flex-1 px-2 py-1.5 rounded-md transition-colors text-center ${
                active
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span className="block text-[11px] font-bold leading-tight">
                {opt.label}
                <span className="font-medium opacity-60"> ({opt.count})</span>
              </span>
              <span
                className={`block text-[10px] font-extrabold leading-tight mt-0.5 truncate ${amountTone}`}
              >
                {formatAmount(opt.amount)}
              </span>
            </button>
          );
        })}
      </div>

      {totalCount === 0 ? (
        <div className="py-8 text-center">
          <Inbox className="w-6 h-6 mx-auto text-muted-foreground mb-2" />
          <p className="text-xs text-muted-foreground">No transactions for this contact.</p>
        </div>
      ) : displayTx.length === 0 ? (
        <div className="py-8 text-center">
          <Inbox className="w-6 h-6 mx-auto text-muted-foreground mb-2" />
          <p className="text-xs text-muted-foreground">
            No {historyFilter === "received" ? "received" : "lent/given"} transactions in this
            period.
          </p>
        </div>
      ) : (
        <div className="space-y-2 max-h-[44vh] overflow-y-auto pr-1">
          {displayTx.map((tx) => {
            const catColor = categoryColorMap.get(tx.category) || "#3b82f6";
            const sa = getSettledAmount(tx.id);
            const badge = txBadge(tx);
            const isIn = tx.flowType === "received";
            return (
              <div
                key={tx.id}
                className="flex items-center gap-3 p-2.5 rounded-xl border border-border bg-card hover:shadow-xs transition-shadow"
              >
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                  style={{ backgroundColor: catColor + "22" }}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: catColor }}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-foreground truncate max-w-[140px]">
                      {tx.title}
                    </span>
                    <span
                      className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${badge.chip}`}
                    >
                      {badge.label}
                    </span>
                    {tx.isSettled && (
                      <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-2.5 h-2.5" /> Settled
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-0.5 flex-wrap">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {tx.date}
                    </span>
                    <span>•</span>
                    <span className="truncate max-w-[90px]">
                      <CategoryLink name={tx.category} />
                    </span>
                    {tx.paymentMethod && (
                      <span className="flex items-center gap-1 truncate max-w-[80px]">
                        <CreditCard className="w-3 h-3" />
                        {tx.paymentMethod}
                      </span>
                    )}
                  </div>
                  {tx.notes && (
                    <p className="text-[11px] text-muted-foreground italic mt-1 truncate">
                      &ldquo;{tx.notes}&rdquo;
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <p
                    className={`text-sm font-bold ${
                      isIn
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {isIn ? "+" : "-"}
                    {formatAmount(tx.amount)}
                  </p>
                  <div className="flex items-center gap-1">
                    {tx.mode === "debt" && (
                      <button
                        onClick={() => onSettle(tx)}
                        className="text-[10px] font-semibold px-2 py-1 rounded border border-amber-300 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:border-amber-800 dark:text-amber-300 flex items-center gap-1"
                      >
                        <HandCoins className="w-3 h-3" />
                        {sa <= 0 ? "Settle" : tx.isSettled ? "Done" : formatAmount(sa)}
                      </button>
                    )}
                    <button
                      onClick={() => onEdit(tx)}
                      className="p-1.5 text-muted-foreground hover:text-blue-600 rounded-lg hover:bg-muted transition-colors"
                      title="Edit"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={async () => {
                        const ok = await confirm({
                          title: "Delete transaction?",
                          description: `Are you sure you want to delete "${tx.title}" (${formatAmount(tx.amount)})? This cannot be undone.`,
                          confirmLabel: "Delete",
                        });
                        if (ok) {
                          deleteTransaction(tx.id);
                        }
                      }}
                      className="p-1.5 text-muted-foreground hover:text-rose-600 rounded-lg hover:bg-muted transition-colors"
                      title="Delete transaction"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {confirmDialog}
    </div>
  );
}
