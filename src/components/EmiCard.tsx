import { CreditCard, Edit2, Trash2, Calendar, Percent } from "lucide-react";
import type { EMI } from "@/lib/store";
import { computeEMIStats, effectivePaidCount } from "@/lib/emi-finance";

interface EmiCardProps {
  emi: EMI;
  now: Date;
  formatAmount: (n: number) => string;
  onEdit: (e: EMI) => void;
  onDelete: (e: EMI) => void;
}

export function EmiCard({ emi: e, now, formatAmount, onEdit, onDelete }: EmiCardProps) {
  const stats = computeEMIStats(e, now);
  const paidCount = effectivePaidCount(e, now);
  const isManual = typeof e.paidCount === "number" && !isNaN(e.paidCount);
  return (
    <>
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
            <span className="text-[11px] text-muted-foreground">{e.category ?? "EMI"}</span>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {stats.progressPct >= 100 && (
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mr-1">
              Paid off
            </span>
          )}
          <button
            onClick={() => onEdit(e)}
            className="p-1.5 text-muted-foreground hover:text-blue-600 rounded-lg hover:bg-muted transition-colors"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onDelete(e)}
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
          <p className="text-sm font-bold text-foreground">{formatAmount(e.monthlyAmount)}</p>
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
          <p className="text-sm font-bold text-foreground">{stats.totalMonths} months</p>
        </div>
        <div>
          <p className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">
            Total Payable
          </p>
          <p className="text-sm font-bold text-foreground">{formatAmount(stats.totalPayable)}</p>
        </div>
        <div>
          <p className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">
            Principal
          </p>
          <p className="text-sm font-bold text-foreground">{formatAmount(e.totalAmount)}</p>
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
          <span className="text-muted-foreground flex items-center gap-1.5">
            Paid {paidCount}/{stats.totalMonths} months
            {isManual && (
              <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                manual
              </span>
            )}
          </span>
          <span className="font-semibold text-foreground">{stats.progressPct.toFixed(1)}%</span>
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
      {e.note && <p className="text-xs text-muted-foreground mt-2 truncate">{e.note}</p>}
    </>
  );
}
