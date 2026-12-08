import { ReactNode, useState, useMemo, useCallback } from "react";
import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useApp } from "@/lib/store";
import { TransactionModal } from "@/components/TransactionModal";
import { ContactModalProvider } from "@/components/ContactModalProvider";
import { CategoryModalProvider } from "@/components/CategoryModalProvider";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Wallet,
  ArrowRightLeft,
  LayoutDashboard,
  List,
  PieChart,
  Settings,
  Plus,
  Sparkles,
  PiggyBank,
  Gem,
  CreditCard,
  ShoppingBag,
  Users,
  MoreHorizontal,
  ChevronRight,
  HandCoins,
  ClipboardList,
  Receipt,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface AppShellProps {
  children: ReactNode;
}

interface NavItem {
  to: string;
  label: string;
  shortLabel?: string;
  icon: LucideIcon;
  active: boolean;
  group: "primary" | "more";
  color?: string;
}

export const AppShell = ({ children }: AppShellProps) => {
  const { mode, toggleMode, setIsAddModalOpen, setEditingTransaction, setDefaultFlowType } =
    useApp();
  const routerState = useRouterState();
  const currentPath = routerState.location.pathname;
  const navigate = useNavigate();
  const [moreOpen, setMoreOpen] = useState(false);

  const isIncome = mode === "income";

  const navItems: NavItem[] = useMemo(
    () => [
      {
        to: "/",
        label: "Home",
        icon: LayoutDashboard,
        active: currentPath === "/",
        group: "primary",
      },
      {
        to: "/incomes",
        label: isIncome ? "Incomes" : "Borrowed",
        shortLabel: isIncome ? "Income" : "Borrow",
        icon: List,
        active: currentPath.startsWith("/incomes"),
        group: "primary",
        color: isIncome ? "text-blue-600 dark:text-blue-400" : "text-rose-600 dark:text-rose-400",
      },
      {
        to: "/lent",
        label: "Lent",
        shortLabel: "Lent",
        icon: HandCoins,
        active: currentPath.startsWith("/lent"),
        group: isIncome ? "more" : "primary",
        color: "text-emerald-600 dark:text-emerald-400",
      },
      {
        to: "/transactions",
        label: "Transactions",
        shortLabel: "All Txns",
        icon: ClipboardList,
        active: currentPath.startsWith("/transactions"),
        group: "primary",
        color: "text-amber-600 dark:text-amber-400",
      },
      {
        to: "/analytics",
        label: "Insights",
        shortLabel: "Stats",
        icon: PieChart,
        active: currentPath.startsWith("/analytics"),
        group: "more",
        color: "text-amber-600 dark:text-amber-400",
      },
      {
        to: "/wealth",
        label: "Wealth",
        icon: Gem,
        active: currentPath.startsWith("/wealth"),
        group: "more",
        color: "text-emerald-600 dark:text-emerald-400",
      },
      {
        to: "/contacts",
        label: "Contacts",
        shortLabel: "People",
        icon: Users,
        active: currentPath.startsWith("/contacts"),
        group: "more",
        color: "text-violet-600 dark:text-violet-400",
      },
      {
        to: "/investments",
        label: "Investments",
        shortLabel: "Invest",
        icon: PiggyBank,
        active: currentPath.startsWith("/investments"),
        group: "more",
        color: "text-violet-600 dark:text-violet-400",
      },
      {
        to: "/emis",
        label: "EMIs",
        icon: CreditCard,
        active: currentPath.startsWith("/emis"),
        group: "more",
        color: "text-teal-600 dark:text-teal-400",
      },
      {
        to: "/income-after-emi",
        label: "Income After EMI",
        shortLabel: "After EMI",
        icon: Wallet,
        active: currentPath.startsWith("/income-after-emi"),
        group: "more",
        color: "text-blue-600 dark:text-blue-400",
      },
      {
        to: "/purchases",
        label: "Purchases",
        shortLabel: "Buys",
        icon: ShoppingBag,
        active: currentPath.startsWith("/purchases"),
        group: "more",
        color: "text-pink-600 dark:text-pink-400",
      },
      {
        to: "/expenses",
        label: "Expenses",
        shortLabel: "Expenses",
        icon: Receipt,
        active: currentPath.startsWith("/expenses"),
        group: "more",
        color: "text-orange-600 dark:text-orange-400",
      },
      {
        to: "/settings",
        label: "Settings",
        icon: Settings,
        active: currentPath.startsWith("/settings"),
        group: "more",
        color: "text-slate-500 dark:text-slate-400",
      },
    ],
    [currentPath, isIncome],
  );

  const primaryItems = useMemo(() => navItems.filter((n) => n.group === "primary"), [navItems]);
  const moreItems = useMemo(() => navItems.filter((n) => n.group === "more"), [navItems]);
  const anyMoreActive = useMemo(() => moreItems.some((n) => n.active), [moreItems]);

  const go = useCallback(
    (to: string) => {
      setMoreOpen(false);
      navigate({ to });
    },
    [navigate],
  );

  const openAdd = useCallback(() => {
    setEditingTransaction(null);
    setDefaultFlowType(mode === "income" ? "received" : "received");
    setIsAddModalOpen(true);
  }, [setEditingTransaction, setIsAddModalOpen, setDefaultFlowType, mode]);

  const accentColor = isIncome ? "bg-blue-600" : "bg-rose-600";
  const accentText = isIncome
    ? "text-blue-600 dark:text-blue-400"
    : "text-rose-600 dark:text-rose-400";

  return (
    <ContactModalProvider>
      <CategoryModalProvider>
        <div className="flex flex-col h-screen bg-background md:flex-row overflow-hidden">
          {/* Desktop Sidebar */}
          <aside className="hidden md:flex flex-col w-64 bg-card border-r border-border shrink-0 select-none">
            <div className="p-6 flex items-center justify-between">
              <Link to="/" className="flex items-center gap-3 group">
                <div
                  className={`p-2.5 rounded-xl transition-all shadow-sm ${accentColor} text-white group-hover:opacity-90`}
                >
                  <Wallet className="w-5 h-5 transition-transform group-hover:scale-110" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-foreground tracking-tight">
                    {isIncome ? "IncomeTracker" : "DebtTracker"}
                  </h1>
                  <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
                    {isIncome ? "Cashflow Pro" : "Liability Tracker"}
                  </span>
                </div>
              </Link>
            </div>

            <div className="px-4 mb-2">
              <button
                onClick={toggleMode}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl transition-all border shadow-xs bg-muted/70 text-foreground hover:bg-muted border-border hover:border-blue-400"
              >
                <ArrowRightLeft className="w-4 h-4" />
                <span>Switch to {isIncome ? "Debt" : "Income"}</span>
              </button>
            </div>

            <div className="px-4 mb-4">
              <Button
                onClick={openAdd}
                className={`w-full font-medium shadow-sm transition-all ${accentColor} hover:opacity-90 text-white`}
              >
                <Plus className="w-4 h-4 mr-2" />
                Add {isIncome ? "Income" : "Debt"}
              </Button>
            </div>

            <nav className="flex-1 px-3 space-y-1.5 py-2 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      item.active
                        ? `${accentText} bg-blue-50 dark:bg-blue-950/60 font-semibold shadow-xs`
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 ${item.active ? accentText : "text-muted-foreground"}`}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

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
          <main className="flex-1 overflow-y-auto flex flex-col overscroll-contain">
            {/* Mobile header — compact, single row */}
            <header className="md:hidden sticky top-0 z-40 bg-card/95 backdrop-blur-md border-b border-border">
              <div className="flex items-center justify-between px-4 py-2.5">
                <Link to="/" className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-lg text-white ${accentColor}`}>
                    <Wallet className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-bold text-foreground">
                    {isIncome ? "Income" : "Debt"}Tracker
                  </span>
                </Link>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={toggleMode}
                    className="text-[11px] px-2 py-1.5 rounded-lg border border-border font-medium bg-muted/50 flex items-center gap-1 active:scale-95 transition-transform"
                    aria-label="Switch mode"
                  >
                    <ArrowRightLeft className="w-3 h-3" />
                    <span>{isIncome ? "Debt" : "Income"}</span>
                  </button>
                  <button
                    onClick={openAdd}
                    className={`p-2 rounded-lg text-white shadow-xs ${accentColor} active:scale-95 transition-transform`}
                    aria-label="Add transaction"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </header>

            {/* Page Content — tighter mobile padding with bottom-nav clearance */}
            <div
              key={currentPath}
              className="max-w-6xl w-full mx-auto p-3 sm:p-4 md:p-8 flex-1 pb-36 md:pb-10 scroll-pb-36 route-enter"
            >
              {children}
              <footer className="mt-8 pt-5 border-t border-border/60 flex flex-col items-center gap-1 text-center">
                <p className="text-[11px] text-muted-foreground">
                  Built by{" "}
                  <a
                    href="https://kingraj.nelify.app/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-red-500 hover:text-red-600 transition-colors underline decoration-red-500/40 underline-offset-2"
                  >
                    King
                  </a>
                </p>
              </footer>
            </div>
          </main>

          {/* Mobile Bottom Nav — 3 primary + More (clean, fast) */}
          <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-md border-t border-border z-50 pb-[env(safe-area-inset-bottom)]">
            <div className="flex items-stretch h-14 max-w-md mx-auto">
              {primaryItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors active:scale-95 ${
                      item.active ? (item.color ?? accentText) : "text-muted-foreground"
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span className="leading-tight">{item.shortLabel ?? item.label}</span>
                  </Link>
                );
              })}

              {/* More button */}
              <button
                onClick={() => setMoreOpen(true)}
                className={`flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors active:scale-95 ${
                  anyMoreActive ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"
                }`}
              >
                <MoreHorizontal className="w-5 h-5 shrink-0" />
                <span className="leading-tight">More</span>
              </button>
            </div>
          </nav>

          {/* More sheet — secondary sections */}
          <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
            <SheetContent side="bottom" className="rounded-t-2xl p-5 pb-8">
              <SheetHeader className="text-left mb-3">
                <SheetTitle className="text-base">More Sections</SheetTitle>
                <SheetDescription className="text-xs">
                  Wealth, investments, EMIs, purchases, expenses and settings
                </SheetDescription>
              </SheetHeader>
              <div className="grid grid-cols-2 gap-2.5">
                {moreItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.to}
                      onClick={() => go(item.to)}
                      className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-colors active:scale-[0.98] ${
                        item.active
                          ? "border-amber-300 bg-amber-50/60 dark:bg-amber-950/30"
                          : "border-border bg-card hover:bg-muted/50"
                      }`}
                    >
                      <div className={`p-2 rounded-lg bg-muted/60 ${item.color ?? ""}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {item.label}
                        </p>
                        <p className="text-[10px] text-muted-foreground">Open section</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                    </button>
                  );
                })}
              </div>
            </SheetContent>
          </Sheet>

          {/* Global Add/Edit Modal */}
          <TransactionModal />
        </div>
      </CategoryModalProvider>
    </ContactModalProvider>
  );
};
