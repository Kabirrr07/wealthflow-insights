import { useState, useEffect } from "react";
import { useApp, type Transaction } from "@/lib/store";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle, Trash2, History, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { useConfirm } from "@/components/useConfirm";

interface SettlementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: Transaction | null;
}

export function SettlementDialog({ open, onOpenChange, transaction }: SettlementDialogProps) {
  const {
    formatAmount,
    currency,
    addSettlement,
    addTransaction,
    deleteSettlement,
    clearSettlementsForTransaction,
    getSettlements,
    getSettledAmount,
    settleDebt,
  } = useApp();
  const { confirm, dialog: confirmDialog } = useConfirm();

  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0] ?? "");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (open) {
      setAmount("");
      setDate(new Date().toISOString().split("T")[0] ?? "");
      setNote("");
    }
  }, [open, transaction]);

  if (!transaction) return null;

  const isLent = transaction.flowType === "given";
  const settledAmount = getSettledAmount(transaction.id);
  const remaining = Math.max(0, transaction.amount - settledAmount);
  const settlementLog = getSettlements(transaction.id);
  const isFullySettled = transaction.isSettled ?? false;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      toast.error("Enter a valid amount greater than 0");
      return;
    }
    if (numAmount > remaining + 0.01) {
      toast.error(
        `Amount exceeds remaining balance (${formatAmount(remaining)}). Adjust the amount or settle fully.`,
      );
      return;
    }
    const todayIso = date || new Date().toISOString().split("T")[0]!;
    addSettlement({
      transactionId: transaction.id,
      amount: numAmount,
      date: todayIso,
      note: note.trim() || undefined,
    });

    // Log settle as transaction in ledger:
    // If you borrowed (isLent is false), paying them is GIVEN.
    // If you lent (isLent is true), receiving repayment is RECEIVED.
    const contactName = transaction.counterparty || transaction.title;
    addTransaction({
      title: isLent
        ? `Repayment received from ${contactName}`
        : `Payment / Settle to ${contactName}`,
      amount: numAmount,
      date: todayIso,
      // Log as an INCOME-mode entry so repayments don't create phantom
      // Borrowed/Lent records. A lent repayment is income received; a
      // borrowed-debt payment is income given out. Outstanding balances
      // are tracked separately via the settlements log.
      mode: "income",
      flowType: isLent ? "received" : "given",
      counterparty: transaction.counterparty,
      category: transaction.category || (isLent ? "Loan Recovery" : "Debt Repayment"),
      notes: note.trim()
        ? `${note.trim()} (Settlement for ${transaction.title})`
        : `Settlement for ${transaction.title}`,
      isSettled: true,
    });

    setAmount("");
    setNote("");
    toast.success(
      isLent
        ? `${formatAmount(numAmount)} received back (logged in transactions)`
        : `${formatAmount(numAmount)} paid (logged as Given in transactions)`,
    );
  };

  const handleDeleteSettlement = async (id: string, amt: number) => {
    const ok = await confirm({
      title: "Remove this payment entry?",
      description: `This logged payment of ${formatAmount(amt)} will be removed from the payment history. This cannot be undone.`,
      confirmLabel: "Remove",
    });
    if (ok) {
      deleteSettlement(id);
      toast.success(`Removed ${formatAmount(amt)} from log`);
    }
  };

  const handleToggleSettled = async () => {
    if (isFullySettled) {
      // Reopen: clear all payment logs for this transaction and unsettle.
      const ok = await confirm({
        title: "Reopen this record?",
        description:
          "All logged payments for this record will be removed and the full amount will become due again. This cannot be undone.",
        confirmLabel: "Reopen",
      });
      if (!ok) return;
      clearSettlementsForTransaction(transaction.id);
      settleDebt(transaction.id, false);
      toast.success("Reopened record — payment history cleared");
    } else {
      // Mark fully paid: log a payment entry for the remaining amount so the
      // payment history reflects the full settlement, then mark settled.
      const remainingToLog = Math.max(0, transaction.amount - settledAmount);
      const todayIso = new Date().toISOString().split("T")[0]!;
      if (remainingToLog > 0) {
        addSettlement({
          transactionId: transaction.id,
          amount: remainingToLog,
          date: todayIso,
          note: "Marked as fully paid",
        });
        const contactName = transaction.counterparty || transaction.title;
        addTransaction({
          title: isLent
            ? `Full settlement received from ${contactName}`
            : `Full settlement paid to ${contactName}`,
          amount: remainingToLog,
          date: todayIso,
          mode: "income",
          flowType: isLent ? "received" : "given",
          counterparty: transaction.counterparty,
          category: transaction.category || (isLent ? "Loan Recovery" : "Debt Repayment"),
          notes: `Full settlement for ${transaction.title}`,
          isSettled: true,
        });
      }
      settleDebt(transaction.id, true);
      toast.success(
        isLent
          ? `${formatAmount(transaction.amount)} fully received (logged in transactions)`
          : `${formatAmount(transaction.amount)} fully paid (logged as Given in transactions)`,
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-w-[calc(100vw-1.5rem)] p-4 sm:p-6 max-h-[90vh] overflow-y-auto rounded-2xl">
        <DialogHeader>
          <div className="flex items-center gap-2.5 mb-1">
            <span
              className={`p-2 rounded-xl shadow-xs ${
                isLent ? "bg-blue-600 text-white" : "bg-rose-600 text-white"
              }`}
            >
              {isLent ? (
                <ArrowUpRight className="w-5 h-5" />
              ) : (
                <ArrowDownLeft className="w-5 h-5" />
              )}
            </span>
            <div className="min-w-0">
              <DialogTitle className="text-lg font-bold text-foreground truncate">
                {isLent ? "Money Lent — Payment Log" : "Debt Payment Log"}
              </DialogTitle>
              <p className="text-xs text-muted-foreground mt-0.5 truncate">
                {transaction.title}
                {transaction.counterparty ? ` • ${transaction.counterparty}` : ""}
              </p>
            </div>
          </div>
        </DialogHeader>

        {/* Summary bar */}
        <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-muted/30 border border-border">
          <div className="text-center">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
              Total
            </p>
            <p className="text-sm font-bold text-foreground">{formatAmount(transaction.amount)}</p>
          </div>
          <div className="text-center border-x border-border">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
              {isLent ? "Received" : "Paid"}
            </p>
            <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
              {formatAmount(settledAmount)}
            </p>
          </div>
          <div className="text-center">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
              Remaining
            </p>
            <p
              className={`text-sm font-bold ${
                remaining <= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {formatAmount(remaining)}
            </p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-muted h-2 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isLent ? "bg-blue-500" : "bg-emerald-500"
            }`}
            style={{
              width: `${Math.min((settledAmount / Math.max(transaction.amount, 1)) * 100, 100)}%`,
            }}
          />
        </div>

        {/* Add payment form */}
        <form onSubmit={handleAdd} className="space-y-3 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                {isLent ? "Amount Received" : "Amount Paid"} ({currency.symbol}) *
              </Label>
              <Input
                type="number"
                step="any"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="h-10 text-sm font-bold"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">Date *</Label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-10 text-sm"
                required
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">Note (optional)</Label>
            <Textarea
              rows={2}
              placeholder={
                isLent ? "e.g. Partial repayment from John..." : "e.g. First installment paid..."
              }
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="resize-none text-xs"
            />
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="submit"
              className={`flex-1 h-10 text-xs font-semibold ${
                isLent
                  ? "bg-blue-600 hover:bg-blue-700 text-white"
                  : "bg-emerald-600 hover:bg-emerald-700 text-white"
              }`}
            >
              {isLent ? "Add Received Payment" : "Record Payment"}
            </Button>
            <Button
              type="button"
              variant={isFullySettled ? "outline" : "default"}
              onClick={handleToggleSettled}
              className="h-10 text-xs font-semibold whitespace-nowrap"
            >
              <CheckCircle className="w-4 h-4 mr-1.5" />
              {isFullySettled ? "Reopen" : "Mark Fully Paid"}
            </Button>
          </div>
        </form>

        {/* Payment log */}
        <div className="pt-3 border-t border-border">
          <div className="flex items-center gap-2 mb-3">
            <History className="w-4 h-4 text-muted-foreground" />
            <h4 className="text-sm font-bold text-foreground">Payment History</h4>
            <span className="text-xs text-muted-foreground">({settlementLog.length})</span>
          </div>
          {settlementLog.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4 text-center">
              No payments recorded yet. Add the first payment above.
            </p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {settlementLog.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-border bg-card text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        +{formatAmount(s.amount)}
                      </span>
                      <span className="text-muted-foreground">{s.date}</span>
                    </div>
                    {s.note && (
                      <p className="text-muted-foreground mt-0.5 truncate italic">
                        &ldquo;{s.note}&rdquo;
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => handleDeleteSettlement(s.id, s.amount)}
                    className="p-1.5 text-muted-foreground hover:text-rose-600 rounded-lg hover:bg-muted transition-colors shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <DialogFooter className="pt-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-10 text-xs font-semibold w-full"
          >
            Close
          </Button>
        </DialogFooter>
        {confirmDialog}
      </DialogContent>
    </Dialog>
  );
}
