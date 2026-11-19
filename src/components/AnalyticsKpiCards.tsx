import { HintCard, HintLine } from "@/components/HintCard";

interface AnalyticsKpiCardsProps {
  isIncome: boolean;
  totalAmount: number;
  filteredCount: number;
  periodLabel: string;
  averageMonthly: number;
  activeMonths: number;
  highestTx: { amount: number; label: string; key: string } | null;
  formatAmount: (n: number) => string;
}

export function AnalyticsKpiCards({
  isIncome,
  totalAmount,
  filteredCount,
  periodLabel,
  averageMonthly,
  activeMonths,
  highestTx,
  formatAmount,
}: AnalyticsKpiCardsProps) {
  return (
    <div className="grid gap-3 sm:gap-4 grid-cols-2 sm:grid-cols-3">
      <HintCard
        hint={
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground">
              Total {isIncome ? "Income" : "Debt"} for the selected period
            </p>
            <HintLine label="Period" value={periodLabel} />
            <HintLine label="Records matched" value={filteredCount} />
            <HintLine label="Formula" value="Σ amount of all filtered records" />
            <p className="text-[11px] text-muted-foreground pt-1">
              Reflects the active period + every advanced filter (search, flow, category, amount
              range, settlement).
            </p>
          </div>
        }
      >
        <div className="rounded-2xl shadow-xs border p-6 bg-blue-50/80 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900/50">
          <p className="text-sm font-medium mb-1 text-blue-600 dark:text-blue-400">
            Total {isIncome ? "Income" : "Debt"}
          </p>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-blue-950 dark:text-blue-100 tracking-tight">
            {formatAmount(totalAmount)}
          </h3>
          <p className="text-xs mt-1.5 text-blue-600/80 dark:text-blue-300">
            For selected period ({filteredCount} items)
          </p>
        </div>
      </HintCard>

      <HintCard
        hint={
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground">
              Average monthly {isIncome ? "income" : "debt"}
            </p>
            <HintLine label="Formula" value="Σ all-time amount ÷ active months" />
            <HintLine label="Active months" value={activeMonths} />
            <p className="text-[11px] text-muted-foreground pt-1">
              Uses every month that has at least one record — empty months are excluded so the
              average isn't dragged down.
            </p>
          </div>
        }
      >
        <div className="rounded-2xl shadow-xs border p-6 bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50">
          <p className="text-sm font-medium mb-1 text-emerald-600 dark:text-emerald-400">
            Average Monthly
          </p>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-emerald-950 dark:text-emerald-100 tracking-tight">
            {formatAmount(averageMonthly)}
          </h3>
          <p className="text-xs mt-1.5 text-emerald-600/80 dark:text-emerald-300">
            Based on active historical months
          </p>
        </div>
      </HintCard>

      <HintCard
        hint={
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground">Best single month</p>
            <p className="text-[11px] text-muted-foreground">
              The calendar month whose records add up to the highest total — not the largest
              individual transaction.
            </p>
            {highestTx ? (
              <>
                <HintLine label="Month" value={highestTx.label} />
                <HintLine label="Total that month" value={formatAmount(highestTx.amount)} />
                <HintLine label="Month key" value={highestTx.key} />
              </>
            ) : (
              <p className="text-[11px] text-muted-foreground">No records in the current filter.</p>
            )}
          </div>
        }
      >
        <div className="rounded-2xl shadow-xs border p-6 bg-purple-50/80 dark:bg-purple-950/30 border-purple-200 dark:border-purple-900/50">
          <p className="text-sm font-medium mb-1 text-purple-600 dark:text-purple-400">
            Highest {isIncome ? "Income" : "Debt"} Month
          </p>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-purple-950 dark:text-purple-100 tracking-tight">
            {highestTx ? formatAmount(highestTx.amount) : formatAmount(0)}
          </h3>
          <p className="text-xs mt-1.5 text-purple-600/80 dark:text-purple-300 truncate">
            {highestTx ? highestTx.label : "No data"}
          </p>
        </div>
      </HintCard>
    </div>
  );
}
