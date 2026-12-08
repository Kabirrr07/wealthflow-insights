import { useState, useEffect, useMemo } from "react";
import { useApp, type TransactionType, PAYMENT_METHODS } from "@/lib/store";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  CreditCard,
  User,
  Tag,
  Clock,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

export function TransactionModal() {
  const {
    isAddModalOpen,
    setIsAddModalOpen,
    editingTransaction,
    setEditingTransaction,
    mode,
    categories,
    currency,
    transactions,
    addTransaction,
    updateTransaction,
    defaultFlowType,
    setDefaultFlowType,
  } = useApp();

  const isEditing = !!editingTransaction;
  const currentMode = editingTransaction?.mode || mode;

  const todayStr = new Date().toISOString().split("T")[0] ?? "2026-01-01";
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayStr);
  const [dueDate, setDueDate] = useState("");
  const [category, setCategory] = useState("");
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]!);
  const [notes, setNotes] = useState("");
  const [counterparty, setCounterparty] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [flowType, setFlowType] = useState<TransactionType>(defaultFlowType ?? "received");
  const [isSettled, setIsSettled] = useState(false);

  // Sync state whenever editingTransaction changes or modal opens
  useEffect(() => {
    if (editingTransaction) {
      setTitle(editingTransaction.title || "");
      setAmount(String(editingTransaction.amount || ""));
      setDate(editingTransaction.date || todayStr);
      setDueDate(editingTransaction.dueDate || "");
      setCategory(editingTransaction.category || "");
      setPaymentMethod(editingTransaction.paymentMethod || PAYMENT_METHODS[0]!);
      setNotes(editingTransaction.notes || "");
      setCounterparty(editingTransaction.counterparty || "");
      setTagInput((editingTransaction.tags || []).join(", "));
      setFlowType(editingTransaction.flowType || "received");
      setIsSettled(editingTransaction.isSettled ?? false);
    } else {
      setTitle("");
      setAmount("");
      setDate(todayStr);
      setDueDate("");
      setCategory(availableCategories[0]?.name || "Other");
      setPaymentMethod(PAYMENT_METHODS[0]!);
      setNotes("");
      setCounterparty("");
      setTagInput("");
      setFlowType(defaultFlowType ?? "received");
      setIsSettled(false);
    }
  }, [editingTransaction, isAddModalOpen, defaultFlowType]);

  const availableCategories = categories.filter((c) => c.mode === currentMode || c.mode === "both");

  // Already-added contacts across every transaction — reused as a dropdown so
  // the user can pick an existing counterparty instead of retyping it.
  const existingContacts = useMemo(() => {
    const set = new Set<string>();
    transactions.forEach((t) => {
      const name = t.counterparty?.trim();
      if (name) set.add(name);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [transactions]);

  const handleClose = () => {
    setIsAddModalOpen(false);
    setEditingTransaction(null);
    setDefaultFlowType(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      toast.error("Please enter a valid amount greater than 0");
      return;
    }
    // In debt mode the "category" IS the contact — use the counterparty
    // (borrower / lender / bank) as the grouping key instead of a preset.
    const isDebtMode = currentMode === "debt";
    if (isDebtMode && !counterparty.trim()) {
      toast.error("Please enter a Borrower / Lender / Bank contact");
      return;
    }
    const catName = isDebtMode
      ? counterparty.trim() || "Other"
      : category || availableCategories[0]?.name || "Other";
    const finalDate = date || todayStr;
    const parsedTags = tagInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    // Title is optional: fall back to category name (income) or
    // counterparty / borrower name (debt) when left blank.
    const trimmedTitle = title.trim();
    let resolvedTitle = trimmedTitle;
    if (!resolvedTitle) {
      if (currentMode === "debt" && counterparty.trim()) {
        resolvedTitle = counterparty.trim();
      } else {
        resolvedTitle = catName;
      }
    }

    if (isEditing && editingTransaction) {
      updateTransaction(editingTransaction.id, {
        title: resolvedTitle,
        amount: numAmount,
        date: finalDate,
        dueDate: currentMode === "debt" && dueDate ? dueDate : undefined,
        category: catName,
        paymentMethod,
        notes: notes.trim() ? notes.trim() : undefined,
        counterparty: counterparty.trim() ? counterparty.trim() : undefined,
        tags: parsedTags.length > 0 ? parsedTags : undefined,
        flowType,
        isSettled: currentMode === "debt" ? isSettled : undefined,
      });
      toast.success(
        currentMode === "income" ? "Income updated successfully!" : "Debt updated successfully!",
      );
    } else {
      addTransaction({
        mode: currentMode,
        title: resolvedTitle,
        amount: numAmount,
        date: finalDate,
        dueDate: currentMode === "debt" && dueDate ? dueDate : undefined,
        category: catName,
        paymentMethod,
        notes: notes.trim() ? notes.trim() : undefined,
        counterparty: counterparty.trim() ? counterparty.trim() : undefined,
        tags: parsedTags.length > 0 ? parsedTags : undefined,
        flowType,
        isSettled: currentMode === "debt" ? isSettled : undefined,
      });
      toast.success(
        currentMode === "income" ? "Income added successfully!" : "Debt record added successfully!",
      );
    }
    handleClose();
  };

  // Light tint matching the current direction: green for lent, red for borrowed.
  const tintClasses =
    currentMode === "debt"
      ? flowType === "given"
        ? "bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-900/50"
        : "bg-rose-50/70 dark:bg-rose-950/25 border-rose-200 dark:border-rose-900/50"
      : "bg-blue-50/60 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900/50";

  return (
    <Dialog open={isAddModalOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent
        className={`sm:max-w-[540px] max-w-[calc(100vw-1.5rem)] p-4 sm:p-6 max-h-[88vh] sm:max-h-[92vh] overflow-y-auto rounded-2xl ${tintClasses}`}
      >
        <DialogHeader>
          <div className="flex items-center gap-2.5 mb-1">
            <span
              className={`p-2 rounded-xl shadow-xs ${
                currentMode === "income"
                  ? "bg-blue-600 text-white"
                  : flowType === "given"
                    ? "bg-emerald-600 text-white"
                    : "bg-rose-600 text-white"
              }`}
            >
              <Wallet className="w-5 h-5" />
            </span>
            <div>
              <DialogTitle className="text-xl font-bold text-foreground">
                {isEditing
                  ? `Edit ${currentMode === "income" ? "Income" : "Debt Record"}`
                  : `Add ${currentMode === "income" ? "Income" : "Debt Record"}`}
              </DialogTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                {currentMode === "income"
                  ? "Log your earnings, freelance milestones, dividends, or salary."
                  : "Track loans you borrowed (liabilities) or funds you lent to others."}
              </p>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Flow Type selector */}
          <div className="space-y-1.5">
            <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {currentMode === "income" ? "Flow Nature" : "Debt Direction"}
            </Label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setFlowType("received")}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                  flowType === "received"
                    ? currentMode === "income"
                      ? "bg-emerald-500/10 border-emerald-500 text-emerald-600 dark:text-emerald-400 shadow-xs"
                      : "bg-rose-500/10 border-rose-500 text-rose-600 dark:text-rose-400 shadow-xs"
                    : "border-border text-muted-foreground hover:bg-muted/60"
                }`}
              >
                <ArrowDownLeft className="w-4 h-4 shrink-0" />
                <span>
                  {currentMode === "income"
                    ? "Income Received (Earned)"
                    : "I Borrowed (Liabilities)"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setFlowType("given")}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                  flowType === "given"
                    ? "bg-emerald-500/10 border-emerald-500 text-emerald-600 dark:text-emerald-400 shadow-xs"
                    : "border-border text-muted-foreground hover:bg-muted/60"
                }`}
              >
                <ArrowUpRight className="w-4 h-4 shrink-0" />
                <span>
                  {currentMode === "income" ? "Income Given (Disbursed)" : "I Lent (To Collect)"}
                </span>
              </button>
            </div>
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="title" className="text-xs font-semibold text-foreground">
              Title / Description{" "}
              <span className="text-muted-foreground font-normal">(optional)</span>
            </Label>
            <Input
              id="title"
              placeholder={
                currentMode === "income"
                  ? "e.g. Senior Tech Lead Salary, Mobile App Sprint… (leave blank to use category)"
                  : "e.g. MacBook Pro M3 EMI, Loan to Rohan… (leave blank to use borrower)"
              }
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-10 text-sm"
            />
          </div>

          {/* Amount & Currency */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="amount" className="text-xs font-semibold text-foreground">
                Amount ({currency.symbol}) *
              </Label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-muted-foreground font-bold text-sm">
                  {currency.symbol}
                </span>
                <Input
                  id="amount"
                  type="number"
                  step="any"
                  placeholder="0.00"
                  className="pl-9 h-10 text-base font-bold"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Date */}
            <div className="space-y-1.5">
              <Label htmlFor="date" className="text-xs font-semibold text-foreground">
                Date *
              </Label>
              <Input
                id="date"
                type="date"
                className="h-10 text-sm"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>

          {/* In debt mode, category is the contact — no preset category dropdown.
              In income mode, show the category dropdown as usual. */}
          {currentMode === "income" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="category" className="text-xs font-semibold text-foreground">
                  Category
                </Label>
                <Select
                  value={category || (availableCategories[0]?.name ?? "Other")}
                  onValueChange={setCategory}
                >
                  <SelectTrigger id="category" className="h-10 text-sm">
                    <SelectValue placeholder="Select Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableCategories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.name}>
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: cat.color }}
                          />
                          <span>{cat.name}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="paymentMethod" className="text-xs font-semibold text-foreground">
                  Payment Channel
                </Label>
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger id="paymentMethod" className="h-10 text-sm">
                    <SelectValue placeholder="Payment Method" />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((pm) => (
                      <SelectItem key={pm} value={pm}>
                        {pm}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {/* Counterparty / Contact — primary field in debt mode */}
          <div className="space-y-1.5">
            <Label htmlFor="counterparty" className="text-xs font-semibold text-foreground">
              {currentMode === "debt" ? (
                <>
                  Borrower / Lender / Bank <span className="text-rose-500">*</span>
                </>
              ) : (
                <>Client / Source / Employer</>
              )}
            </Label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3 top-3 text-muted-foreground pointer-events-none" />
              <Input
                id="counterparty"
                list="contacts-list"
                placeholder="Select or type a contact"
                value={counterparty}
                onChange={(e) => setCounterparty(e.target.value)}
                className="h-10 text-sm pl-9"
              />
              <datalist id="contacts-list">
                {existingContacts.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            {existingContacts.length > 0 && (
              <p className="text-[10px] text-muted-foreground">
                {existingContacts.length} saved contact{existingContacts.length === 1 ? "" : "s"}{" "}
                available
              </p>
            )}
          </div>

          {/* Payment method + tags for debt mode (income mode shows these above) */}
          {currentMode === "debt" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="paymentMethod2" className="text-xs font-semibold text-foreground">
                  Payment Channel
                </Label>
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger id="paymentMethod2" className="h-10 text-sm">
                    <SelectValue placeholder="Payment Method" />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((pm) => (
                      <SelectItem key={pm} value={pm}>
                        {pm}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tags2" className="text-xs font-semibold text-foreground">
                  Tags (Comma separated)
                </Label>
                <Input
                  id="tags2"
                  placeholder="e.g. Recurring, Interest, Principal"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>
            </div>
          )}

          {/* Tags for income mode */}
          {currentMode === "income" && (
            <div className="space-y-1.5">
              <Label htmlFor="tags" className="text-xs font-semibold text-foreground">
                Tags (Comma separated)
              </Label>
              <Input
                id="tags"
                placeholder="e.g. Recurring, Remote, Tax Deductible"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                className="h-10 text-sm"
              />
            </div>
          )}

          {/* Debt Settlement Status & Due Date for Debt Mode */}
          {currentMode === "debt" && (
            <div className="p-3.5 rounded-xl border border-border bg-muted/30 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-foreground">Debt Settled / Paid</p>
                  <p className="text-[11px] text-muted-foreground">
                    Mark as completely cleared or returned
                  </p>
                </div>
                <input
                  type="checkbox"
                  id="isSettled"
                  checked={isSettled}
                  onChange={(e) => setIsSettled(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                />
              </div>

              <div className="pt-2 border-t border-border flex items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-muted-foreground" /> Expected Repayment Due
                  Date:
                </span>
                <Input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-40 h-8 text-xs"
                />
              </div>
            </div>
          )}

          {/* Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="notes" className="text-xs font-semibold text-foreground">
              Notes & Metadata (Optional)
            </Label>
            <Textarea
              id="notes"
              rows={2}
              placeholder="Additional details, invoice code, milestone description, terms..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="text-xs resize-none"
            />
          </div>

          <DialogFooter className="pt-3 flex sm:justify-between items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              className="h-10 text-xs font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className={`h-10 px-5 text-xs font-semibold shadow-xs ${
                currentMode === "income"
                  ? "bg-blue-600 hover:bg-blue-700 text-white"
                  : "bg-rose-600 hover:bg-rose-700 text-white"
              }`}
            >
              {isEditing ? "Save Changes" : "Save Transaction"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
