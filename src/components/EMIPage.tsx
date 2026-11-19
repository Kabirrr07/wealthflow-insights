import { useState, useMemo } from "react";
import { useApp, type EMI } from "@/lib/store";
import { Plus, CreditCard, Edit2, Trash2, Calendar, Percent, Sparkles, Info } from "lucide-react";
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
import { EmiKpiCards } from "@/components/EmiKpiCards";
import { EmiYearlyCharts } from "@/components/EmiYearlyCharts";
import {
  computeEMI,
  computeEMIStats,
  computeEMIPortfolio,
  computeYearlyStats,
  computePaidSeries,
  monthsBetween,
  type EMIInput,
} from "@/lib/emi-finance";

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

export function EMIPage() {
  const { emis, addEMI, updateEMI, deleteEMI, transactions, formatAmount, currency } = useApp();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<EMI | null>(null);

  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const portfolio = useMemo(() => computeEMIPortfolio(emis, now), [emis, now]);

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

  const remainingAfterEMI = incomeThisMonth - portfolio.monthlyEMITotal;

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

  const yearly = useMemo(() => computeYearlyStats(emis, now), [emis, now]);
  const paidSeries = useMemo(() => computePaidSeries(emis, now, 12), [emis, now]);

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
            Auto-calculates interest %, EMI count, end date, and amortization-based stats (interest
            paid, principal repaid, remaining).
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
      <EmiKpiCards
        now={now}
        portfolio={portfolio}
        remainingAfterEMI={remainingAfterEMI}
        incomeThisMonth={incomeThisMonth}
        yearly={yearly}
        formatAmount={formatAmount}
      />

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

      <EmiYearlyCharts
        yearly={yearly}
        paidSeries={paidSeries}
        currencySymbol={currency.symbol}
        formatAmount={formatAmount}
      />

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
              Add a recurring EMI — interest %, EMI count and end date are auto-calculated.
            </p>
            <Button onClick={openAdd} className="bg-teal-600 hover:bg-teal-700 text-white text-xs">
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add EMI
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
            {emis.map((e) => {
              const stats = computeEMIStats(e, now);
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
                      <p className="text-sm font-bold text-foreground">
                        {stats.totalMonths} months
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">
                        Total Payable
                      </p>
                      <p className="text-sm font-bold text-foreground">
                        {formatAmount(stats.totalPayable)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">
                        Principal
                      </p>
                      <p className="text-sm font-bold text-foreground">
                        {formatAmount(e.totalAmount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">
                        Total Interest
                      </p>
                      <p className="text-sm font-bold text-amber-600 dark:text-amber-400">
                        {formatAmount(stats.totalInterest)}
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
                        Paid {stats.elapsedMonths}/{stats.totalMonths} months
                      </span>
                      <span className="font-semibold text-foreground">
                        {stats.progressPct.toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full bg-muted h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-teal-500 transition-all duration-500"
                        style={{ width: `${Math.min(stats.progressPct, 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-border grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-muted-foreground">Interest paid: </span>
                      <span className="font-semibold text-amber-600 dark:text-amber-400">
                        {formatAmount(stats.interestPaid)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-muted-foreground">Principal paid: </span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatAmount(stats.principalPaid)}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Owed (interest): </span>
                      <span className="font-semibold text-rose-600 dark:text-rose-400">
                        {formatAmount(stats.remainingInterest)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-muted-foreground">Owed (principal): </span>
                      <span className="font-semibold text-rose-600 dark:text-rose-400">
                        {formatAmount(stats.remainingPrincipal)}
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
  const [totalAmount, setTotalAmount] = useState(""); // principal
  const [monthlyAmount, setMonthlyAmount] = useState("");
  const [interestRate, setInterestRate] = useState("");
  const [numberOfEMIs, setNumberOfEMIs] = useState(""); // tenure months
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]!);
  const [note, setNote] = useState("");
  const [color, setColor] = useState(EMI_COLORS[0]!);

  useMemo(() => {
    if (open) {
      if (editing) {
        setName(editing.name);
        setTotalAmount(String(editing.totalAmount));
        setMonthlyAmount(String(editing.monthlyAmount));
        setInterestRate(String(editing.interestRate));
        setNumberOfEMIs(String(monthsBetween(editing.startDate, editing.endDate)));
        setStartDate(editing.startDate);
        setNote(editing.note ?? "");
        setColor(editing.color);
      } else {
        setName("");
        setTotalAmount("");
        setMonthlyAmount("");
        setInterestRate("");
        setNumberOfEMIs("");
        setStartDate(new Date().toISOString().split("T")[0]!);
        setNote("");
        setColor(EMI_COLORS[0]!);
      }
    }
  }, [open, editing]);

  // Live auto-calculation preview
  const preview = useMemo(() => {
    const principal = parseFloat(totalAmount) || 0;
    const tenure = parseInt(numberOfEMIs) || 0;
    const monthly = parseFloat(monthlyAmount) || 0;
    const rate = parseFloat(interestRate) || 0;
    if (principal <= 0 || tenure <= 0) return null;

    const input: EMIInput = {
      principal,
      monthlyAmount: monthly,
      interestRate: rate,
      numberOfEMIs: tenure,
      startDate,
    };
    return computeEMI(input);
  }, [totalAmount, monthlyAmount, interestRate, numberOfEMIs, startDate]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("EMI name is required");
      return;
    }
    const principal = parseFloat(totalAmount) || 0;
    const tenure = parseInt(numberOfEMIs) || 0;
    if (principal <= 0) {
      toast.error("Principal amount must be greater than 0");
      return;
    }
    if (tenure <= 0) {
      toast.error("Number of EMIs must be greater than 0");
      return;
    }
    if (!startDate) {
      toast.error("Start date is required");
      return;
    }

    const computed = computeEMI({
      principal,
      monthlyAmount: parseFloat(monthlyAmount) || 0,
      interestRate: parseFloat(interestRate) || 0,
      numberOfEMIs: tenure,
      startDate,
    });

    const payload = {
      name: name.trim(),
      totalAmount: principal,
      monthlyAmount: computed.monthlyAmount,
      interestRate: computed.interestRate,
      startDate,
      endDate: computed.endDate,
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
      <DialogContent className="sm:max-w-[520px] p-6 max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-teal-600" />
            {editing ? "Edit EMI" : "Add EMI"}
          </DialogTitle>
          <p className="text-xs text-muted-foreground font-normal">
            Enter principal + interest % + number of EMIs — the monthly EMI and end date are
            auto-calculated. Or enter monthly EMI instead to derive the interest rate.
          </p>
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
              <Label className="text-xs font-semibold">Principal ({currency.symbol}) *</Label>
              <Input
                type="number"
                step="any"
                placeholder="0.00"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Number of EMIs *</Label>
              <Input
                type="number"
                step="1"
                placeholder="e.g. 240"
                value={numberOfEMIs}
                onChange={(e) => setNumberOfEMIs(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Interest Rate (% annual)</Label>
              <Input
                type="number"
                step="any"
                placeholder="0 (leave blank to auto-derive)"
                value={interestRate}
                onChange={(e) => setInterestRate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                Monthly EMI ({currency.symbol}) — optional
              </Label>
              <Input
                type="number"
                step="any"
                placeholder="auto-calculated"
                value={monthlyAmount}
                onChange={(e) => setMonthlyAmount(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Start Date *</Label>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
          </div>

          {/* Live preview of auto-calculation */}
          {preview && (
            <div className="rounded-xl border border-teal-200 dark:border-teal-900 bg-teal-50/60 dark:bg-teal-950/30 p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300">
                <Info className="w-3.5 h-3.5" />
                Auto-calculated
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Monthly EMI</span>
                  <span className="font-bold text-foreground">
                    {currency.symbol}
                    {preview.monthlyAmount.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Interest rate</span>
                  <span className="font-bold text-foreground">{preview.interestRate}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total payable</span>
                  <span className="font-bold text-foreground">
                    {currency.symbol}
                    {preview.totalPayable.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total interest</span>
                  <span className="font-bold text-amber-600 dark:text-amber-400">
                    {currency.symbol}
                    {preview.totalInterest.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between col-span-2">
                  <span className="text-muted-foreground">
                    End date ({preview.numberOfEMIs} EMIs)
                  </span>
                  <span className="font-bold text-foreground">{preview.endDate}</span>
                </div>
              </div>
            </div>
          )}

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
