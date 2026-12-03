import { useState, useMemo } from "react";
import { useApp, type Expense } from "@/lib/store";
import {
  Plus,
  Receipt,
  Edit2,
  Trash2,
  Calendar,
  TrendingDown,
  PiggyBank,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { useConfirm } from "@/components/useConfirm";

const EXPENSE_COLORS = [
  "#f97316",
  "#eab308",
  "#ef4444",
  "#06b6d4",
  "#8b5cf6",
  "#ec4899",
  "#10b981",
  "#3b82f6",
  "#14b8a6",
  "#6366f1",
];

export function ExpensesPage() {
  const {
    expenses,
    addExpense,
    updateExpense,
    deleteExpense,
    transactions,
    emis,
    settlements,
    purchases,
    formatAmount,
  } = useApp();
  const { confirm, dialog: confirmDialog } = useConfirm();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  // Toggle: subtract expenses from remaining salary. ON by default.
  const [subtractFromSalary, setSubtractFromSalary] = useState(true);

  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const totalSpent = useMemo(() => expenses.reduce((s, e) => s + e.amount, 0), [expenses]);

  const thisMonthExpenses = useMemo(
    () => expenses.filter((e) => e.date.substring(0, 7) === currentMonthKey),
    [expenses, currentMonthKey],
  );
  const thisMonthSpent = useMemo(
    () => thisMonthExpenses.reduce((s, e) => s + e.amount, 0),
    [thisMonthExpenses],
  );

  const incomeThisMonth = useMemo(
    () =>
      transactions
        .filter(
          (t) =>
            t.mode === "income" &&
            t.flowType === "received" &&
            t.date.substring(0, 7) === currentMonthKey,
        )
        .reduce((s, t) => s + t.amount, 0),
    [transactions, currentMonthKey],
  );

  // Monthly EMI outflow this month (active EMIs)
  const emiThisMonth = useMemo(() => {
    return emis.reduce((sum, e) => {
      const start = new Date(e.startDate + "T00:00:00");
      const end = new Date(e.endDate + "T00:00:00");
      const mStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const mEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      if (mEnd >= start && mStart <= end) return sum + e.monthlyAmount;
      return sum;
    }, 0);
  }, [emis, now]);

  // Borrowed-money settlements this month
  const borrowedPaidThisMonth = useMemo(() => {
    const borrowedTxIds = new Set(
      transactions.filter((t) => t.mode === "debt" && t.flowType === "received").map((t) => t.id),
    );
    return settlements
      .filter(
        (s) => borrowedTxIds.has(s.transactionId) && s.date.substring(0, 7) === currentMonthKey,
      )
      .reduce((s, x) => s + x.amount, 0);
  }, [transactions, settlements, currentMonthKey]);

  const purchasesThisMonth = useMemo(
    () =>
      purchases
        .filter((p) => p.date.substring(0, 7) === currentMonthKey)
        .reduce((s, p) => s + p.amount, 0),
    [purchases, currentMonthKey],
  );

  // Remaining salary this month — toggles whether expenses are deducted.
  const remainingSalary = subtractFromSalary
    ? incomeThisMonth - emiThisMonth - borrowedPaidThisMonth - purchasesThisMonth - thisMonthSpent
    : incomeThisMonth - emiThisMonth - borrowedPaidThisMonth - purchasesThisMonth;

  // Savings this month = income - everything (always includes expenses; savings is what's left)
  const savingsThisMonth = Math.max(
    0,
    incomeThisMonth - emiThisMonth - borrowedPaidThisMonth - purchasesThisMonth - thisMonthSpent,
  );

  const largestExpense = useMemo(
    () => (expenses.length === 0 ? null : [...expenses].sort((a, b) => b.amount - a.amount)[0]!),
    [expenses],
  );

  // Category breakdown
  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, { total: number; count: number; color: string }>();
    expenses.forEach((e) => {
      const cat = e.category || "Uncategorized";
      const existing = map.get(cat);
      if (existing) {
        existing.total += e.amount;
        existing.count += 1;
      } else {
        map.set(cat, { total: e.amount, count: 1, color: e.color });
      }
    });
    return Array.from(map.entries())
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => b.total - a.total);
  }, [expenses]);

  // Monthly trend (6 months) with savings
  const monthlyTrend = useMemo(() => {
    const result: {
      key: string;
      label: string;
      spent: number;
      income: number;
      savings: number;
    }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
      const spent = expenses
        .filter((e) => e.date.substring(0, 7) === key)
        .reduce((s, e) => s + e.amount, 0);
      const income = transactions
        .filter(
          (t) => t.mode === "income" && t.flowType === "received" && t.date.substring(0, 7) === key,
        )
        .reduce((s, t) => s + t.amount, 0);
      result.push({ key, label, spent, income, savings: Math.max(0, income - spent) });
    }
    return result;
  }, [expenses, transactions, now]);

  // Period total savings (6 months)
  const periodSavings = monthlyTrend.reduce((s, m) => s + m.savings, 0);
  const periodExpenses = monthlyTrend.reduce((s, m) => s + m.spent, 0);
  const periodIncome = monthlyTrend.reduce((s, m) => s + m.income, 0);

  const openAdd = () => {
    setEditing(null);
    setIsModalOpen(true);
  };
  const openEdit = (e: Expense) => {
    setEditing(e);
    setIsModalOpen(true);
  };
  const handleDelete = async (e: Expense) => {
    const ok = await confirm({
      title: `Delete expense "${e.name}"?`,
      description: `This expense record will be permanently removed. This cannot be undone.`,
      confirmLabel: "Delete",
    });
    if (ok) {
      deleteExpense(e.id);
      toast.success("Expense removed");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300">
              Recurring Spending
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
            Expenses
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Track recurring expenses and see how much salary remains after each month's spending.
          </p>
        </div>
        <Button
          onClick={openAdd}
          className="bg-orange-600 hover:bg-orange-700 text-white font-semibold h-9 shadow-sm"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Add Expense
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <div className="p-1.5 rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
            This Month
          </p>
          <p className="text-lg font-extrabold text-foreground mt-0.5">
            {formatAmount(thisMonthSpent)}
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            {thisMonthExpenses.length} expenses
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
            Income This Month
          </p>
          <p className="text-lg font-extrabold text-foreground mt-0.5">
            {formatAmount(incomeThisMonth)}
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">logged received</p>
        </div>
        <div
          className={`rounded-2xl border p-4 shadow-xs ${
            remainingSalary >= 0
              ? "border-emerald-200 dark:border-emerald-900 bg-emerald-500/5"
              : "border-rose-200 dark:border-rose-900 bg-rose-500/5"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div
              className={`p-1.5 rounded-lg ${
                remainingSalary >= 0
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
              }`}
            >
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
            Remaining Salary
          </p>
          <p
            className={`text-lg font-extrabold mt-0.5 ${
              remainingSalary >= 0
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 dark:text-rose-400"
            }`}
          >
            {remainingSalary >= 0 ? "+" : "-"}
            {formatAmount(Math.abs(remainingSalary))}
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            {subtractFromSalary ? "after expenses" : "expenses excluded"}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-500/5 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <PiggyBank className="w-4 h-4" />
            </div>
          </div>
          <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
            Savings This Month
          </p>
          <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
            {formatAmount(savingsThisMonth)}
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">income − all outflows</p>
        </div>
      </div>

      {/* Toggle: subtract expenses from remaining salary */}
      <div className="bg-card rounded-2xl shadow-xs border border-border p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-foreground tracking-tight">
            Deduct expenses from remaining salary
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            When on, your expenses are subtracted from income after EMI, purchases and borrowed
            payments. This also feeds the Income After EMI section.
          </p>
        </div>
        <Switch checked={subtractFromSalary} onCheckedChange={setSubtractFromSalary} />
      </div>

      {/* 6-month trend with savings */}
      <div className="bg-card rounded-2xl shadow-xs border border-border p-5">
        <div className="flex items-center justify-between mb-1">
          <div>
            <h3 className="text-lg font-bold text-foreground tracking-tight">
              Expenses & Savings — Last 6 Months
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Monthly expenses against income and what you saved.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 mt-4 mb-4">
          <div className="rounded-xl border border-border p-3 bg-muted/30">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
              Period Income
            </p>
            <p className="text-base font-extrabold text-foreground mt-0.5">
              {formatAmount(periodIncome)}
            </p>
          </div>
          <div className="rounded-xl border border-border p-3 bg-orange-500/5">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
              Period Expenses
            </p>
            <p className="text-base font-extrabold text-orange-600 dark:text-orange-400 mt-0.5">
              {formatAmount(periodExpenses)}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-500/5 p-3">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
              Period Savings
            </p>
            <p className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
              {formatAmount(periodSavings)}
            </p>
          </div>
        </div>
        <div className="space-y-2.5">
          {monthlyTrend.map((m) => {
            const maxIncome = Math.max(...monthlyTrend.map((x) => x.income), 1);
            const incomePct = (m.income / maxIncome) * 100;
            const spentPct = m.income > 0 ? (m.spent / m.income) * 100 : 0;
            const savingsPct = m.income > 0 ? (m.savings / m.income) * 100 : 0;
            return (
              <div key={m.key} className="flex items-center gap-3">
                <span className="text-xs font-medium text-muted-foreground w-12 shrink-0">
                  {m.label}
                </span>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-muted h-3 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-500 transition-all duration-500"
                        style={{ width: `${Math.min(incomePct, 100)}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-foreground w-20 text-right">
                      {formatAmount(m.income)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-muted h-3 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-orange-500 transition-all duration-500"
                        style={{ width: `${Math.min(spentPct, 100)}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-orange-600 dark:text-orange-400 w-20 text-right">
                      {formatAmount(m.spent)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-muted h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${Math.min(savingsPct, 100)}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 w-20 text-right">
                      {formatAmount(m.savings)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
          <div className="flex flex-wrap items-center gap-4 pt-2 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Income
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500" /> Expenses
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Savings
            </span>
          </div>
        </div>
      </div>

      {/* Category breakdown */}
      {categoryBreakdown.length > 0 && (
        <div className="bg-card rounded-2xl shadow-xs border border-border p-5">
          <h3 className="text-lg font-bold text-foreground tracking-tight mb-3">
            Spending by Category
          </h3>
          <div className="space-y-2.5">
            {categoryBreakdown.map((c) => {
              const pct = totalSpent > 0 ? (c.total / totalSpent) * 100 : 0;
              return (
                <div key={c.name} className="flex items-center gap-3">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: c.color }}
                  />
                  <span className="text-xs font-medium text-foreground w-28 sm:w-36 shrink-0 truncate">
                    {c.name}
                  </span>
                  <div className="flex-1 bg-muted h-2.5 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: c.color }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-foreground w-20 text-right">
                    {formatAmount(c.total)}
                  </span>
                  <span className="text-[10px] text-muted-foreground w-10 text-right">
                    {c.count}x
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Expenses list */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground tracking-tight">Expense History</h3>
          <span className="text-xs text-muted-foreground">{expenses.length} items</span>
        </div>

        {expenses.length === 0 ? (
          <div className="p-12 text-center bg-card rounded-2xl border border-border">
            <div className="inline-flex p-3 rounded-full bg-muted text-muted-foreground mb-3">
              <Receipt className="w-6 h-6" />
            </div>
            <p className="text-sm font-medium text-foreground">No expenses logged yet</p>
            <p className="text-xs text-muted-foreground mt-1 mb-4">
              Add a recurring expense to track its impact on your monthly salary and savings.
            </p>
            <Button
              onClick={openAdd}
              className="bg-orange-600 hover:bg-orange-700 text-white text-xs"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add Expense
            </Button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {[...expenses]
              .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
              .map((e) => (
                <div
                  key={e.id}
                  className="flex items-center gap-3 p-4 rounded-2xl border border-border bg-card shadow-xs hover:border-border/80 transition-all"
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white shadow-xs"
                    style={{ backgroundColor: e.color }}
                  >
                    <Receipt className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-semibold text-foreground truncate">{e.name}</h4>
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <Calendar className="w-3 h-3" />
                      <span>{e.date}</span>
                      {e.category && (
                        <>
                          <span>•</span>
                          <span>{e.category}</span>
                        </>
                      )}
                    </div>
                    {e.note && (
                      <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{e.note}</p>
                    )}
                  </div>
                  <p className="text-sm font-bold text-foreground shrink-0">
                    {formatAmount(e.amount)}
                  </p>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => openEdit(e)}
                      className="p-1.5 text-muted-foreground hover:text-blue-600 rounded-lg hover:bg-muted transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(e)}
                      className="p-1.5 text-muted-foreground hover:text-rose-600 rounded-lg hover:bg-muted transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>

      <ExpenseDialog open={isModalOpen} onOpenChange={setIsModalOpen} editing={editing} />
      {confirmDialog}
    </div>
  );
}

function ExpenseDialog({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Expense | null;
}) {
  const { addExpense, updateExpense, currency, expenses } = useApp();
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]!);
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [color, setColor] = useState(EXPENSE_COLORS[0]!);

  useMemo(() => {
    if (open) {
      if (editing) {
        setName(editing.name);
        setAmount(String(editing.amount));
        setDate(editing.date);
        setCategory(editing.category ?? "");
        setNote(editing.note ?? "");
        setColor(editing.color);
      } else {
        setName("");
        setAmount("");
        setDate(new Date().toISOString().split("T")[0]!);
        setCategory("");
        setNote("");
        // Auto-select a color not already used
        const usedColors = new Set(expenses.map((e) => e.color.toLowerCase()));
        const nextColor =
          EXPENSE_COLORS.find((hex) => !usedColors.has(hex.toLowerCase())) ?? EXPENSE_COLORS[0]!;
        setColor(nextColor);
      }
    }
  }, [open, editing, expenses]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Expense name is required");
      return;
    }
    const amt = parseFloat(amount) || 0;
    if (amt <= 0) {
      toast.error("Amount must be greater than 0");
      return;
    }
    const payload = {
      name: name.trim(),
      amount: amt,
      date,
      category: category.trim() || undefined,
      note: note.trim() || undefined,
      color,
    };
    if (editing) {
      updateExpense(editing.id, payload);
      toast.success("Expense updated");
    } else {
      addExpense(payload);
      toast.success("Expense added");
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px] p-6 max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">
            {editing ? "Edit Expense" : "Add Expense"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSave} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Name *</Label>
            <Input
              placeholder="e.g. Groceries, Rent, Electricity"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Amount ({currency.symbol}) *</Label>
              <Input
                type="number"
                step="any"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Date</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Category (optional)</Label>
            <Input
              placeholder="e.g. Food, Utilities, Transport, Rent"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Note (optional)</Label>
            <Textarea
              rows={2}
              placeholder="e.g. Monthly recurring bill..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="resize-none text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Color</Label>
            <div className="flex flex-wrap gap-2">
              {EXPENSE_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColor(hex)}
                  className="w-7 h-7 rounded-full transition-transform hover:scale-110"
                  style={{
                    backgroundColor: hex,
                    outline: color === hex ? "2px solid #fff" : "none",
                    outlineOffset: "1px",
                  }}
                />
              ))}
            </div>
          </div>
          <DialogFooter className="pt-3">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-orange-600 hover:bg-orange-700 text-white">
              {editing ? "Update" : "Add Expense"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
