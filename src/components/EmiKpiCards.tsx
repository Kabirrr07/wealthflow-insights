import { HintCard, HintLine } from "@/components/HintCard";
import {
  Receipt,
  PiggyBank,
  TrendingDown,
  Wallet,
  Percent,
  Coins,
  Clock,
  TrendingUp,
  Calendar,
} from "lucide-react";
import type { EMIPortfolioStats, YearlyPaidStat } from "@/lib/emi-finance";

interface EmiKpiCardsProps {
  now: Date;
  portfolio: EMIPortfolioStats;
  remainingAfterEMI: number;
  incomeThisMonth: number;
  yearly: { thisYear: YearlyPaidStat; lastYear: YearlyPaidStat };
  formatAmount: (n: number) => string;
}

export function EmiKpiCards({
  now,
  portfolio,
  remainingAfterEMI,
  incomeThisMonth,
  yearly,
  formatAmount,
}: EmiKpiCardsProps) {
  const monthLabel = now.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  return (
    <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
      {/* Monthly EMI outflow */}
      <HintCard
        showChip={false}
        hint={
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground">Monthly EMI Outflow</p>
            <HintLine label="Month" value={monthLabel} />
            <HintLine label="Formula" value="Σ monthlyAmount of EMIs active this month" />
            <HintLine label="Active EMIs" value={portfolio.activeCount} />
            <p className="text-[11px] text-muted-foreground pt-1">
              An EMI counts only if today falls within its start → end date range.
            </p>
          </div>
        }
      >
        <div className="rounded-2xl shadow-md border-0 p-5 sm:p-6 text-white bg-gradient-to-br from-teal-600 via-teal-700 to-cyan-800 relative overflow-hidden group">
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
          <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {formatAmount(portfolio.monthlyEMITotal)}
          </h3>
          <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between text-xs text-teal-100">
            <span>{monthLabel}</span>
            <span className="font-semibold">{portfolio.activeCount} active</span>
          </div>
        </div>
      </HintCard>

      {/* Total interest paid */}
      <HintCard
        hint={
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground">Interest paid so far</p>
            <HintLine label="Formula" value="Σ interest portion of every paid installment" />
            <HintLine label="Interest paid" value={formatAmount(portfolio.interestPaid)} />
            <HintLine label="Principal paid" value={formatAmount(portfolio.principalPaid)} />
            <p className="text-[11px] text-muted-foreground pt-1">
              Each installment splits into interest (outstanding × monthly rate) and principal.
            </p>
          </div>
        }
      >
        <div className="rounded-2xl shadow-xs p-5 sm:p-6 bg-card border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-amber-500/10 rounded-xl">
              <Percent className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            </div>
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-500/10 px-2.5 py-1 rounded-full">
              Interest
            </span>
          </div>
          <p className="text-sm text-muted-foreground mb-1 font-medium">Interest Paid</p>
          <h3 className="text-2xl font-extrabold text-foreground tracking-tight">
            {formatAmount(portfolio.interestPaid)}
          </h3>
          <div className="mt-4 pt-3 border-t border-border text-xs text-muted-foreground">
            of {formatAmount(portfolio.totalInterest)} total
          </div>
        </div>
      </HintCard>

      {/* Total EMIs paid (principal) */}
      <HintCard
        hint={
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground">Principal repaid so far</p>
            <HintLine label="Formula" value="Σ principal portion of every paid installment" />
            <HintLine label="Paid (principal)" value={formatAmount(portfolio.principalPaid)} />
            <HintLine
              label="Remaining principal"
              value={formatAmount(portfolio.remainingPrincipal)}
            />
          </div>
        }
      >
        <div className="rounded-2xl shadow-xs p-5 sm:p-6 bg-card border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-emerald-500/10 rounded-xl">
              <PiggyBank className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 px-2.5 py-1 rounded-full">
              Repaid
            </span>
          </div>
          <p className="text-sm text-muted-foreground mb-1 font-medium">EMIs Paid</p>
          <h3 className="text-2xl font-extrabold text-foreground tracking-tight">
            {formatAmount(portfolio.principalPaid)}
          </h3>
          <div className="mt-4 pt-3 border-t border-border text-xs text-muted-foreground">
            of {formatAmount(portfolio.totalPrincipal)} borrowed
          </div>
        </div>
      </HintCard>

      {/* Remaining to pay */}
      <HintCard
        hint={
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground">Remaining to pay</p>
            <HintLine label="Formula" value="Σ (total payable − paid) for each EMI" />
            <HintLine
              label="Remaining interest"
              value={formatAmount(portfolio.remainingInterest)}
            />
            <HintLine
              label="Remaining principal"
              value={formatAmount(portfolio.remainingPrincipal)}
            />
          </div>
        }
      >
        <div className="rounded-2xl shadow-xs p-5 sm:p-6 bg-card border border-border">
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
            {formatAmount(portfolio.totalRemaining)}
          </h3>
          <div className="mt-4 pt-3 border-t border-border text-xs text-muted-foreground">
            Future obligations
          </div>
        </div>
      </HintCard>

      {/* Salary after EMI */}
      <HintCard
        hint={
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground">Salary after EMI this month</p>
            <HintLine label="Formula" value="Income (month) − Monthly EMI outflow" />
            <HintLine label="Income" value={formatAmount(incomeThisMonth)} />
            <HintLine label="EMI" value={formatAmount(portfolio.monthlyEMITotal)} />
            <p className="text-[11px] text-muted-foreground pt-1">
              Income comes from received income entries dated {monthLabel}.
            </p>
          </div>
        }
      >
        <div className="rounded-2xl shadow-xs p-5 sm:p-6 bg-card border border-border">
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
            <span>EMI: {formatAmount(portfolio.monthlyEMITotal)}</span>
          </div>
        </div>
      </HintCard>

      {/* Total interest (lifetime) */}
      <HintCard
        hint={
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground">Total interest across all EMIs</p>
            <HintLine label="Formula" value="Σ (total payable − principal)" />
            <HintLine label="Avg interest rate" value={`${portfolio.avgInterestRate}%`} />
            <HintLine label="Total payable" value={formatAmount(portfolio.totalPayable)} />
          </div>
        }
      >
        <div className="rounded-2xl shadow-xs p-5 sm:p-6 bg-card border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-orange-500/10 rounded-xl">
              <Coins className="w-6 h-6 text-orange-600 dark:text-orange-400" />
            </div>
            <span className="text-xs font-semibold text-orange-700 dark:text-orange-300 bg-orange-500/10 px-2.5 py-1 rounded-full">
              Lifetime
            </span>
          </div>
          <p className="text-sm text-muted-foreground mb-1 font-medium">Total Interest</p>
          <h3 className="text-2xl font-extrabold text-foreground tracking-tight">
            {formatAmount(portfolio.totalInterest)}
          </h3>
          <div className="mt-4 pt-3 border-t border-border text-xs text-muted-foreground">
            Avg rate {portfolio.avgInterestRate}% ·{" "}
            {portfolio.totalPayable > 0
              ? `${((portfolio.totalInterest / portfolio.totalPayable) * 100).toFixed(1)}% of payable`
              : "—"}
          </div>
        </div>
      </HintCard>

      {/* Total paid so far */}
      <HintCard
        hint={
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground">Total paid so far (all EMIs)</p>
            <HintLine label="Formula" value="Σ (elapsed months × monthlyAmount)" />
            <HintLine label="Paid" value={formatAmount(portfolio.totalPaid)} />
            <HintLine label="Remaining" value={formatAmount(portfolio.totalRemaining)} />
          </div>
        }
      >
        <div className="rounded-2xl shadow-xs p-5 sm:p-6 bg-card border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-teal-500/10 rounded-xl">
              <Clock className="w-6 h-6 text-teal-600 dark:text-teal-400" />
            </div>
            <span className="text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-500/10 px-2.5 py-1 rounded-full">
              Paid
            </span>
          </div>
          <p className="text-sm text-muted-foreground mb-1 font-medium">Total Paid So Far</p>
          <h3 className="text-2xl font-extrabold text-foreground tracking-tight">
            {formatAmount(portfolio.totalPaid)}
          </h3>
          <div className="mt-4 pt-3 border-t border-border text-xs text-muted-foreground">
            Cumulative across all EMIs
          </div>
        </div>
      </HintCard>

      {/* Paid this year */}
      <HintCard
        hint={
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground">
              Total EMI paid this year ({yearly.thisYear.year})
            </p>
            <HintLine label="Installments" value={yearly.thisYear.installments} />
            <HintLine label="Interest" value={formatAmount(yearly.thisYear.interest)} />
            <HintLine label="Principal" value={formatAmount(yearly.thisYear.principal)} />
            <p className="text-[11px] text-muted-foreground pt-1">
              Sum of every installment whose due date has already passed this calendar year.
            </p>
          </div>
        }
      >
        <div className="rounded-2xl shadow-xs p-5 sm:p-6 bg-card border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-teal-500/10 rounded-xl">
              <TrendingUp className="w-6 h-6 text-teal-600 dark:text-teal-400" />
            </div>
            <span className="text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-500/10 px-2.5 py-1 rounded-full">
              {yearly.thisYear.year}
            </span>
          </div>
          <p className="text-sm text-muted-foreground mb-1 font-medium">Paid This Year</p>
          <h3 className="text-2xl font-extrabold text-foreground tracking-tight">
            {formatAmount(yearly.thisYear.paid)}
          </h3>
          <div className="mt-4 pt-3 border-t border-border text-xs text-muted-foreground">
            {yearly.thisYear.installments} installments · Interest{" "}
            {formatAmount(yearly.thisYear.interest)}
          </div>
        </div>
      </HintCard>

      {/* Paid last year */}
      <HintCard
        hint={
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground">
              Total EMI paid last year ({yearly.lastYear.year})
            </p>
            <HintLine label="Installments" value={yearly.lastYear.installments} />
            <HintLine label="Interest" value={formatAmount(yearly.lastYear.interest)} />
            <HintLine label="Principal" value={formatAmount(yearly.lastYear.principal)} />
          </div>
        }
      >
        <div className="rounded-2xl shadow-xs p-5 sm:p-6 bg-card border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-slate-500/10 rounded-xl">
              <Calendar className="w-6 h-6 text-slate-600 dark:text-slate-400" />
            </div>
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-500/10 px-2.5 py-1 rounded-full">
              {yearly.lastYear.year}
            </span>
          </div>
          <p className="text-sm text-muted-foreground mb-1 font-medium">Paid Last Year</p>
          <h3 className="text-2xl font-extrabold text-foreground tracking-tight">
            {formatAmount(yearly.lastYear.paid)}
          </h3>
          <div className="mt-4 pt-3 border-t border-border text-xs text-muted-foreground">
            {yearly.lastYear.installments} installments · Interest{" "}
            {formatAmount(yearly.lastYear.interest)}
          </div>
        </div>
      </HintCard>

      {/* Active EMI count / portfolio size */}
      <HintCard
        hint={
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground">Portfolio overview</p>
            <HintLine label="Active EMIs" value={portfolio.activeCount} />
            <HintLine label="Total principal" value={formatAmount(portfolio.totalPrincipal)} />
            <HintLine label="Total payable" value={formatAmount(portfolio.totalPayable)} />
          </div>
        }
      >
        <div className="rounded-2xl shadow-xs p-5 sm:p-6 bg-card border border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-indigo-500/10 rounded-xl">
              <Receipt className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            </div>
            <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-500/10 px-2.5 py-1 rounded-full">
              Portfolio
            </span>
          </div>
          <p className="text-sm text-muted-foreground mb-1 font-medium">Active EMIs</p>
          <h3 className="text-2xl font-extrabold text-foreground tracking-tight">
            {portfolio.activeCount}
          </h3>
          <div className="mt-4 pt-3 border-t border-border text-xs text-muted-foreground">
            Borrowed {formatAmount(portfolio.totalPrincipal)}
          </div>
        </div>
      </HintCard>
    </div>
  );
}
