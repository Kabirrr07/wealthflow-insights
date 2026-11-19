import { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useApp } from "@/lib/store";
import { TransactionModal } from "@/components/TransactionModal";
import {
  Wallet,
  ArrowRightLeft,
  LayoutDashboard,
  List,
  PieChart,
  Settings,
  Plus,
  Coins,
  Sparkles,
  TrendingUp,
  PiggyBank,
  Gem,
  CreditCard,
  ShoppingBag,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const { mode, toggleMode, setIsAddModalOpen, setEditingTransaction, formatAmount } = useApp();
  const routerState = useRouterState();
  const currentPath = routerState.location.pathname;

  const isIncome = mode === "income";

  const navItems = [
    {
      to: "/",
      label: "Dashboard",
      icon: LayoutDashboard,
      active: currentPath === "/",
    },
    {
      to: "/incomes",
      label: isIncome ? "Incomes" : "Debts",
      icon: List,
      active: currentPath.startsWith("/incomes"),
    },
    {
      to: "/wealth",
      label: "Wealth",
      icon: Gem,
      active: currentPath.startsWith("/wealth"),
    },
    {
      to: "/investments",
      label: "Investments",
      icon: PiggyBank,
      active: currentPath.startsWith("/investments"),
    },
    {
      to: "/emis",
      label: "EMIs",
      icon: CreditCard,
      active: currentPath.startsWith("/emis"),
    },
    {
      to: "/purchases",
      label: "Purchases",
      icon: ShoppingBag,
      active: currentPath.startsWith("/purchases"),
    },
    {
      to: "/analytics",
      label: "Analytics",
      icon: PieChart,
      active: currentPath.startsWith("/analytics"),
    },
    {
      to: "/settings",
      label: "Settings",
      icon: Settings,
      active: currentPath.startsWith("/settings"),
    },
  ];

  return (
    <div className="flex flex-col h-screen bg-background md:flex-row overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-card border-r border-border shrink-0 select-none">
        {/* Brand */}
        <div className="p-6 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div
              className={`p-2.5 rounded-xl transition-all shadow-sm ${
                isIncome
                  ? "bg-blue-600 text-white group-hover:bg-blue-700"
                  : "bg-rose-600 text-white group-hover:bg-rose-700"
              }`}
            >
              <Wallet className="w-5 h-5 transition-transform group-hover:scale-110" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-foreground tracking-tight flex items-center gap-1.5">
                {isIncome ? "IncomeTracker" : "DebtTracker"}
              </h1>
              <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
                {isIncome ? "Cashflow Pro" : "Liability Tracker"}
              </span>
            </div>
          </Link>
        </div>

        {/* Switch Mode Button (as in the original app) */}
        <div className="px-4 mb-2">
          <button
            onClick={toggleMode}
            className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl transition-all border shadow-xs ${
              isIncome
                ? "bg-muted/70 text-foreground hover:bg-muted border-border hover:border-blue-400"
                : "bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 border-rose-300 dark:border-rose-800"
            }`}
          >
            <ArrowRightLeft className="w-4 h-4" />
            <span>Switch to {isIncome ? "Debt" : "Income"}</span>
          </button>
        </div>

        {/* Quick Add CTA */}
        <div className="px-4 mb-4">
          <Button
            onClick={() => {
              setEditingTransaction(null);
              setIsAddModalOpen(true);
            }}
            className={`w-full font-medium shadow-sm transition-all ${
              isIncome
                ? "bg-blue-600 hover:bg-blue-700 text-white"
                : "bg-rose-600 hover:bg-rose-700 text-white"
            }`}
          >
            <Plus className="w-4 h-4 mr-2" />
            Add {isIncome ? "Income" : "Debt"}
          </Button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 space-y-1.5 py-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  item.active
                    ? isIncome
                      ? "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 font-semibold shadow-xs"
                      : "text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${
                    item.active
                      ? isIncome
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-rose-600 dark:text-rose-400"
                      : "text-muted-foreground"
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Pro Insights Box in Sidebar */}
        <div className="p-4 m-3 rounded-xl border border-border bg-gradient-to-br from-card to-muted/40">
          <div className="flex items-center gap-2 mb-1.5">
            <Sparkles className="w-3.5 h-3.5 text-blue-500" />
            <span className="text-xs font-semibold text-foreground">Smart Insights</span>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            {isIncome
              ? "Track multiple streams: Salary, freelance, and recurring dividends with real-time analytics."
              : "Keep an eye on liabilities, net obligations, and settlements across all contacts."}
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto pb-24 md:pb-8 flex flex-col">
        {/* Top bar for mobile header */}
        <header className="md:hidden flex items-center justify-between px-4 py-3 border-b border-border bg-card sticky top-0 z-40">
          <div className="flex items-center gap-2.5">
            <div
              className={`p-2 rounded-lg text-white ${isIncome ? "bg-blue-600" : "bg-rose-600"}`}
            >
              <Wallet className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">
                {isIncome ? "IncomeTracker" : "DebtTracker"}
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleMode}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-border font-medium bg-muted/60 flex items-center gap-1.5"
            >
              <ArrowRightLeft className="w-3 h-3" />
              <span>{isIncome ? "Debt" : "Income"}</span>
            </button>
            <Button
              size="sm"
              onClick={() => {
                setEditingTransaction(null);
                setIsAddModalOpen(true);
              }}
              className={isIncome ? "bg-blue-600 text-white" : "bg-rose-600 text-white"}
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </header>

        {/* Page Content */}
        <div className="max-w-6xl w-full mx-auto p-4 md:p-8 flex-1">{children}</div>
      </main>

      {/* Mobile Bottom Navigation — horizontally scrollable to fit all sections */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex items-stretch min-w-max px-1 py-1.5 gap-0.5">
          <Link
            to="/"
            className={`flex flex-col items-center justify-center px-3 py-1 text-[10px] font-medium transition-colors rounded-lg ${
              currentPath === "/"
                ? isIncome
                  ? "text-blue-600"
                  : "text-rose-600"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <LayoutDashboard className="w-5 h-5 mb-0.5" />
            <span>Home</span>
          </Link>
          <Link
            to="/incomes"
            className={`flex flex-col items-center justify-center px-3 py-1 text-[10px] font-medium transition-colors rounded-lg ${
              currentPath.startsWith("/incomes")
                ? isIncome
                  ? "text-blue-600"
                  : "text-rose-600"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <List className="w-5 h-5 mb-0.5" />
            <span>{isIncome ? "Income" : "Debts"}</span>
          </Link>
          <Link
            to="/wealth"
            className={`flex flex-col items-center justify-center px-3 py-1 text-[10px] font-medium transition-colors rounded-lg ${
              currentPath.startsWith("/wealth")
                ? "text-emerald-600"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Gem className="w-5 h-5 mb-0.5" />
            <span>Wealth</span>
          </Link>
          <Link
            to="/investments"
            className={`flex flex-col items-center justify-center px-3 py-1 text-[10px] font-medium transition-colors rounded-lg ${
              currentPath.startsWith("/investments")
                ? "text-violet-600"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <PiggyBank className="w-5 h-5 mb-0.5" />
            <span>Invest</span>
          </Link>
          <Link
            to="/emis"
            className={`flex flex-col items-center justify-center px-3 py-1 text-[10px] font-medium transition-colors rounded-lg ${
              currentPath.startsWith("/emis")
                ? "text-teal-600"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <CreditCard className="w-5 h-5 mb-0.5" />
            <span>EMIs</span>
          </Link>
          <Link
            to="/purchases"
            className={`flex flex-col items-center justify-center px-3 py-1 text-[10px] font-medium transition-colors rounded-lg ${
              currentPath.startsWith("/purchases")
                ? "text-pink-600"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ShoppingBag className="w-5 h-5 mb-0.5" />
            <span>Buy</span>
          </Link>
          <Link
            to="/analytics"
            className={`flex flex-col items-center justify-center px-3 py-1 text-[10px] font-medium transition-colors rounded-lg ${
              currentPath.startsWith("/analytics")
                ? isIncome
                  ? "text-blue-600"
                  : "text-rose-600"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <PieChart className="w-5 h-5 mb-0.5" />
            <span>Insights</span>
          </Link>
          <Link
            to="/settings"
            className={`flex flex-col items-center justify-center px-3 py-1 text-[10px] font-medium transition-colors rounded-lg ${
              currentPath.startsWith("/settings")
                ? isIncome
                  ? "text-blue-600"
                  : "text-rose-600"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Settings className="w-5 h-5 mb-0.5" />
            <span>Settings</span>
          </Link>
        </div>
      </nav>

      {/* Global Add/Edit Modal */}
      <TransactionModal />
    </div>
  );
}
