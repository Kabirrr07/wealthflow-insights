import { useState } from "react";
import {
  Trash2,
  Edit2,
  Calendar,
  CreditCard,
  User,
  Clock,
  Layers,
  Plus,
  HandCoins,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useApp, type Transaction } from "@/lib/store";
import { SettlementDialog } from "@/components/SettlementDialog";

interface TransactionTableProps {
  transactions: Transaction[];
  mode: "income" | "debt";
  formatAmount: (val: number) => string;
  categoryColorMap: Map<string, string>;
  selectedIds: Set<string>;
  onToggleSelectAll: () => void;
  onToggleSelectOne: (id: string) => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => void;
  onSettleDebt: (id: string, isSettled: boolean) => void;
  onOpenAddModal: () => void;
}

export function TransactionTable({
  transactions,
  mode,
  formatAmount,
  categoryColorMap,
  selectedIds,
  onToggleSelectAll,
  onToggleSelectOne,
  onEdit,
  onDelete,
  onSettleDebt,
  onOpenAddModal,
}: TransactionTableProps) {
  const isIncome = mode === "income";
  const { getSettledAmount } = useApp();
  const [settleTarget, setSettleTarget] = useState<Transaction | null>(null);

  if (transactions.length === 0) {
    return (
      <div className="p-12 sm:p-16 text-center text-muted-foreground">
        <div className="inline-flex p-3 rounded-full bg-muted text-muted-foreground mb-3">
          <Layers className="w-6 h-6" />
        </div>
        <p className="text-base font-semibold text-foreground">
          No {isIncome ? "incomes" : "debts"} found for the selected period.
        </p>
        <p className="text-xs text-muted-foreground mt-1 mb-5">
          Try switching your date range, reset filters, or add a new transaction.
        </p>
        <Button
          size="sm"
          onClick={onOpenAddModal}
          className={isIncome ? "bg-blue-600 text-white text-xs" : "bg-rose-600 text-white text-xs"}
        >
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          Add {isIncome ? "Income" : "Debt"}
        </Button>
      </div>
    );
  }

  return (
    <div>
      {/* Table Header (Desktop) */}
      <div className="hidden md:grid grid-cols-12 gap-3 px-6 py-3.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider bg-muted/30 border-b border-border items-center">
        <div className="col-span-1 flex items-center">
          <input
            type="checkbox"
            checked={transactions.length > 0 && selectedIds.size === transactions.length}
            onChange={onToggleSelectAll}
            className="w-4 h-4 rounded border-gray-300 text-primary cursor-pointer"
          />
        </div>
        <div className="col-span-4">Title & Details</div>
        <div className="col-span-2">Category & Channel</div>
        <div className="col-span-2">Date</div>
        <div className="col-span-1 text-right">Amount</div>
        <div className="col-span-2 text-right pr-1">Actions</div>
      </div>

      {/* Table Rows */}
      <div className="divide-y divide-border">
        {transactions.map((tx) => {
          const catColor = categoryColorMap.get(tx.category) || "#3b82f6";
          const isSelected = selectedIds.has(tx.id);

          return (
            <div
              key={tx.id}
              className={`px-4 sm:px-6 py-4 flex flex-col md:grid md:grid-cols-12 gap-3 md:gap-4 md:items-center hover:bg-muted/40 transition-colors ${
                isSelected ? "bg-muted/60" : ""
              }`}
            >
              {/* Mobile layout: top row with checkbox + avatar + title + amount */}
              <div className="flex md:hidden items-start gap-3">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => onToggleSelectOne(tx.id)}
                  className="w-4 h-4 mt-1 rounded border-gray-300 text-primary cursor-pointer shrink-0"
                />
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-bold text-white shadow-xs text-sm"
                  style={{ backgroundColor: catColor }}
                >
                  {tx.title.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-semibold text-foreground truncate">{tx.title}</h4>
                    {tx.isSettled && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                        Settled
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5 flex-wrap">
                    <span className="font-medium text-foreground/80 flex items-center gap-1">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: catColor }}
                      />
                      {tx.category}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {tx.date}
                    </span>
                  </div>
                  {(tx.counterparty || tx.paymentMethod || tx.dueDate) && (
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-1 flex-wrap">
                      {tx.counterparty && (
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          <span className="truncate max-w-[120px]">{tx.counterparty}</span>
                        </span>
                      )}
                      {tx.paymentMethod && (
                        <span className="flex items-center gap-1">
                          <CreditCard className="w-3 h-3" />
                          {tx.paymentMethod}
                        </span>
                      )}
                      {tx.dueDate && (
                        <span className="text-rose-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Due {tx.dueDate}
                        </span>
                      )}
                    </div>
                  )}
                  {tx.notes && (
                    <p className="text-[11px] text-muted-foreground italic mt-1 truncate max-w-full">
                      &ldquo;{tx.notes}&rdquo;
                    </p>
                  )}
                  {tx.tags && tx.tags.length > 0 && (
                    <div className="flex items-center gap-1 mt-1.5 flex-wrap">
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
                {/* Amount on mobile */}
                <div className="flex flex-col items-end shrink-0 pl-1">
                  <p
                    className={`text-sm sm:text-base font-bold whitespace-nowrap ${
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
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                    {tx.flowType === "received"
                      ? isIncome
                        ? "Received"
                        : "Borrowed"
                      : isIncome
                        ? "Given"
                        : "Lent"}
                  </p>
                </div>
              </div>

              {/* Mobile action row */}
              <div className="flex md:hidden items-center justify-end gap-1.5 pt-1 flex-wrap">
                {mode === "debt" && (
                  <>
                    <button
                      onClick={() => setSettleTarget(tx)}
                      className={`text-[10px] font-semibold px-2 py-1 rounded border transition-colors cursor-pointer ${
                        tx.isSettled
                          ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:border-emerald-800 dark:text-emerald-300"
                          : "border-amber-300 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:border-amber-800 dark:text-amber-300"
                      }`}
                    >
                      <span className="flex items-center gap-1">
                        <HandCoins className="w-3 h-3" />
                        {(() => {
                          const sa = getSettledAmount(tx.id);
                          if (sa <= 0) return "Settle";
                          if (tx.isSettled) return "Settled";
                          return `${formatAmount(sa)} / ${formatAmount(tx.amount)}`;
                        })()}
                      </span>
                    </button>
                    <button
                      onClick={() => onSettleDebt(tx.id, !tx.isSettled)}
                      className={`text-[10px] font-semibold px-2 py-1 rounded border transition-colors cursor-pointer ${
                        tx.isSettled
                          ? "border-border text-muted-foreground hover:bg-muted"
                          : "border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:border-emerald-800 dark:text-emerald-300"
                      }`}
                    >
                      {tx.isSettled ? "Reopen" : "Full Settle"}
                    </button>
                  </>
                )}
                <button
                  onClick={() => onEdit(tx)}
                  className="p-1.5 text-muted-foreground hover:text-blue-600 rounded-lg hover:bg-muted transition-colors cursor-pointer"
                  title="Edit transaction"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onDelete(tx.id)}
                  className="p-1.5 text-muted-foreground hover:text-rose-600 rounded-lg hover:bg-muted transition-colors cursor-pointer"
                  title="Delete transaction"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Desktop: Checkbox */}
              <div className="hidden md:flex col-span-1 items-center">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => onToggleSelectOne(tx.id)}
                  className="w-4 h-4 rounded border-gray-300 text-primary cursor-pointer"
                />
              </div>

              {/* Desktop: Title & Counterparty & Tags */}
              <div className="hidden md:flex col-span-4 items-start gap-3 min-w-0">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-bold text-white shadow-xs text-xs mt-0.5"
                  style={{ backgroundColor: catColor }}
                >
                  {tx.title.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-semibold text-foreground truncate">{tx.title}</h4>
                    {tx.isSettled && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                        Settled
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5 flex-wrap">
                    {tx.counterparty && (
                      <span className="font-medium text-foreground/80 flex items-center gap-1">
                        <User className="w-3 h-3 text-muted-foreground" />
                        {tx.counterparty}
                      </span>
                    )}
                    {tx.notes && (
                      <span className="truncate max-w-[200px] text-muted-foreground italic">
                        &ldquo;{tx.notes}&rdquo;
                      </span>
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
                </div>
              </div>

              {/* Desktop: Category & Channel */}
              <div className="hidden md:flex col-span-2 flex-col gap-0.5">
                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: catColor }}
                  />
                  {tx.category}
                </span>
                {tx.paymentMethod && (
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <CreditCard className="w-3 h-3" />
                    {tx.paymentMethod}
                  </span>
                )}
              </div>

              {/* Desktop: Date */}
              <div className="hidden md:flex col-span-2 text-xs text-muted-foreground flex-col">
                <span className="font-medium text-foreground flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-muted-foreground" />
                  {tx.date}
                </span>
                {tx.dueDate && (
                  <span className="text-[11px] text-rose-500 flex items-center gap-1 mt-0.5">
                    <Clock className="w-3 h-3" /> Due {tx.dueDate}
                  </span>
                )}
              </div>

              {/* Desktop: Amount */}
              <div className="hidden md:block col-span-1 md:text-right">
                <p
                  className={`text-sm font-bold truncate ${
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
                <p className="text-[9px] text-muted-foreground uppercase tracking-wider">
                  {tx.flowType === "received"
                    ? isIncome
                      ? "Received"
                      : "Borrowed"
                    : isIncome
                      ? "Given"
                      : "Lent"}
                </p>
              </div>

              {/* Desktop: Actions */}
              <div className="hidden md:flex col-span-2 items-center justify-end gap-1.5 shrink-0">
                {mode === "debt" && (
                  <>
                    <button
                      onClick={() => setSettleTarget(tx)}
                      className={`text-[10px] font-semibold px-2 py-1 rounded-md border transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1 ${
                        tx.isSettled
                          ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:border-emerald-800 dark:text-emerald-300"
                          : "border-amber-300 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:border-amber-800 dark:text-amber-300"
                      }`}
                      title="Open settlement log — record partial payments"
                    >
                      <HandCoins className="w-3 h-3 shrink-0" />
                      <span>
                        {(() => {
                          const sa = getSettledAmount(tx.id);
                          if (sa <= 0) return "Settle";
                          if (tx.isSettled) return "Done";
                          return formatAmount(sa);
                        })()}
                      </span>
                    </button>
                    <button
                      onClick={() => onSettleDebt(tx.id, !tx.isSettled)}
                      className={`text-[10px] font-semibold h-7 w-7 rounded-md border transition-colors cursor-pointer shrink-0 inline-flex items-center justify-center ${
                        tx.isSettled
                          ? "border-border text-muted-foreground hover:bg-muted"
                          : "border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:border-emerald-800 dark:text-emerald-300"
                      }`}
                      title={tx.isSettled ? "Mark as unsettled" : "Mark as fully settled"}
                    >
                      {tx.isSettled ? "↺" : "✓"}
                    </button>
                  </>
                )}

                <button
                  onClick={() => onEdit(tx)}
                  className="p-1.5 text-muted-foreground hover:text-blue-600 rounded-lg hover:bg-muted transition-colors cursor-pointer shrink-0"
                  title="Edit transaction"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={() => onDelete(tx.id)}
                  className="p-1.5 text-muted-foreground hover:text-rose-600 rounded-lg hover:bg-muted transition-colors cursor-pointer shrink-0"
                  title="Delete transaction"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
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
    </div>
  );
}
