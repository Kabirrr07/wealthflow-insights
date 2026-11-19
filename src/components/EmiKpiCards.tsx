import { HintCard, HintLine } from "@/components/HintCard";
import { Receipt, PiggyBank, TrendingDown, Wallet } from "lucide-react";

interface EmiKpiCardsProps {
  now: Date;
  monthlyEMITotal: number;
  emisCount: number;
  totalPaid: number;
  totalRemaining: number;
  remainingAfterEMI: number;
  incomeThisMonth: number;
  formatAmount: (n: number) => string;
}

export function EmiKpiCards({
  now,
  monthlyEMITotal,
  emisCount,
  totalPaid,
  totalRemaining,
  remainingAfterEMI,
  incomeThisMonth,
  formatAmount,
}: EmiKpiCardsProps) {
  const monthLabel = now.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  return (
    <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
      <HintCard
        showChip={false}
        hint={
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground">Monthly EMI Outflow</p>
            <HintLine label="Month" value={monthLabel} />
            <HintLine label="Formula" value="Σ monthlyAmount of EMIs active this month" />
            <HintLine label="Active EMIs" value={emisCount} />
            <p className="text-[11px] text-muted-foreground pt-1">
              An EMI counts only if today falls within its start → end date range.
            </p>
          </div>
        }
      >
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
            <span>{monthLabel}</span>
            <span className="font-semibold">{emisCount} active</span>
          </div>
        </div>
      </HintCard>

      <HintCard
        hint={
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground">Total paid so far</p>
            <HintLine label="Formula" value="Σ (elapsed months × monthlyAmount) for each EMI" />
            <HintLine label="Includes" value="All EMIs, capped at each loan's tenure" />
          </div>
        }
      >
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
      </HintCard>

      <HintCard
        hint={
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground">Remaining to pay</p>
            <HintLine label="Formula" value="Σ (total payable − paid) for each EMI" />
            <HintLine label="Total payable" value="tenure × monthlyAmount" />
          </div>
        }
      >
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
      </HintCard>

      <HintCard
        hint={
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground">Salary after EMI this month</p>
            <HintLine label="Formula" value="Income (month) − Monthly EMI outflow" />
            <HintLine label="Income" value={formatAmount(incomeThisMonth)} />
            <HintLine label="EMI" value={formatAmount(monthlyEMITotal)} />
            <p className="text-[11px] text-muted-foreground pt-1">
              Income comes from received income entries dated {monthLabel}.
            </p>
          </div>
        }
      >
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
      </HintCard>
    </div>
  );
}
