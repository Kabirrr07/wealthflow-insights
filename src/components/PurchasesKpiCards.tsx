import { HintCard, HintLine } from "@/components/HintCard";
import { ShoppingBag, Receipt, TrendingDown, Wallet } from "lucide-react";

interface PurchasesKpiCardsProps {
  now: Date;
  thisMonthSpent: number;
  thisMonthCount: number;
  totalSpent: number;
  totalCount: number;
  largestPurchase: { name: string; amount: number; date: string } | null;
  remainingAfterPurchases: number;
  incomeThisMonth: number;
  formatAmount: (n: number) => string;
}

export function PurchasesKpiCards({
  now,
  thisMonthSpent,
  thisMonthCount,
  totalSpent,
  totalCount,
  largestPurchase,
  remainingAfterPurchases,
  incomeThisMonth,
  formatAmount,
}: PurchasesKpiCardsProps) {
  const monthLabel = now.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  return (
    <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
      <HintCard
        showChip={false}
        hint={
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground">Spent this month</p>
            <HintLine label="Month" value={monthLabel} />
            <HintLine label="Formula" value="Σ amount of purchases dated this month" />
            <HintLine label="Purchases" value={thisMonthCount} />
          </div>
        }
      >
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
            <span>{thisMonthCount} purchases</span>
            <span>{monthLabel}</span>
          </div>
        </div>
      </HintCard>

      <HintCard
        hint={
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground">Total spent all-time</p>
            <HintLine label="Formula" value="Σ amount of every purchase ever logged" />
            <HintLine label="Purchases" value={totalCount} />
          </div>
        }
      >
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
            {totalCount} one-time purchases
          </div>
        </div>
      </HintCard>

      <HintCard
        hint={
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground">Largest single purchase</p>
            {largestPurchase ? (
              <>
                <HintLine label="Name" value={largestPurchase.name} />
                <HintLine label="Amount" value={formatAmount(largestPurchase.amount)} />
                <HintLine label="Date" value={largestPurchase.date} />
              </>
            ) : (
              <p className="text-[11px] text-muted-foreground">No purchases logged yet.</p>
            )}
          </div>
        }
      >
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
      </HintCard>

      <HintCard
        hint={
          <div className="space-y-1.5">
            <p className="font-semibold text-foreground">Salary after purchases this month</p>
            <HintLine label="Formula" value="Income (month) − Purchases (month)" />
            <HintLine label="Income" value={formatAmount(incomeThisMonth)} />
            <HintLine label="Spent" value={formatAmount(thisMonthSpent)} />
            <p className="text-[11px] text-muted-foreground pt-1">
              Income is received income entries dated {monthLabel}.
            </p>
          </div>
        }
      >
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
      </HintCard>
    </div>
  );
}
