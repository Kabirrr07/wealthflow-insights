import { useState, useMemo } from "react";
import { useApp, type EMI } from "@/lib/store";
import {
  Plus,
  CreditCard,
  Edit2,
  Trash2,
  Calendar,
  Percent,
  TrendingDown,
  Wallet,
  Receipt,
  PiggyBank,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

const EMI_COLORS = [
  "#14b8a6",
  "#f97316",
  "#6366f1",
  "#ef4444",
  "#8b5cf6",
  "#06b6d4",
  "#ec4899",
  "#10b981",
  "#f59e0b",
  "#3b82f6",
];

function monthsBetween(start: string, end: string): number {
  const s = new Date(start + "T00:00:00");
  const e = new Date(end + "T00:00:00");
  return (e.getFullYear() - s.getFullYear()) * 12 + (e.getMonth() - s.getMonth()) + 1;
}

function monthsElapsed(start: string, ref: Date): number {
  const s = new Date(start + "T00:00:00");
  const m = (ref.getFullYear() - s.getFullYear()) * 12 + (ref.getMonth() - s.getMonth());
  return Math.max(0, m);
}

export function EMIPage() {
  const { emis, addEMI, updateEMI, deleteEMI, transactions, formatAmount, currency } = useApp();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<EMI | null>(null);

  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  // Monthly EMI obligation (sum of active EMIs for current month)
  const monthlyEMITotal = useMemo(() => {
    return emis.reduce((sum, e) => {
      const start = new Date(e.startDate + "T00:00:00");
      const end = new Date(e.endDate + "T00:00:00");
      if (now >= start && now <= end) return sum + e.monthlyAmount;
      return sum;
    }, 0);
  }, [emis, now]);

  // Total paid so far across all EMIs
  const totalPaid = useMemo(
    () =>
      emis.reduce((sum, e) => {
        const elapsed = Math.min(
          monthsElapsed(e.startDate, now),
          monthsBetween(e.startDate, e.endDate),
        );
        return sum + elapsed * e.monthlyAmount;
      }, 0),
    [emis, now],
  );

  // Total remaining to pay
  const totalRemaining = useMemo(
    () =>
      emis.reduce((sum, e) => {
        const total = monthsBetween(e.startDate, e.endDate) * e.monthlyAmount;
        const elapsed = Math.min(
          monthsElapsed(e.startDate, now),
          monthsBetween(e.startDate, e.endDate),
        );
        return sum + (total - elapsed * e.monthlyAmount);
      }, 0),
    [emis, now],
  );

  // Income this month (received income in current mode)
  const incomeThisMonth = useMemo(() => {
    return transactions
      .filter(
        (t) =>
          t.mode === "income" &&
          t.flowType === "received" &&
          t.date.substring(0, 7) === currentMonthKey,
      )
      .reduce((s, t) => s + t.amount, 0);
  }, [transactions, currentMonthKey]);

  const remainingAfterEMI = incomeThisMonth - monthlyEMITotal;

  // Per-month breakdown for last 6 months
  const monthlyBreakdown = useMemo(() => {
    const result: { key: string; label: string; emi: number; income: number; remaining: number }[] =
      [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
      const emi = emis.reduce((sum, e) => {
        const start = new Date(e.startDate + "T00:00:00");
        const end = new Date(e.endDate + "T00:00:00");
        if (d >= start && d <= end) return sum + e.monthlyAmount;
        return sum;
      }, 0);
      const income = transactions
        .filter(
          (t) => t.mode === "income" && t.flowType === "received" && t.date.substring(0, 7) === key,
        )
        .reduce((s, t) => s + t.amount, 0);
      result.push({ key, label, emi, income, remaining: income - emi });
    }
    return result;
  }, [emis, transactions, now]);

  const openAdd = () => {
    setEditing(null);
    setIsModalOpen(true);
  };
  const openEdit = (e: EMI) => {
    setEditing(e);
    setIsModalOpen(true);
  };
  const handleDelete = (e: EMI) => {
    if (confirm(`Delete EMI "${e.name}"?`)) {
      deleteEMI(e.id);
      toast.success("EMI removed");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
              Recurring Liabilities
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
            EMI Tracker
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Track recurring EMIs with interest, tenure, paid vs owed, and the impact on your monthly
            salary.
          </p>
        </div>
        <Button
          onClick={openAdd}
          className="bg-teal-600 hover:bg-teal-700 text-white font-semibold h-9 shadow-sm"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Add EMI
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl shadow-md border-0 p-6 text-white bg-gradient-to-br from-teal-600 via-teal-700 to-cyan-800 relative overflow-hidden group">
          <div className="absolute -right-6 -bottom-6 w-36 h-36 bg-white/10 rounded-full blur-2xl pointer-events-none group-hover:scale-125 transition-transform duration-500" />
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-white/20 backdrop-blur-md rounded-xl">
              <Receipt className="w-6 h-6 text-white" />
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full text-teal-100 bg-teal-900/40 border border-white/15">
              This Month
            </span>
          </div>
          <p className="text-sm mb-1 text-teal-100 font-medium">Monthly EMI Outflow</p>
          <h3 className="text-3xl font-extrabold tracking-tight">
            {formatAmount(monthlyEMITotal)}
          </h3>
          <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between text-xs text-teal-100">
            <span>{now.toLocaleDateString("en-US", { month: "short", year: "numeric" })}</span>
            <span className="font-semibold">{emis.length} active</span>
          </div>
        </div>

        <div className="rounded-2xl shadow-xs p-6 bg-card border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-emerald-500/10 rounded-xl">
              <PiggyBank className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 px-2.5 py-1 rounded-full">
              Paid
            </span>
          </div>
          <p className="text-sm text-muted-foreground mb-1 font-medium">Total Paid So Far</p>
          <h3 className="text-2xl font-extrabold text-foreground tracking-tight">
            {formatAmount(totalPaid)}
          </h3>
          <div className="mt-4 pt-3 border-t border-border text-xs text-muted-foreground">
            Cumulative across all EMIs
          </div>
        </div>

        <div className="rounded-2xl shadow-xs p-6 bg-card border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-rose-500/10 rounded-xl">
              <TrendingDown className="w-6 h-6 text-rose-600 dark:text-rose-400" />
            </div>
            <span className="text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-500/10 px-2.5 py-1 rounded-full">
              Owed
            </span>
          </div>
          <p className="text-sm text-muted-foreground mb-1 font-medium">Remaining to Pay</p>
          <h3 className="text-2xl font-extrabold text-foreground tracking-tight">
            {formatAmount(totalRemaining)}
          </h3>
          <div className="mt-4 pt-3 border-t border-border text-xs text-muted-foreground">
            Future obligations
          </div>
        </div>

        <div className="rounded-2xl shadow-xs p-6 bg-card border border-border">
          <div className="flex items-center justify-between mb-4">
            <div
              className={`p-2.5 rounded-xl ${
                remainingAfterEMI >= 0
                  ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                  : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
              }`}
            >
              <Wallet className="w-6 h-6" />
            </div>
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                remainingAfterEMI >= 0
                  ? "text-blue-700 dark:text-blue-300 bg-blue-500/10"
                  : "text-rose-700 dark:text-rose-300 bg-rose-500/10"
              }`}
            >
              {remainingAfterEMI >= 0 ? "Surplus" : "Deficit"}
            </span>
          </div>
          <p className="text-sm text-muted-foreground mb-1 font-medium">Salary After EMI</p>
          <h3
            className={`text-2xl font-extrabold tracking-tight ${
              remainingAfterEMI >= 0
                ? "text-blue-600 dark:text-blue-400"
                : "text-rose-600 dark:text-rose-400"
            }`}
          >
            {remainingAfterEMI >= 0 ? "+" : "-"}
            {formatAmount(Math.abs(remainingAfterEMI))}
          </h3>
          <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <span>Income: {formatAmount(incomeThisMonth)}</span>
            <span>EMI: {formatAmount(monthlyEMITotal)}</span>
          </div>
        </div>
      </div>

      {/* 6-month breakdown */}
      <div className="bg-card rounded-2xl shadow-xs border border-border p-5">
        <h3 className="text-lg font-bold text-foreground tracking-tight mb-1">
          EMI vs Income — Last 6 Months
        </h3>
        <p className="text-xs text-muted-foreground mb-4">
          How much you paid in EMIs each month vs the income you earned, and what remained.
        </p>
        <div className="space-y-2.5">
          {monthlyBreakdown.map((m) => {
            const maxIncome = Math.max(...monthlyBreakdown.map((x) => x.income), 1);
            const incomePct = (m.income / maxIncome) * 100;
            const emiPct = m.income > 0 ? (m.emi / m.income) * 100 : 0;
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
                    <div className="flex-1 bg-muted h-3 rounded-full overflow-hidden relative">
                      <div
                        className="h-full rounded-full bg-teal-500 transition-all duration-500"
                        style={{ width: `${Math.min(emiPct, 100)}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-teal-600 dark:text-teal-400 w-20 text-right">
                      {formatAmount(m.emi)}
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
              <span className="w-2.5 h-2.5 rounded-full bg-teal-500" /> EMI
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Remaining
            </span>
          </div>
        </div>
      </div>

      {/* EMI list */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground tracking-tight">Active EMIs</h3>
          <span className="text-xs text-muted-foreground">{emis.length} loans</span>
        </div>

        {emis.length === 0 ? (
          <div className="p-12 text-center bg-card rounded-2xl border border-border">
            <div className="inline-flex p-3 rounded-full bg-muted text-muted-foreground mb-3">
              <CreditCard className="w-6 h-6" />
            </div>
            <p className="text-sm font-medium text-foreground">No EMIs tracked yet</p>
            <p className="text-xs text-muted-foreground mt-1 mb-4">
              Add a recurring EMI to track tenure, interest, and its impact on your salary.
            </p>
            <Button onClick={openAdd} className="bg-teal-600 hover:bg-teal-700 text-white text-xs">
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add EMI
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
            {emis.map((e) => {
              const totalMonths = monthsBetween(e.startDate, e.endDate);
              const elapsed = Math.min(monthsElapsed(e.startDate, now), totalMonths);
              const paid = elapsed * e.monthlyAmount;
              const totalPayable = totalMonths * e.monthlyAmount;
              const remaining = totalPayable - paid;
              const pct = totalPayable > 0 ? (paid / totalPayable) * 100 : 0;
              return (
                <div
                  key={e.id}
                  className="p-5 rounded-2xl border border-border bg-card shadow-xs hover:border-border/80 transition-all"
                >
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-white shadow-xs"
                        style={{ backgroundColor: e.color }}
                      >
                        <CreditCard className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-semibold text-foreground truncate">{e.name}</h4>
                        <span className="text-[11px] text-muted-foreground">
                          {e.category ?? "EMI"}
                        </span>
                      </div>
                    </div>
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

                  <div className="grid grid-cols-2 gap-3 text-xs mb-3">
                    <div>
                      <p className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">
                        Monthly
                      </p>
                      <p className="text-sm font-bold text-foreground">
                        {formatAmount(e.monthlyAmount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">
                        Interest Rate
                      </p>
                      <p className="text-sm font-bold text-foreground flex items-center gap-1">
                        <Percent className="w-3 h-3" />
                        {e.interestRate}%
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">
                        Tenure
                      </p>
                      <p className="text-sm font-bold text-foreground">{totalMonths} months</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">
                        Total Payable
                      </p>
                      <p className="text-sm font-bold text-foreground">
                        {formatAmount(totalPayable)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground mb-3">
                    <Calendar className="w-3 h-3" />
                    <span>
                      {e.startDate} → {e.endDate}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-muted-foreground">
                        Paid {elapsed}/{totalMonths} months
                      </span>
                      <span className="font-semibold text-foreground">{pct.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-muted h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-teal-500 transition-all duration-500"
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-border grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-muted-foreground">Paid: </span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatAmount(paid)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-muted-foreground">Owed: </span>
                      <span className="font-semibold text-rose-600 dark:text-rose-400">
                        {formatAmount(remaining)}
                      </span>
                    </div>
                  </div>
                  {e.note && (
                    <p className="text-xs text-muted-foreground mt-2 truncate">{e.note}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <EMIDialog open={isModalOpen} onOpenChange={setIsModalOpen} editing={editing} />
    </div>
  );
}

function EMIDialog({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: EMI | null;
}) {
  const { addEMI, updateEMI, currency } = useApp();
  const [name, setName] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [monthlyAmount, setMonthlyAmount] = useState("");
  const [interestRate, setInterestRate] = useState("");
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]!);
  const [endDate, setEndDate] = useState("");
  const [note, setNote] = useState("");
  const [color, setColor] = useState(EMI_COLORS[0]!);

  useMemo(() => {
    if (open) {
      if (editing) {
        setName(editing.name);
        setTotalAmount(String(editing.totalAmount));
        setMonthlyAmount(String(editing.monthlyAmount));
        setInterestRate(String(editing.interestRate));
        setStartDate(editing.startDate);
        setEndDate(editing.endDate);
        setNote(editing.note ?? "");
        setColor(editing.color);
      } else {
        setName("");
        setTotalAmount("");
        setMonthlyAmount("");
        setInterestRate("0");
        setStartDate(new Date().toISOString().split("T")[0]!);
        setEndDate("");
        setNote("");
        setColor(EMI_COLORS[0]!);
      }
    }
  }, [open, editing]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("EMI name is required");
      return;
    }
    const total = parseFloat(totalAmount) || 0;
    const monthly = parseFloat(monthlyAmount) || 0;
    const rate = parseFloat(interestRate) || 0;
    if (monthly <= 0) {
      toast.error("Monthly amount must be greater than 0");
      return;
    }
    if (!endDate) {
      toast.error("End date is required");
      return;
    }
    const payload = {
      name: name.trim(),
      totalAmount: total,
      monthlyAmount: monthly,
      interestRate: rate,
      startDate,
      endDate,
      note: note.trim() || undefined,
      color,
    };
    if (editing) {
      updateEMI(editing.id, payload);
      toast.success("EMI updated");
    } else {
      addEMI(payload);
      toast.success("EMI added");
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] p-6 max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">
            {editing ? "Edit EMI" : "Add EMI"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSave} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Name *</Label>
            <Input
              placeholder="e.g. Home Loan"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Monthly EMI ({currency.symbol}) *</Label>
              <Input
                type="number"
                step="any"
                placeholder="0.00"
                value={monthlyAmount}
                onChange={(e) => setMonthlyAmount(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Total Amount ({currency.symbol})</Label>
              <Input
                type="number"
                step="any"
                placeholder="0.00"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Interest Rate (% annual)</Label>
            <Input
              type="number"
              step="any"
              placeholder="0"
              value={interestRate}
              onChange={(e) => setInterestRate(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Start Date *</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">End Date *</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Note (optional)</Label>
            <Textarea
              rows={2}
              placeholder="e.g. 20-year home loan..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="resize-none text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Color</Label>
            <div className="flex flex-wrap gap-2">
              {EMI_COLORS.map((hex) => (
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
            <Button type="submit" className="bg-teal-600 hover:bg-teal-700 text-white">
              {editing ? "Update" : "Add EMI"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
