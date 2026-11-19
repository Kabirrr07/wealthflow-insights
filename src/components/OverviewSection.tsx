import {
  Sparkles,
  Gem,
  Wallet,
  PiggyBank,
  CreditCard,
  ShoppingBag,
  ArrowUpRight,
  ArrowDownLeft,
  Coins,
} from "lucide-react";
import type { OverviewTotals } from "@/lib/analytics-utils";
import { HintCard, HintLine } from "@/components/HintCard";

interface OverviewSectionProps {
  totals: OverviewTotals;
  formatAmount: (n: number) => string;
}

const CARD_BASE =
  "p-4 sm:p-5 rounded-2xl border border-border bg-card/60 backdrop-blur-xs flex items-center justify-between";
const ICON_BASE = "p-2.5 rounded-xl shrink-0";

const COLOR_MAP: Record<string, { iconBg: string; accent: string }> = {
  emerald: {
    iconBg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    accent: "text-emerald-600 dark:text-emerald-400",
  },
  blue: {
    iconBg: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    accent: "text-blue-600 dark:text-blue-400",
  },
  violet: {
    iconBg: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
    accent: "text-violet-600 dark:text-violet-400",
  },
  teal: {
    iconBg: "bg-teal-500/10 text-teal-600 dark:text-teal-400",
    accent: "text-teal-600 dark:text-teal-400",
  },
  pink: {
    iconBg: "bg-pink-500/10 text-pink-600 dark:text-pink-400",
    accent: "text-pink-600 dark:text-pink-400",
  },
  rose: {
    iconBg: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
    accent: "text-rose-600 dark:text-rose-400",
  },
};

