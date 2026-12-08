import { useState, useMemo, useCallback } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useApp } from "@/lib/store";
import {
  TrendingUp,
  History,
  Wallet,
  ArrowRight,
  Plus,
  Coins,
  ArrowUpRight,
  ArrowDownLeft,
  Sparkles,
  PieChart,
  CheckCircle2,
  Zap,
  Target,
  Briefcase,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { RecentByCategory } from "@/components/RecentByCategory";
import { AllTransactionsModal } from "@/components/AllTransactionsModal";
import { emojiFavicon } from "@/lib/emoji-favicon";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — IncomeTracker Pro" },
      {
        name: "description",
        content:
          "Supercharged financial control dashboard with live income metrics, monthly velocity, debt exposure and interactive insights.",
      },
      { property: "og:title", content: "Dashboard — IncomeTracker Pro" },
      {
        property: "og:description",
        content: "Live real-time financial tracking for incomes, cashflow, and liabilities.",
      },
    ],
    links: [...emojiFavicon("🏠")],
  }),
  component: DashboardPage,
});

function MiniStatCard({
  label,
  value,
  sub,
  icon: Icon,
  color,
  hint,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  hint?: string;
}) {
  return (
    <div
      title={hint}
      className="shrink-0 w-[150px] sm:w-[170px] p-4 rounded-2xl border border-border bg-card shadow-xs snap-start"
    >
      <div className="flex items-center justify-between mb-2.5">
        <div className={`p-1.5 rounded-lg ${color}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="text-lg font-extrabold text-foreground tracking-tight mt-0.5 truncate">
        {value}
      </p>
      {sub && <p className="text-[10px] text-muted-foreground mt-0.5 truncate">{sub}</p>}
    </div>
  );
}

export function DashboardPage() {
  const {
    mode,
    transactions,
    categories,
    formatAmount,
    currency,
    setIsAddModalOpen,
    setEditingTransaction,
    setDefaultFlowType,
    monthlyIncomeGoal,
    settleDebt,
    getSettledAmount,
  } = useApp();

  const isIncome = mode === "income";

  const modeTx = useMemo(() => transactions.filter((t) => t.mode === mode), [transactions, mode]);

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const lastMonthDate = new Date(currentYear, currentMonth - 1, 1);
  const lastMonthYear = lastMonthDate.getFullYear();
  const lastMonth = lastMonthDate.getMonth();

  const isCurrentMonthTx = useCallback(
    (txDateStr: string) => {
      const d = new Date(txDateStr);
      return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
    },
    [currentYear, currentMonth],
  );
  const isLastMonthTx = useCallback(
    (txDateStr: string) => {
      const d = new Date(txDateStr);
      return d.getFullYear() === lastMonthYear && d.getMonth() === lastMonth;
    },
    [lastMonthYear, lastMonth],
  );

  const currentMonthReceived = useMemo(
    () =>
      modeTx
        .filter((t) => isCurrentMonthTx(t.date) && t.flowType === "received")
        .reduce((sum, t) => sum + t.amount, 0),
    [modeTx],
  );
  const lastMonthReceived = useMemo(
    () =>
      modeTx
        .filter((t) => isLastMonthTx(t.date) && t.flowType === "received")
        .reduce((sum, t) => sum + t.amount, 0),
    [modeTx],
  );
  const totalGivenAllTime = useMemo(
    () => modeTx.filter((t) => t.flowType === "given").reduce((sum, t) => sum + t.amount, 0),
    [modeTx],
  );
  const totalReceivedAllTime = useMemo(
    () => modeTx.filter((t) => t.flowType === "received").reduce((sum, t) => sum + t.amount, 0),
    [modeTx],
  );

  const momGrowth = useMemo(() => {
    if (lastMonthReceived > 0)
      return ((currentMonthReceived - lastMonthReceived) / lastMonthReceived) * 100;
    return currentMonthReceived > 0 ? 100 : 0;
  }, [currentMonthReceived, lastMonthReceived]);

  const goalProgress = Math.min(
    Math.round((currentMonthReceived / Math.max(monthlyIncomeGoal, 1)) * 100),
    100,
  );

  // Net remaining debt = gross amount minus any logged payments, only for
  // records not fully settled. This is what you still owe / are still owed.
  const grossBorrowed = useMemo(
    () => modeTx.filter((t) => t.flowType === "received").reduce((sum, t) => sum + t.amount, 0),
    [modeTx],
  );
  const grossLent = useMemo(
    () => modeTx.filter((t) => t.flowType === "given").reduce((sum, t) => sum + t.amount, 0),
    [modeTx],
  );
  const borrowedSettled = useMemo(
    () =>
      modeTx
        .filter((t) => t.flowType === "received")
        .reduce((sum, t) => sum + getSettledAmount(t.id), 0),
    [modeTx, getSettledAmount],
  );
  const lentReceived = useMemo(
    () =>
      modeTx
        .filter((t) => t.flowType === "given")
        .reduce((sum, t) => sum + getSettledAmount(t.id), 0),
    [modeTx, getSettledAmount],
  );
  // Net remaining = gross − settled. What you still owe / are still owed.
  const totalBorrowedOwed = Math.max(0, grossBorrowed - borrowedSettled);
  const totalLentReceivable = Math.max(0, grossLent - lentReceived);

  const averageTicket = useMemo(() => {
    if (modeTx.length === 0) return 0;
    return Math.round(modeTx.reduce((sum, t) => sum + t.amount, 0) / modeTx.length);
  }, [modeTx]);

  const dominantCategory = useMemo(() => {
    const map = new Map<string, number>();
    modeTx.forEach((t) => map.set(t.category, (map.get(t.category) || 0) + t.amount));
    let topName = "None";
    let topVal = 0;
    map.forEach((val, key) => {
      if (val > topVal) {
        topVal = val;
        topName = key;
      }
    });
    return { name: topName, amount: topVal };
  }, [modeTx]);

  const [recentFilter, setRecentFilter] = useState<"all" | "received" | "given">("all");
  const [isAllModalOpen, setIsAllModalOpen] = useState(false);
  const recentTransactions = useMemo(() => {
    let list = [...modeTx];
    if (recentFilter !== "all") list = list.filter((t) => t.flowType === recentFilter);
    return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 8);
  }, [modeTx, recentFilter]);

  const categoryColorMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.name, c.color));
    return map;
  }, [categories]);

  // Hero values
  const heroValue = isIncome ? currentMonthReceived : totalBorrowedOwed;
  const heroLabel = isIncome ? "Income This Month" : "I Owe (Borrowed)";
  const heroSub = isIncome
    ? `${momGrowth >= 0 ? "+" : ""}${momGrowth.toFixed(1)}% vs last month`
    : `${modeTx.filter((t) => t.flowType === "received" && !t.isSettled).length} active liabilities`;

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Compact header */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span
              className={`text-[9px] sm:text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                isIncome
                  ? "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                  : "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
              }`}
            >
              {isIncome ? "Income Mode" : "Debt Mode"}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground truncate">
            {isIncome ? "Income Dashboard" : "Debt Dashboard"}
          </h2>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <Link to="/analytics">
            <Button variant="outline" size="sm" className="h-9 text-xs font-medium">
              <PieChart className="w-3.5 h-3.5 mr-1.5 text-blue-600" />
              <span className="hidden sm:inline">Insights</span>
              <span className="sm:hidden">Stats</span>
            </Button>
          </Link>
          <Button
            onClick={() => {
              setEditingTransaction(null);
              setDefaultFlowType("received");
              setIsAddModalOpen(true);
            }}
            className={`shadow-sm font-semibold h-9 text-xs sm:text-sm ${
              isIncome
                ? "bg-blue-600 hover:bg-blue-700 text-white"
                : "bg-rose-600 hover:bg-rose-700 text-white"
            }`}
          >
            <Plus className="w-4 h-4 mr-1" />
            <span className="hidden sm:inline">Add {isIncome ? "Income" : "Debt"}</span>
            <span className="sm:hidden">Add</span>
          </Button>
        </div>
      </div>

      {isIncome ? (
        /* Income hero — single prominent card */
        <div className="rounded-2xl shadow-md p-5 sm:p-6 text-white relative overflow-hidden bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800">
          <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-start justify-between mb-3 relative">
            <div className="p-2.5 bg-white/20 backdrop-blur-md rounded-xl">
              <TrendingUp className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/10 border border-white/15">
              Current Month
            </span>
          </div>
          <p className="text-sm text-white/80 font-medium">{heroLabel}</p>
          <h3 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">
            {formatAmount(heroValue)}
          </h3>
          <p className="text-xs sm:text-sm text-white/80 mt-2">{heroSub}</p>

          {/* Goal progress bar */}
          <div className="mt-4 pt-3 border-t border-white/15">
            <div className="flex items-center justify-between text-xs text-white/80 mb-1.5">
              <span>Monthly goal</span>
              <span className="font-bold">{goalProgress}%</span>
            </div>
            <div className="w-full bg-white/20 h-2 rounded-full overflow-hidden">
              <div
                className="h-full bg-white rounded-full transition-all duration-500"
                style={{ width: `${goalProgress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-white/70 mt-1.5">
              <span>{formatAmount(currentMonthReceived)}</span>
              <span>Target {formatAmount(monthlyIncomeGoal)}</span>
            </div>
          </div>
        </div>
      ) : (
        /* Debt mode — Borrowed is primary here; Lent links to its own page */
        <div className="space-y-3">
          {/* Top: gross totals — never combined */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl p-4 bg-card border border-border shadow-xs flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                  Total Borrowed
                </p>
                <p className="text-xl font-extrabold text-foreground truncate">
                  {formatAmount(grossBorrowed)}
                </p>
              </div>
              <div className="p-2 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 shrink-0">
                <ArrowDownLeft className="w-5 h-5" />
              </div>
            </div>
            <Link
              to="/lent"
              className="rounded-2xl p-4 bg-card border border-border shadow-xs flex items-center justify-between transition-colors hover:border-emerald-400 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20"
            >
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                  Total Lent →
                </p>
                <p className="text-xl font-extrabold text-foreground truncate">
                  {formatAmount(grossLent)}
                </p>
              </div>
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                <ArrowUpRight className="w-5 h-5" />
              </div>
            </Link>
          </div>

          {/* Borrowed breakdown — Remaining highlighted */}
          <div className="rounded-2xl shadow-md p-5 text-white relative overflow-hidden bg-gradient-to-br from-rose-600 via-rose-700 to-rose-900">
            <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none" />
            <div className="flex items-start justify-between mb-3 relative">
              <div className="p-2.5 bg-white/20 backdrop-blur-md rounded-xl">
                <ArrowDownLeft className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-semibold px-2 py-1 rounded-full bg-white/10 border border-white/15">
                I Owe
              </span>
            </div>
            <p className="text-sm text-white/80 font-medium">Remaining to repay</p>
            <h3 className="text-3xl font-extrabold tracking-tight mt-1 drop-shadow-sm">
              {formatAmount(totalBorrowedOwed)}
            </h3>
            <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-white/15">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-white/60 font-semibold">
                  Total Borrowed
                </p>
                <p className="text-sm font-bold">{formatAmount(grossBorrowed)}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-white/60 font-semibold">
                  Settled
                </p>
                <p className="text-sm font-bold">{formatAmount(borrowedSettled)}</p>
              </div>
            </div>
          </div>

          {/* Lent summary card — links to dedicated page */}
          <Link
            to="/lent"
            className="block rounded-2xl shadow-md p-5 text-white relative overflow-hidden bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 transition-transform active:scale-[0.99]"
          >
            <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none" />
            <div className="flex items-start justify-between mb-3 relative">
              <div className="p-2.5 bg-white/20 backdrop-blur-md rounded-xl">
                <ArrowUpRight className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-semibold px-2 py-1 rounded-full bg-white/10 border border-white/15">
                I'm Owed
              </span>
            </div>
            <p className="text-sm text-white/80 font-medium">Remaining to collect</p>
            <h3 className="text-3xl font-extrabold tracking-tight mt-1 drop-shadow-sm">
              {formatAmount(totalLentReceivable)}
            </h3>
            <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-white/15">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-white/60 font-semibold">
                  Received
                </p>
                <p className="text-sm font-bold">{formatAmount(lentReceived)}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-white/60 font-semibold">
                  Total Lent
                </p>
                <p className="text-sm font-bold">{formatAmount(grossLent)}</p>
              </div>
            </div>
          </Link>
        </div>
      )}

      {/* Horizontal scroll insight cards — snap carousel */}
      <div className="-mx-3 sm:mx-0">
        <div className="flex items-center justify-between px-3 sm:px-0 mb-2">
          <h3 className="text-sm font-bold text-foreground tracking-tight flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-blue-600" />
            Quick Insights
          </h3>
          <span className="text-[10px] text-muted-foreground">swipe →</span>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 px-3 sm:px-0 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {isIncome ? (
            <>
              <MiniStatCard
                label="Last Month"
                value={formatAmount(lastMonthReceived)}
                sub={lastMonthDate.toLocaleDateString("en-US", { month: "short", year: "numeric" })}
                icon={History}
                color="bg-muted text-muted-foreground"
                hint="Total income received during the previous calendar month"
              />
              <MiniStatCard
                label="All-Time Earned"
                value={formatAmount(totalReceivedAllTime)}
                sub="cumulative total"
                icon={Coins}
                color="bg-blue-500/10 text-blue-600 dark:text-blue-400"
                hint="Sum of every received income entry ever recorded"
              />
              <MiniStatCard
                label="Income Given"
                value={formatAmount(totalGivenAllTime)}
                sub={`${modeTx.filter((t) => t.flowType === "given").length} entries`}
                icon={ArrowUpRight}
                color="bg-purple-500/10 text-purple-600 dark:text-purple-400"
                hint="Amounts disbursed / shared out across all time"
              />
              <MiniStatCard
                label="Avg Transaction"
                value={formatAmount(averageTicket)}
                sub={`across ${modeTx.length} items`}
                icon={Zap}
                color="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                hint="Mean amount across all records in this mode"
              />
              <MiniStatCard
                label="Top Stream"
                value={dominantCategory.name}
                sub={formatAmount(dominantCategory.amount)}
                icon={Briefcase}
                color="bg-amber-500/10 text-amber-600 dark:text-amber-400"
                hint="The category contributing the most total amount"
              />
            </>
          ) : (
            <>
              <MiniStatCard
                label="Repaid"
                value={formatAmount(borrowedSettled)}
                sub={`${modeTx.filter((t) => t.flowType === "received" && t.isSettled).length} cleared`}
                icon={CheckCircle2}
                color="bg-blue-500/10 text-blue-600 dark:text-blue-400"
                hint="Total you have repaid on borrowed debts"
              />
              <MiniStatCard
                label="Received"
                value={formatAmount(lentReceived)}
                sub={`${modeTx.filter((t) => t.flowType === "given" && t.isSettled).length} collected`}
                icon={ArrowUpRight}
                color="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                hint="Total you have received back on money lent"
              />
              <MiniStatCard
                label="Net Position"
                value={`${totalLentReceivable >= totalBorrowedOwed ? "+" : "-"}${formatAmount(
                  Math.abs(totalLentReceivable - totalBorrowedOwed),
                )}`}
                sub={totalLentReceivable >= totalBorrowedOwed ? "surplus" : "exposure"}
                icon={Target}
                color={
                  totalLentReceivable >= totalBorrowedOwed
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                }
                hint="Lent receivable minus borrowed owed — your net balance"
              />
              <MiniStatCard
                label="Avg Debt"
                value={formatAmount(averageTicket)}
                sub={`across ${modeTx.length} items`}
                icon={Zap}
                color="bg-amber-500/10 text-amber-600 dark:text-amber-400"
                hint="Mean amount across all debt / liability records"
              />
              <MiniStatCard
                label="Main Source"
                value={dominantCategory.name}
                sub={formatAmount(dominantCategory.amount)}
                icon={Briefcase}
                color="bg-purple-500/10 text-purple-600 dark:text-purple-400"
                hint="The category contributing the most total liability"
              />
            </>
          )}
        </div>
      </div>

      {/* Recent Transactions List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-bold text-foreground tracking-tight">
              Recent {isIncome ? "Incomes" : "Debts"}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center bg-muted/60 p-0.5 rounded-lg border border-border text-xs">
              <button
                onClick={() => setRecentFilter("all")}
                className={`px-2 py-1 rounded-md transition-colors ${
                  recentFilter === "all"
                    ? "bg-card text-foreground font-semibold shadow-xs"
                    : "text-muted-foreground"
                }`}
              >
                All
              </button>
              <button
                onClick={() => setRecentFilter("received")}
                className={`px-2 py-1 rounded-md transition-colors ${
                  recentFilter === "received"
                    ? "bg-card text-foreground font-semibold shadow-xs"
                    : "text-muted-foreground"
                }`}
              >
                {isIncome ? "Earned" : "Owed"}
              </button>
              <button
                onClick={() => setRecentFilter("given")}
                className={`px-2 py-1 rounded-md transition-colors ${
                  recentFilter === "given"
                    ? "bg-card text-foreground font-semibold shadow-xs"
                    : "text-muted-foreground"
                }`}
              >
                {isIncome ? "Given" : "Lent"}
              </button>
            </div>
            <button
              onClick={() => setIsAllModalOpen(true)}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 flex items-center cursor-pointer transition-colors"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5 ml-0.5" />
            </button>
          </div>
        </div>

        <div className="bg-card rounded-2xl shadow-xs border border-border overflow-hidden">
          {recentTransactions.length === 0 ? (
            <div className="p-10 text-center">
              <div className="inline-flex p-3 rounded-full bg-muted text-muted-foreground mb-3">
                <Wallet className="w-6 h-6" />
              </div>
              <p className="text-sm font-medium text-foreground">No transactions yet</p>
              <p className="text-xs text-muted-foreground mt-1 mb-4">
                Start tracking your cash flow by adding your first entry.
              </p>
              <Button
                size="sm"
                onClick={() => {
                  setEditingTransaction(null);
                  setDefaultFlowType("received");
                  setIsAddModalOpen(true);
                }}
                className={
                  isIncome ? "bg-blue-600 text-white text-xs" : "bg-rose-600 text-white text-xs"
                }
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                Add {isIncome ? "Income" : "Debt"}
              </Button>
            </div>
          ) : (
            <RecentByCategory
              transactions={recentTransactions}
              mode={mode}
              formatAmount={formatAmount}
              categoryColorMap={categoryColorMap}
              onEdit={(tx) => {
                setEditingTransaction(tx);
                setIsAddModalOpen(true);
              }}
              onSettleDebt={settleDebt}
              getSettledAmount={getSettledAmount}
            />
          )}
        </div>
      </div>

      <AllTransactionsModal
        open={isAllModalOpen}
        onOpenChange={setIsAllModalOpen}
        transactions={modeTx}
        mode={mode}
        formatAmount={formatAmount}
        categoryColorMap={categoryColorMap}
        onEdit={(tx) => {
          setEditingTransaction(tx);
          setIsAddModalOpen(true);
        }}
        onSettleDebt={settleDebt}
        getSettledAmount={getSettledAmount}
      />
    </div>
  );
}
