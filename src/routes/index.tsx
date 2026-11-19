import { useState, useMemo } from "react";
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
  Calendar,
  Building,
  Briefcase,
  Layers,
  Sparkles,
  PieChart,
  CheckCircle2,
  Clock,
  Target,
  Zap,
  ArrowUpDown,
  Filter,
  Eye,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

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
  }),
  component: DashboardPage,
});

export function DashboardPage() {
  const {
    mode,
    transactions,
    categories,
    formatAmount,
    currency,
    setIsAddModalOpen,
    setEditingTransaction,
    monthlyIncomeGoal,
    settleDebt,
  } = useApp();

  const isIncome = mode === "income";

  // Filter transactions by current mode
  const modeTx = useMemo(() => transactions.filter((t) => t.mode === mode), [transactions, mode]);

  // Current Month calculations
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth(); // 0 to 11

  // Last Month calculations
  const lastMonthDate = new Date(currentYear, currentMonth - 1, 1);
  const lastMonthYear = lastMonthDate.getFullYear();
  const lastMonth = lastMonthDate.getMonth();

  const isCurrentMonthTx = (txDateStr: string) => {
    const d = new Date(txDateStr);
    return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
  };

  const isLastMonthTx = (txDateStr: string) => {
    const d = new Date(txDateStr);
    return d.getFullYear() === lastMonthYear && d.getMonth() === lastMonth;
  };

  // Metrics for Income Mode
  const currentMonthReceived = useMemo(() => {
    return modeTx
      .filter((t) => isCurrentMonthTx(t.date) && t.flowType === "received")
      .reduce((sum, t) => sum + t.amount, 0);
  }, [modeTx]);

  const lastMonthReceived = useMemo(() => {
    return modeTx
      .filter((t) => isLastMonthTx(t.date) && t.flowType === "received")
      .reduce((sum, t) => sum + t.amount, 0);
  }, [modeTx]);

  const totalGivenAllTime = useMemo(() => {
    return modeTx.filter((t) => t.flowType === "given").reduce((sum, t) => sum + t.amount, 0);
  }, [modeTx]);

  const totalReceivedAllTime = useMemo(() => {
    return modeTx.filter((t) => t.flowType === "received").reduce((sum, t) => sum + t.amount, 0);
  }, [modeTx]);

  // MoM growth percentage
  const momGrowth = useMemo(() => {
    if (lastMonthReceived > 0) {
      return ((currentMonthReceived - lastMonthReceived) / lastMonthReceived) * 100;
    }
    return currentMonthReceived > 0 ? 100 : 0;
  }, [currentMonthReceived, lastMonthReceived]);

  // Income Goal Completion
  const goalProgress = Math.min(
    Math.round((currentMonthReceived / Math.max(monthlyIncomeGoal, 1)) * 100),
    100,
  );

  // Debt metrics if mode === "debt"
  const totalBorrowedOwed = useMemo(() => {
    return modeTx
      .filter((t) => t.flowType === "received" && !t.isSettled)
      .reduce((sum, t) => sum + t.amount, 0);
  }, [modeTx]);

  const totalLentReceivable = useMemo(() => {
    return modeTx
      .filter((t) => t.flowType === "given" && !t.isSettled)
      .reduce((sum, t) => sum + t.amount, 0);
  }, [modeTx]);

  const totalSettledDebt = useMemo(() => {
    return modeTx.filter((t) => t.isSettled).reduce((sum, t) => sum + t.amount, 0);
  }, [modeTx]);

  // Average ticket size
  const averageTicket = useMemo(() => {
    if (modeTx.length === 0) return 0;
    const total = modeTx.reduce((sum, t) => sum + t.amount, 0);
    return Math.round(total / modeTx.length);
  }, [modeTx]);

  // Dominant category
  const dominantCategory = useMemo(() => {
    const map = new Map<string, number>();
    modeTx.forEach((t) => {
      map.set(t.category, (map.get(t.category) || 0) + t.amount);
    });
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

  // Filter option on Dashboard recent list
  const [recentFilter, setRecentFilter] = useState<"all" | "received" | "given">("all");

  const recentTransactions = useMemo(() => {
    let list = [...modeTx];
    if (recentFilter !== "all") {
      list = list.filter((t) => t.flowType === recentFilter);
    }
    return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 6);
  }, [modeTx, recentFilter]);

  // Category map for quick color lookup
  const categoryColorMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.name, c.color));
    return map;
  }, [categories]);

  return (
    <div className="space-y-6">
      {/* Header section with Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span
              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                isIncome
                  ? "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                  : "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
              }`}
            >
              {isIncome ? "Income & Cashflow Mode" : "Debt & Liability Mode"}
            </span>
            <span className="text-xs text-muted-foreground">• Live Realtime</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            {isIncome ? "Income Dashboard" : "Debt Dashboard"}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {isIncome
              ? "Live overview of revenue streams, monthly growth, and liquidity velocity."
              : "Keep track of active liabilities, loans owed to you, and cleared balances."}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link to="/analytics">
            <Button variant="outline" size="sm" className="h-9 font-medium text-xs">
              <PieChart className="w-3.5 h-3.5 mr-1.5 text-blue-600" />
              Insights
            </Button>
          </Link>

          <Button
            onClick={() => {
              setEditingTransaction(null);
              setIsAddModalOpen(true);
            }}
            className={`shadow-sm font-semibold transition-all h-9 text-xs sm:text-sm ${
              isIncome
                ? "bg-blue-600 hover:bg-blue-700 text-white"
                : "bg-rose-600 hover:bg-rose-700 text-white"
            }`}
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Add {isIncome ? "Income" : "Debt"}
          </Button>
        </div>
      </div>

      {/* Main 3 Hero KPI Cards (Exact replica of original app styling + enhanced gradients & details) */}
      {isIncome ? (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {/* Current Month Card */}
          <div className="rounded-2xl shadow-md border-0 p-6 text-white bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 relative overflow-hidden group">
            <div className="absolute -right-6 -bottom-6 w-36 h-36 bg-white/10 rounded-full blur-2xl pointer-events-none group-hover:scale-125 transition-transform duration-500" />
            <div className="flex items-center justify-between mb-4">
              <div className="p-2.5 bg-white/20 backdrop-blur-md rounded-xl">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full text-blue-100 bg-blue-900/40 border border-white/15">
                Current Month
              </span>
            </div>
            <p className="text-sm mb-1 text-blue-100 font-medium">Total Income</p>
            <h3 className="text-3xl font-extrabold tracking-tight">
              {formatAmount(currentMonthReceived)}
            </h3>
            <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between text-xs text-blue-100">
              <span className="flex items-center gap-1 font-semibold">
                {momGrowth >= 0 ? "+" : ""}
                {momGrowth.toFixed(1)}% vs last month
              </span>
              <span>{now.toLocaleDateString("en-US", { month: "short", year: "numeric" })}</span>
            </div>
          </div>

          {/* Last Month Card */}
          <div className="rounded-2xl shadow-xs p-6 bg-card border border-border hover:border-border/80 transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2.5 bg-muted rounded-xl">
                <History className="w-6 h-6 text-muted-foreground" />
              </div>
              <span className="text-xs font-semibold text-muted-foreground bg-muted px-2.5 py-1 rounded-full">
                Last Month
              </span>
            </div>
            <p className="text-sm text-muted-foreground mb-1 font-medium">Total Income</p>
            <h3 className="text-3xl font-extrabold text-foreground tracking-tight">
              {formatAmount(lastMonthReceived)}
            </h3>
            <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
              <span>Previous period total</span>
              <span>
                {lastMonthDate.toLocaleDateString("en-US", { month: "short", year: "numeric" })}
              </span>
            </div>
          </div>

          {/* Total Income Given Card */}
          <div className="rounded-2xl shadow-xs p-6 bg-card border border-border hover:border-border/80 transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2.5 bg-purple-500/10 dark:bg-purple-950/40 rounded-xl">
                <Wallet className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
              <span className="text-xs font-semibold text-purple-700 dark:text-purple-300 bg-purple-500/10 px-2.5 py-1 rounded-full">
                Disbursed / Shared
              </span>
            </div>
            <p className="text-sm text-muted-foreground mb-1 font-medium">Total Income Given</p>
            <h3 className="text-3xl font-extrabold text-foreground tracking-tight">
              {formatAmount(totalGivenAllTime)}
            </h3>
            <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
              <span>All-time given out</span>
              <span className="font-semibold text-purple-600 dark:text-purple-400">
                {modeTx.filter((t) => t.flowType === "given").length} entries
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* Debt Mode 3 Hero Cards */
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {/* I Owe */}
          <div className="rounded-2xl shadow-md border-0 p-6 text-white bg-gradient-to-br from-rose-600 via-rose-700 to-rose-900 relative overflow-hidden group">
            <div className="absolute -right-6 -bottom-6 w-36 h-36 bg-white/10 rounded-full blur-2xl pointer-events-none group-hover:scale-125 transition-transform duration-500" />
            <div className="flex items-center justify-between mb-4">
              <div className="p-2.5 bg-white/20 backdrop-blur-md rounded-xl">
                <ArrowDownLeft className="w-6 h-6 text-white" />
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full text-rose-100 bg-rose-900/40 border border-white/15">
                Active Liabilities
              </span>
            </div>
            <p className="text-sm mb-1 text-rose-100 font-medium">I Owe (Borrowed)</p>
            <h3 className="text-3xl font-extrabold tracking-tight">
              {formatAmount(totalBorrowedOwed)}
            </h3>
            <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between text-xs text-rose-100">
              <span>Outstanding balance to repay</span>
              <span className="font-semibold">
                {modeTx.filter((t) => t.flowType === "received" && !t.isSettled).length} active
              </span>
            </div>
          </div>

          {/* I Lent */}
          <div className="rounded-2xl shadow-xs p-6 bg-card border border-border hover:border-border/80 transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2.5 bg-emerald-500/10 rounded-xl">
                <ArrowUpRight className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 px-2.5 py-1 rounded-full">
                Receivables
              </span>
            </div>
            <p className="text-sm text-muted-foreground mb-1 font-medium">I Lent (To Collect)</p>
            <h3 className="text-3xl font-extrabold text-foreground tracking-tight">
              {formatAmount(totalLentReceivable)}
            </h3>
            <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
              <span>Amounts others owe you</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                {modeTx.filter((t) => t.flowType === "given" && !t.isSettled).length} pending
              </span>
            </div>
          </div>

          {/* Settled Debts */}
          <div className="rounded-2xl shadow-xs p-6 bg-card border border-border hover:border-border/80 transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2.5 bg-blue-500/10 rounded-xl">
                <CheckCircle2 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <span className="text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-500/10 px-2.5 py-1 rounded-full">
                Resolved
              </span>
            </div>
            <p className="text-sm text-muted-foreground mb-1 font-medium">Settled Debts</p>
            <h3 className="text-3xl font-extrabold text-foreground tracking-tight">
              {formatAmount(totalSettledDebt)}
            </h3>
            <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
              <span>Cleared and completed</span>
              <span className="font-semibold text-blue-600 dark:text-blue-400">
                {modeTx.filter((t) => t.isSettled).length} cleared
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Cards Section: Interesting Insights & Intelligence */}
      <div className="grid gap-4 grid-cols-1 md:grid-cols-4">
        {/* All-time Earnings or Volume */}
        <div className="p-4 sm:p-5 rounded-2xl border border-border bg-card/60 backdrop-blur-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              {isIncome ? "All-Time Earned" : "Total Debt Volume"}
            </span>
            <p className="text-xl font-extrabold text-foreground">
              {isIncome
                ? formatAmount(totalReceivedAllTime)
                : formatAmount(totalBorrowedOwed + totalLentReceivable)}
            </p>
            <span className="text-[11px] text-muted-foreground block">
              Cumulative lifetime volume
            </span>
          </div>
          <div className="p-3 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
            <Coins className="w-5 h-5" />
          </div>
        </div>

        {/* Dominant Category Stream */}
        <div className="p-4 sm:p-5 rounded-2xl border border-border bg-card/60 backdrop-blur-xs flex items-center justify-between">
          <div className="space-y-1 max-w-[70%]">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              {isIncome ? "Top Revenue Stream" : "Main Liability Source"}
            </span>
            <p className="text-xl font-extrabold text-foreground truncate">
              {dominantCategory.name}
            </p>
            <span className="text-[11px] text-muted-foreground block truncate">
              {formatAmount(dominantCategory.amount)} generated
            </span>
          </div>
          <div className="p-3 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 shrink-0">
            <Briefcase className="w-5 h-5" />
          </div>
        </div>

        {/* Average Transaction Size */}
        <div className="p-4 sm:p-5 rounded-2xl border border-border bg-card/60 backdrop-blur-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Average Transaction
            </span>
            <p className="text-xl font-extrabold text-foreground">{formatAmount(averageTicket)}</p>
            <span className="text-[11px] text-muted-foreground block">
              Across {modeTx.length} recorded items
            </span>
          </div>
          <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
            <Zap className="w-5 h-5" />
          </div>
        </div>

        {/* Monthly Target Gauge (for income) or Net Position (for debt) */}
        {isIncome ? (
          <div className="p-4 sm:p-5 rounded-2xl border border-border bg-card/60 backdrop-blur-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Monthly Goal
              </span>
              <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                {goalProgress}%
              </span>
            </div>
            <div className="my-2">
              <div className="w-full bg-muted h-2 rounded-full overflow-hidden">
                <div
                  className="bg-blue-600 h-full rounded-full transition-all duration-500"
                  style={{ width: `${goalProgress}%` }}
                />
              </div>
            </div>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{formatAmount(currentMonthReceived)}</span>
              <span>Target: {formatAmount(monthlyIncomeGoal)}</span>
            </div>
          </div>
        ) : (
          <div className="p-4 sm:p-5 rounded-2xl border border-border bg-card/60 backdrop-blur-xs flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Net Position
              </span>
              <p
                className={`text-xl font-extrabold ${
                  totalLentReceivable >= totalBorrowedOwed
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {totalLentReceivable >= totalBorrowedOwed ? "+" : "-"}
                {formatAmount(Math.abs(totalLentReceivable - totalBorrowedOwed))}
              </p>
              <span className="text-[11px] text-muted-foreground block">
                {totalLentReceivable >= totalBorrowedOwed
                  ? "Surplus receivable"
                  : "Net liability exposure"}
              </span>
            </div>
            <div
              className={`p-3 rounded-xl shrink-0 ${
                totalLentReceivable >= totalBorrowedOwed
                  ? "bg-emerald-500/10 text-emerald-600"
                  : "bg-rose-500/10 text-rose-600"
              }`}
            >
              <Target className="w-5 h-5" />
            </div>
          </div>
        )}
      </div>

      {/* Recent Transactions List */}
      <div className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-foreground tracking-tight">
              Recent {isIncome ? "Incomes" : "Debts"}
            </h3>
            <p className="text-xs text-muted-foreground">
              Showing the latest logged activity with quick action controls
            </p>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2">
            {/* Quick Flow Filter */}
            <div className="flex items-center bg-muted/60 p-0.5 rounded-lg border border-border text-xs">
              <button
                onClick={() => setRecentFilter("all")}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  recentFilter === "all"
                    ? "bg-card text-foreground font-semibold shadow-xs"
                    : "text-muted-foreground"
                }`}
              >
                All
              </button>
              <button
                onClick={() => setRecentFilter("received")}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  recentFilter === "received"
                    ? "bg-card text-foreground font-semibold shadow-xs"
                    : "text-muted-foreground"
                }`}
              >
                {isIncome ? "Earned" : "Borrowed"}
              </button>
              <button
                onClick={() => setRecentFilter("given")}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  recentFilter === "given"
                    ? "bg-card text-foreground font-semibold shadow-xs"
                    : "text-muted-foreground"
                }`}
              >
                {isIncome ? "Given" : "Lent"}
              </button>
            </div>

            <Link
              to="/incomes"
              className="text-xs sm:text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 flex items-center group pl-2"
            >
              View All
              <ArrowRight className="w-3.5 h-3.5 ml-1 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>

        <div className="bg-card rounded-2xl shadow-xs border border-border overflow-hidden">
          {recentTransactions.length === 0 ? (
            <div className="p-12 text-center">
              <div className="inline-flex p-3 rounded-full bg-muted text-muted-foreground mb-3">
                <Wallet className="w-6 h-6" />
              </div>
              <p className="text-sm font-medium text-foreground">
                No transactions yet for this filter
              </p>
              <p className="text-xs text-muted-foreground mt-1 mb-4">
                Start tracking your cash flow by adding your first transaction.
              </p>
              <Button
                size="sm"
                onClick={() => {
                  setEditingTransaction(null);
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
            <div className="divide-y divide-border">
              {recentTransactions.map((tx) => {
                const catColor = categoryColorMap.get(tx.category) || "#3b82f6";
                return (
                  <div
                    key={tx.id}
                    className="p-4 sm:p-5 flex items-center justify-between hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-bold text-white shadow-xs"
                        style={{ backgroundColor: catColor }}
                      >
                        {tx.title.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-semibold text-foreground truncate max-w-[160px] sm:max-w-none">
                            {tx.title}
                          </h4>
                          {tx.isSettled && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                              Settled
                            </span>
                          )}
                          {tx.tags && tx.tags.length > 0 && (
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-muted text-muted-foreground hidden sm:inline">
                              #{tx.tags[0]}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5 flex-wrap">
                          <span className="font-medium text-foreground/80">{tx.category}</span>
                          <span>•</span>
                          <span>{tx.date}</span>
                          {tx.counterparty && (
                            <>
                              <span className="hidden sm:inline">•</span>
                              <span className="font-medium text-foreground/80 truncate max-w-[100px] sm:max-w-[140px] hidden sm:inline">
                                {tx.counterparty}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                      <div className="text-right">
                        <p
                          className={`text-sm sm:text-base font-bold ${
                            tx.flowType === "received"
                              ? isIncome
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                              : "text-blue-600 dark:text-blue-400"
                          }`}
                        >
                          {tx.flowType === "received" ? "+" : "-"}
                          {formatAmount(tx.amount)}
                        </p>
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wider hidden sm:block">
                          {tx.flowType === "received"
                            ? isIncome
                              ? "Received"
                              : "Borrowed"
                            : isIncome
                              ? "Given"
                              : "Lent"}
                        </p>
                      </div>

                      {mode === "debt" && (
                        <button
                          onClick={() => settleDebt(tx.id, !tx.isSettled)}
                          className={`hidden sm:inline-flex text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-colors ${
                            tx.isSettled
                              ? "border-border text-muted-foreground hover:bg-muted"
                              : "border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:border-emerald-800 dark:text-emerald-300"
                          }`}
                        >
                          {tx.isSettled ? "Reopen" : "Settle"}
                        </button>
                      )}

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingTransaction(tx);
                          setIsAddModalOpen(true);
                        }}
                        className="text-xs text-muted-foreground hover:text-foreground h-8 px-2 sm:px-2.5"
                      >
                        Edit
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
