import { useState, useMemo } from "react";
import { useApp, type Purchase } from "@/lib/store";
import {
  Plus,
  ShoppingBag,
  Edit2,
  Trash2,
  Wallet,
  Receipt,
  TrendingDown,
  Calendar,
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
import { toast } from "sonner";

const PURCHASE_COLORS = [
  "#ec4899",
  "#8b5cf6",
  "#06b6d4",
  "#f59e0b",
  "#10b981",
  "#3b82f6",
  "#ef4444",
  "#14b8a6",
  "#6366f1",
  "#f97316",
];

export function PurchasesPage() {
  const { purchases, addPurchase, updatePurchase, deletePurchase, transactions, formatAmount } =
    useApp();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Purchase | null>(null);

  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const totalSpent = useMemo(() => purchases.reduce((s, p) => s + p.amount, 0), [purchases]);

  const thisMonthPurchases = useMemo(
    () => purchases.filter((p) => p.date.substring(0, 7) === currentMonthKey),
    [purchases, currentMonthKey],
  );
  const thisMonthSpent = useMemo(
    () => thisMonthPurchases.reduce((s, p) => s + p.amount, 0),
    [thisMonthPurchases],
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

  const remainingAfterPurchases = incomeThisMonth - thisMonthSpent;
  const largestPurchase = useMemo(
    () => (purchases.length === 0 ? null : [...purchases].sort((a, b) => b.amount - a.amount)[0]!),
    [purchases],
  );

  // Monthly trend (6 months)
  const monthlyTrend = useMemo(() => {
    const result: {
      key: string;
      label: string;
      spent: number;
      income: number;
      remaining: number;
    }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
      const spent = purchases
        .filter((p) => p.date.substring(0, 7) === key)
        .reduce((s, p) => s + p.amount, 0);
      const income = transactions
        .filter(
          (t) => t.mode === "income" && t.flowType === "received" && t.date.substring(0, 7) === key,
        )
        .reduce((s, t) => s + t.amount, 0);
      result.push({ key, label, spent, income, remaining: income - spent });
    }
    return result;
  }, [purchases, transactions, now]);

  const openAdd = () => {
    setEditing(null);
    setIsModalOpen(true);
  };
  const openEdit = (p: Purchase) => {
    setEditing(p);
    setIsModalOpen(true);
  };
  const handleDelete = (p: Purchase) => {
    if (confirm(`Delete purchase "${p.name}"?`)) {
      deletePurchase(p.id);
      toast.success("Purchase removed");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300">
              One-Time Spending
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
            Purchases
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Track one-time purchases and see how much salary remains after each month's spending.
          </p>
        </div>
        <Button
          onClick={openAdd}
          className="bg-pink-600 hover:bg-pink-700 text-white font-semibold h-9 shadow-sm"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Add Purchase
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl shadow-md border-0 p-6 text-white bg-gradient-to-br from-pink-600 via-pink-700 to-rose-800 relative overflow-hidden group">
          <div className="absolute -right-6 -bottom-6 w-36 h-36 bg-white/10 rounded-full blur-2xl pointer-events-none group-hover:scale-125 transition-transform duration-500" />
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-white/20 backdrop-blur-md rounded-xl">
              <ShoppingBag className="w-6 h-6 text-white" />
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full text-pink-100 bg-pink-900/40 border border-white/15">
              This Month
            </span>
          </div>
          <p className="text-sm mb-1 text-pink-100 font-medium">Spent This Month</p>
          <h3 className="text-3xl font-extrabold tracking-tight">{formatAmount(thisMonthSpent)}</h3>
          <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between text-xs text-pink-100">
            <span>{thisMonthPurchases.length} purchases</span>
            <span>{now.toLocaleDateString("en-US", { month: "short", year: "numeric" })}</span>
          </div>
        </div>

        <div className="rounded-2xl shadow-xs p-6 bg-card border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-violet-500/10 rounded-xl">
              <Receipt className="w-6 h-6 text-violet-600 dark:text-violet-400" />
            </div>
            <span className="text-xs font-semibold text-violet-700 dark:text-violet-300 bg-violet-500/10 px-2.5 py-1 rounded-full">
              All-Time
            </span>
          </div>
          <p className="text-sm text-muted-foreground mb-1 font-medium">Total Spent</p>
          <h3 className="text-2xl font-extrabold text-foreground tracking-tight">
            {formatAmount(totalSpent)}
          </h3>
          <div className="mt-4 pt-3 border-t border-border text-xs text-muted-foreground">
            {purchases.length} one-time purchases
          </div>
        </div>

        <div className="rounded-2xl shadow-xs p-6 bg-card border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-amber-500/10 rounded-xl">
              <TrendingDown className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            </div>
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-500/10 px-2.5 py-1 rounded-full">
              Biggest
            </span>
          </div>
          <p className="text-sm text-muted-foreground mb-1 font-medium">Largest Purchase</p>
          <h3 className="text-xl font-extrabold text-foreground tracking-tight truncate">
            {largestPurchase ? largestPurchase.name : "—"}
          </h3>
          <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <span>{largestPurchase ? formatAmount(largestPurchase.amount) : "—"}</span>
            <span>{largestPurchase ? largestPurchase.date : "—"}</span>
          </div>
        </div>

        <div className="rounded-2xl shadow-xs p-6 bg-card border border-border">
          <div className="flex items-center justify-between mb-4">
            <div
              className={`p-2.5 rounded-xl ${
                remainingAfterPurchases >= 0
                  ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                  : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
              }`}
            >
              <Wallet className="w-6 h-6" />
            </div>
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                remainingAfterPurchases >= 0
                  ? "text-blue-700 dark:text-blue-300 bg-blue-500/10"
                  : "text-rose-700 dark:text-rose-300 bg-rose-500/10"
              }`}
            >
              {remainingAfterPurchases >= 0 ? "Remaining" : "Over Budget"}
            </span>
          </div>
          <p className="text-sm text-muted-foreground mb-1 font-medium">Salary After Purchases</p>
          <h3
            className={`text-2xl font-extrabold tracking-tight ${
              remainingAfterPurchases >= 0
                ? "text-blue-600 dark:text-blue-400"
                : "text-rose-600 dark:text-rose-400"
            }`}
          >
            {remainingAfterPurchases >= 0 ? "+" : "-"}
            {formatAmount(Math.abs(remainingAfterPurchases))}
          </h3>
          <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <span>Income: {formatAmount(incomeThisMonth)}</span>
            <span>Spent: {formatAmount(thisMonthSpent)}</span>
          </div>
        </div>
      </div>

      {/* 6-month trend */}
      <div className="bg-card rounded-2xl shadow-xs border border-border p-5">
        <h3 className="text-lg font-bold text-foreground tracking-tight mb-1">
          Purchases vs Income — Last 6 Months
        </h3>
        <p className="text-xs text-muted-foreground mb-4">
          One-time purchases against monthly income and what remained.
        </p>
        <div className="space-y-2.5">
          {monthlyTrend.map((m) => {
            const maxIncome = Math.max(...monthlyTrend.map((x) => x.income), 1);
            const incomePct = (m.income / maxIncome) * 100;
            const spentPct = m.income > 0 ? (m.spent / m.income) * 100 : 0;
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
                        className="h-full rounded-full bg-pink-500 transition-all duration-500"
                        style={{ width: `${Math.min(spentPct, 100)}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-pink-600 dark:text-pink-400 w-20 text-right">
                      {formatAmount(m.spent)}
                    </span>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-bold w-20 text-right shrink-0 ${
                    m.remaining >= 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {m.remaining >= 0 ? "+" : "-"}
                  {formatAmount(Math.abs(m.remaining))}
                </span>
              </div>
            );
          })}
          <div className="flex items-center gap-4 pt-2 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Income
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-pink-500" /> Purchases
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Remaining
            </span>
          </div>
        </div>
      </div>

      {/* Purchases list */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground tracking-tight">Purchase History</h3>
          <span className="text-xs text-muted-foreground">{purchases.length} items</span>
        </div>

        {purchases.length === 0 ? (
          <div className="p-12 text-center bg-card rounded-2xl border border-border">
            <div className="inline-flex p-3 rounded-full bg-muted text-muted-foreground mb-3">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <p className="text-sm font-medium text-foreground">No purchases logged yet</p>
            <p className="text-xs text-muted-foreground mt-1 mb-4">
              Add a one-time purchase to track its impact on your monthly salary.
            </p>
            <Button onClick={openAdd} className="bg-pink-600 hover:bg-pink-700 text-white text-xs">
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add Purchase
            </Button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {[...purchases]
              .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
              .map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-3 p-4 rounded-2xl border border-border bg-card shadow-xs hover:border-border/80 transition-all"
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white shadow-xs"
                    style={{ backgroundColor: p.color }}
                  >
                    <ShoppingBag className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-semibold text-foreground truncate">{p.name}</h4>
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <Calendar className="w-3 h-3" />
                      <span>{p.date}</span>
                      {p.category && (
                        <>
                          <span>•</span>
                          <span>{p.category}</span>
                        </>
                      )}
                    </div>
                    {p.note && (
                      <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{p.note}</p>
                    )}
                  </div>
                  <p className="text-sm font-bold text-foreground shrink-0">
                    {formatAmount(p.amount)}
                  </p>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => openEdit(p)}
                      className="p-1.5 text-muted-foreground hover:text-blue-600 rounded-lg hover:bg-muted transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(p)}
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

      <PurchaseDialog open={isModalOpen} onOpenChange={setIsModalOpen} editing={editing} />
    </div>
  );
}

function PurchaseDialog({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: Purchase | null;
}) {
  const { addPurchase, updatePurchase, currency } = useApp();
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]!);
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [color, setColor] = useState(PURCHASE_COLORS[0]!);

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
        setColor(PURCHASE_COLORS[0]!);
      }
    }
  }, [open, editing]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Purchase name is required");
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
      updatePurchase(editing.id, payload);
      toast.success("Purchase updated");
    } else {
      addPurchase(payload);
      toast.success("Purchase added");
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px] p-6 max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">
            {editing ? "Edit Purchase" : "Add Purchase"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSave} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Name *</Label>
            <Input
              placeholder="e.g. iPhone 16 Pro"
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
              placeholder="e.g. Electronics, Travel, Furniture"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Note (optional)</Label>
            <Textarea
              rows={2}
              placeholder="e.g. One-time purchase..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="resize-none text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Color</Label>
            <div className="flex flex-wrap gap-2">
              {PURCHASE_COLORS.map((hex) => (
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
            <Button type="submit" className="bg-pink-600 hover:bg-pink-700 text-white">
              {editing ? "Update" : "Add Purchase"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