export function OverviewSection({ totals, formatAmount }: OverviewSectionProps) {
  const outflow = totals.monthlyEMI + totals.monthPurchaseTotal;
  return (
    <div className="space-y-3">
      <h3 className="text-lg font-bold text-foreground tracking-tight flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-amber-500" />
        Financial Overview — All Sections
      </h3>
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <HintCard
          hint={
            <div className="space-y-1.5">
              <p className="font-semibold text-foreground">Net Worth</p>
              <HintLine label="Formula" value="Wealth + Investments current value" />
              <HintLine label="Wealth" value={formatAmount(totals.totalWealth)} />
              <HintLine label="Investments" value={formatAmount(totals.totalInvestmentValue)} />
            </div>
          }
        >
          <OverviewCard
            label="Net Worth"
            value={formatAmount(totals.totalNetWorth)}
            sub="Wealth + Investments"
            icon={<Gem className="w-4 h-4" />}
            color="emerald"
          />
        </HintCard>
        <HintCard
          hint={
            <div className="space-y-1.5">
              <p className="font-semibold text-foreground">Total Wealth</p>
              <HintLine label="Formula" value="Σ of all wealth asset amounts" />
              <HintLine label="Assets" value={totals.wealthCount} />
            </div>
          }
        >
          <OverviewCard
            label="Wealth"
            value={formatAmount(totals.totalWealth)}
            sub={`${totals.wealthCount} assets`}
            icon={<Wallet className="w-4 h-4" />}
            color="blue"
          />
        </HintCard>
        <HintCard
          hint={
            <div className="space-y-1.5">
              <p className="font-semibold text-foreground">Investments current value</p>
              <HintLine label="Formula" value="Σ currentValue of holdings" />
              <HintLine label="Capital invested" value={formatAmount(totals.totalInvestedAll)} />
              <HintLine
                label="Gain / loss"
                value={formatAmount(totals.totalInvestmentValue - totals.totalInvestedAll)}
              />
            </div>
          }
        >
          <OverviewCard
            label="Investments"
            value={formatAmount(totals.totalInvestmentValue)}
            sub={`Invested ${formatAmount(totals.totalInvestedAll)}`}
            icon={<PiggyBank className="w-4 h-4" />}
            color="violet"
          />
        </HintCard>
        <HintCard
          hint={
            <div className="space-y-1.5">
              <p className="font-semibold text-foreground">EMI outflow this month</p>
              <HintLine label="Formula" value="Σ monthlyAmount of active EMIs" />
              <HintLine label="Active loans" value={totals.emisCount} />
              <p className="text-[11px] text-muted-foreground pt-1">
                Only EMIs whose start–end range covers the current month are counted.
              </p>
            </div>
          }
        >
          <OverviewCard
            label="Monthly EMI"
            value={formatAmount(totals.monthlyEMI)}
            sub={`${totals.emisCount} active loans`}
            icon={<CreditCard className="w-4 h-4" />}
            color="teal"
          />
        </HintCard>
        <HintCard
          hint={
            <div className="space-y-1.5">
              <p className="font-semibold text-foreground">One-time purchases this month</p>
              <HintLine label="Formula" value="Σ amount of purchases dated this month" />
              <HintLine label="Purchases" value={totals.monthPurchasesCount} />
            </div>
          }
        >
          <OverviewCard
            label="Purchases (Month)"
            value={formatAmount(totals.monthPurchaseTotal)}
            sub={`${totals.monthPurchasesCount} this month`}
            icon={<ShoppingBag className="w-4 h-4" />}
            color="pink"
          />
        </HintCard>
        <HintCard
          hint={
            <div className="space-y-1.5">
              <p className="font-semibold text-foreground">Income received this month</p>
              <HintLine
                label="Formula"
                value="Σ amount where flowType = received & dated this month"
              />
            </div>
          }
        >
          <OverviewCard
            label="Income (Month)"
            value={formatAmount(totals.incomeThisMonth)}
            sub="Received this month"
            icon={<ArrowUpRight className="w-4 h-4" />}
            color="blue"
          />
        </HintCard>
        <HintCard
          hint={
            <div className="space-y-1.5">
              <p className="font-semibold text-foreground">Monthly outflow</p>
              <HintLine label="Formula" value="Monthly EMI + Purchases (this month)" />
              <HintLine label="EMI" value={formatAmount(totals.monthlyEMI)} />
              <HintLine label="Purchases" value={formatAmount(totals.monthPurchaseTotal)} />
            </div>
          }
        >
          <OverviewCard
            label="Outflow (Month)"
            value={formatAmount(outflow)}
            sub="EMI + Purchases"
            icon={<ArrowDownLeft className="w-4 h-4" />}
            color="rose"
          />
        </HintCard>
        <HintCard
          hint={
            <div className="space-y-1.5">
              <p className="font-semibold text-foreground">Salary remaining</p>
              <HintLine label="Formula" value="Income (month) − EMI − Purchases" />
              <HintLine label="Income" value={formatAmount(totals.incomeThisMonth)} />
              <HintLine label="Outflow" value={formatAmount(outflow)} />
              <p className="text-[11px] text-muted-foreground pt-1">
                Negative means this month's commitments exceed your received income.
              </p>
            </div>
          }
        >
          <OverviewCard
            label="Salary Remaining"
            value={`${totals.remainingSalary >= 0 ? "+" : "-"}${formatAmount(Math.abs(totals.remainingSalary))}`}
            sub="After EMI & purchases"
            icon={<Coins className="w-4 h-4" />}
            color={totals.remainingSalary >= 0 ? "emerald" : "rose"}
          />
        </HintCard>
      </div>
    </div>
  );
}

export function OverviewCard({
  label,
  value,
  sub,
  icon,
  color,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  color: keyof typeof COLOR_MAP;
}) {
  const c = COLOR_MAP[color]!;
  return (
    <div className={CARD_BASE}>
      <div className="space-y-1 min-w-0">
        <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
          {label}
        </span>
        <p className="text-lg sm:text-xl font-extrabold text-foreground truncate">{value}</p>
        <span className="text-[11px] text-muted-foreground block truncate">{sub}</span>
      </div>
      <div className={`${ICON_BASE} ${c.iconBg}`}>{icon}</div>
    </div>
  );
}
