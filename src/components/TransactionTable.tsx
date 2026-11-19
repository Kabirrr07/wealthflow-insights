import { useMemo } from "react";
import { type Transaction } from "@/lib/store";
import {
  Trash2,
  Edit2,
  Calendar,
  CreditCard,
  User,
  Clock,
  Layers,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";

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

  if (transactions.length === 0) {
    return (
      <div className="p-16 text-center text-muted-foreground">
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
      <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-3.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider bg-muted/30 border-b border-border items-center">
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
        <div className="col-span-2 text-right">Amount</div>
        <div className="col-span-1 text-center">Actions</div>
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
              {/* Checkbox (Desktop) */}
              <div className="hidden md:flex col-span-1 items-center">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => onToggleSelectOne(tx.id)}
                  className="w-4 h-4 rounded border-gray-300 text-primary cursor-pointer"
                />
              </div>

              {/* Title & Counterparty & Tags */}
              <div className="col-span-4 flex items-start gap-3 min-w-0">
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
                        "{tx.notes}"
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

              {/* Category & Channel */}
              <div className="col-span-2 flex flex-col gap-0.5">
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

              {/* Date */}
              <div className="col-span-2 text-xs text-muted-foreground flex flex-col">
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

              {/* Amount */}
              <div className="col-span-2 md:text-right">
                <p
                  className={`text-base font-bold ${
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

              {/* Actions */}
              <div className="col-span-1 flex items-center md:justify-center gap-1.5 pt-2 md:pt-0 border-t md:border-t-0 border-border">
                {mode === "debt" && (
                  <button
                    onClick={() => onSettleDebt(tx.id, !tx.isSettled)}
                    className={`text-[10px] font-semibold px-2 py-1 rounded border transition-colors cursor-pointer ${
                      tx.isSettled
                        ? "border-border text-muted-foreground hover:bg-muted"
                        : "border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                    }`}
                    title={tx.isSettled ? "Mark as unsettled" : "Mark as settled"}
                  >
                    {tx.isSettled ? "Reopen" : "Settle"}
                  </button>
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
            </div>
          );
        })}
      </div>
    </div>
  );
}
