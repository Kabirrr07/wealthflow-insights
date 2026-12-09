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
import { ArrowDownLeft, ArrowUpRight, HandCoins, Check } from "lucide-react";
import { toast } from "sonner";

export type ContactActionType = "settle" | "borrow" | "lend";

interface ContactActionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contactName: string;
  defaultAction?: ContactActionType;
}

export function ContactActionDialog({
  open,
  onOpenChange,
  contactName,
  defaultAction = "settle",
}: ContactActionDialogProps) {
  const { transactions, currency, formatAmount, addTransaction, addSettlement, getSettledAmount } =
    useApp();

  const [action, setAction] = useState<ContactActionType>(defaultAction);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0] ?? "");
  const [note, setNote] = useState("");

  // Find all debt transactions for this contact
  const contactDebtTx = transactions.filter(
    (t) =>
      t.mode === "debt" &&
      (t.counterparty?.trim().toLowerCase() === contactName.trim().toLowerCase() ||
        t.title.trim().toLowerCase() === contactName.trim().toLowerCase()),
  );

  // Outstanding borrowed (you owe them)
  const outstandingBorrowed = contactDebtTx
    .filter((t) => t.flowType === "received" && !t.isSettled)
    .reduce((s, t) => s + Math.max(0, t.amount - getSettledAmount(t.id)), 0);

  // Outstanding lent (they owe you)
  const outstandingLent = contactDebtTx
    .filter((t) => t.flowType === "given" && !t.isSettled)
    .reduce((s, t) => s + Math.max(0, t.amount - getSettledAmount(t.id)), 0);

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      setAction(defaultAction);
      setDate(new Date().toISOString().split("T")[0] ?? "");
      setNote("");
      if (defaultAction === "settle") {
        if (outstandingBorrowed > 0) {
          setAmount(String(outstandingBorrowed));
        } else if (outstandingLent > 0) {
          setAmount(String(outstandingLent));
        } else {
          setAmount("");
        }
      } else {
        setAmount("");
      }
    }
  }, [open, defaultAction, outstandingBorrowed, outstandingLent]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      toast.error("Please enter a valid amount greater than 0");
      return;
    }

    const todayIso = date || new Date().toISOString().split("T")[0]!;

    if (action === "settle") {
      // If you owe them (borrowed), paying them is GIVEN
      // If they owe you (lent), receiving payment is RECEIVED
      const isRepayingBorrowed = outstandingBorrowed > 0 || outstandingLent === 0;

      // Find open debt transactions for this contact to apply settlement to
      const targetFlow = isRepayingBorrowed ? "received" : "given";
      const openTx = contactDebtTx
        .filter((t) => t.flowType === targetFlow && !t.isSettled)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      // Allocate settlement amount across open transactions
      let remainingToAllocate = numAmount;
      for (const tx of openTx) {
        if (remainingToAllocate <= 0) break;
        const txRemaining = Math.max(0, tx.amount - getSettledAmount(tx.id));
        if (txRemaining > 0) {
          const alloc = Math.min(remainingToAllocate, txRemaining);
          addSettlement({
            transactionId: tx.id,
            amount: alloc,
            date: todayIso,
            note: note.trim() || undefined,
          });
          remainingToAllocate -= alloc;
        }
      }

      // Log the settlement transaction in the ledger as an INCOME-mode entry
      // (received in / given out) so it doesn't create a phantom Borrowed or
      // Lent record. Outstanding balances are tracked via the settlements log.
      addTransaction({
        title: isRepayingBorrowed
          ? `Payment / Settle to ${contactName}`
          : `Repayment received from ${contactName}`,
        amount: numAmount,
        date: todayIso,
        mode: "income",
        flowType: isRepayingBorrowed ? "given" : "received",
        counterparty: contactName,
        category: isRepayingBorrowed ? "Debt Repayment" : "Loan Recovery",
        notes: note.trim() ? `${note.trim()} (Settlement)` : `Settled with ${contactName}`,
        isSettled: true,
      });

      toast.success(
        isRepayingBorrowed
          ? `Logged ${formatAmount(numAmount)} paid to ${contactName} (Given)`
          : `Logged ${formatAmount(numAmount)} received from ${contactName}`,
      );
    } else if (action === "borrow") {
      // Borrowing from contact = flowType: "received"
      addTransaction({
        title: note.trim() || `Borrowed from ${contactName}`,
        amount: numAmount,
        date: todayIso,
        mode: "debt",
        flowType: "received",
        counterparty: contactName,
        category: "Borrowed",
        notes: note.trim() || undefined,
        isSettled: false,
      });
      toast.success(`Logged ${formatAmount(numAmount)} borrowed from ${contactName}`);
    } else if (action === "lend") {
      // Lending to contact = flowType: "given"
      addTransaction({
        title: note.trim() || `Lent to ${contactName}`,
        amount: numAmount,
        date: todayIso,
        mode: "debt",
        flowType: "given",
        counterparty: contactName,
        category: "Lent",
        notes: note.trim() || undefined,
        isSettled: false,
      });
      toast.success(`Logged ${formatAmount(numAmount)} lent to ${contactName} (Given)`);
    }

    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] max-w-[calc(100vw-1.5rem)] p-4 sm:p-6 rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-foreground">{contactName}</DialogTitle>
          <p className="text-xs text-muted-foreground mt-0.5">
            Log a settlement payment (Given), borrow, or lend directly for this contact.
          </p>
        </DialogHeader>

        {/* Action switcher */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-muted/60 border border-border mt-1">
          <button
            type="button"
            onClick={() => setAction("settle")}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold transition-all ${
              action === "settle"
                ? "bg-card text-foreground shadow-xs border border-border"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <HandCoins className="w-3.5 h-3.5 text-amber-500" />
            <span>Settle / Pay</span>
          </button>
          <button
            type="button"
            onClick={() => setAction("borrow")}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold transition-all ${
              action === "borrow"
                ? "bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300 shadow-xs border border-rose-200 dark:border-rose-900"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ArrowDownLeft className="w-3.5 h-3.5 text-rose-500" />
            <span>Borrow</span>
          </button>
          <button
            type="button"
            onClick={() => setAction("lend")}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold transition-all ${
              action === "lend"
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 shadow-xs border border-emerald-200 dark:border-emerald-900"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500" />
            <span>Lend</span>
          </button>
        </div>

        {/* Balance status banner */}
        {action === "settle" && (
          <div className="p-3 rounded-xl border border-border bg-muted/30 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">You owe (Borrowed):</span>
              <span className="font-bold text-rose-600 dark:text-rose-400">
                {formatAmount(outstandingBorrowed)}
              </span>
            </div>
            <div className="flex items-center justify-between mt-1">
              <span className="text-muted-foreground">They owe you (Lent):</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                {formatAmount(outstandingLent)}
              </span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 pt-1">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              {action === "settle"
                ? outstandingBorrowed > 0
                  ? "Amount Paid / Given to Contact *"
                  : "Amount Received from Contact *"
                : action === "borrow"
                  ? "Amount Borrowed (Received) *"
                  : "Amount Lent (Given) *"}{" "}
              ({currency.symbol})
            </Label>
            <Input
              type="number"
              step="any"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="h-10 text-base font-bold"
              required
              autoFocus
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

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">Note (optional)</Label>
            <Textarea
              rows={2}
              placeholder={
                action === "settle"
                  ? "e.g. Settle balance / Paid via UPI..."
                  : action === "borrow"
                    ? "e.g. Emergency loan..."
                    : "e.g. Friendly loan..."
              }
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="resize-none text-xs"
            />
          </div>

          <DialogFooter className="pt-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="h-10 text-xs font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className={`h-10 text-xs font-semibold text-white ${
                action === "borrow"
                  ? "bg-rose-600 hover:bg-rose-700"
                  : action === "lend"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-blue-600 hover:bg-blue-700"
              }`}
            >
              <Check className="w-4 h-4 mr-1.5" />
              {action === "settle"
                ? "Log Settle as Transaction (Given)"
                : action === "borrow"
                  ? "Log Borrowed Transaction"
                  : "Log Lent Transaction (Given)"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
