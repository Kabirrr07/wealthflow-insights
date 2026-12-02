import { useState, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useApp, type Transaction } from "@/lib/store";
import {
  Plus,
  Filter,
  ChevronDown,
  Search,
  ArrowUpDown,
  Trash2,
  Edit2,
  Calendar,
  Layers,
  ArrowUpRight,
  ArrowDownLeft,
  X,
  FileSpreadsheet,
  CheckCircle,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { TransactionTable } from "@/components/TransactionTable";
import { useConfirm } from "@/components/useConfirm";

export const Route = createFileRoute("/incomes")({
  head: () => ({
    meta: [
      { title: "Incomes & Debts — IncomeTracker Pro" },
      {
        name: "description",
        content:
          "Comprehensive transaction registry with multi-criteria filters, date periods, payment channels, sorting, batch operations and CSV export.",
      },
      { property: "og:title", content: "Incomes & Debts — IncomeTracker Pro" },
      {
        property: "og:description",
        content: "Filter, search, and manage all your income streams and records.",
      },
    ],
  }),
  component: IncomesPage,
});

type DatePeriod =
  "this_month" | "last_month" | "this_quarter" | "this_year" | "last_year" | "all_time" | "custom";
type SortOption = "date_desc" | "date_asc" | "amount_desc" | "amount_asc" | "title_asc";

function IncomesPage() {
  const { confirm, dialog: confirmDialog } = useConfirm();
  const {
    mode,
    transactions,
    categories,
    formatAmount,
    currency,
    setIsAddModalOpen,
    setEditingTransaction,
    deleteTransaction,
    getSettledAmount,
  } = useApp();

  const isIncome = mode === "income";

  // Filter state
  const [period, setPeriod] = useState<DatePeriod>("all_time");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedFlowType, setSelectedFlowType] = useState<string>("all");
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>("all");
  const [selectedSettlementStatus, setSelectedSettlementStatus] = useState<string>("all");
  const [minAmount, setMinAmount] = useState<string>("");
  const [maxAmount, setMaxAmount] = useState<string>("");
  const [sortBy, setSortBy] = useState<SortOption>("date_desc");

  // Filter transactions
  const filteredTransactions = useMemo(() => {
    let list = transactions.filter((t) => t.mode === mode);

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    // 1. Period filter
    if (period === "this_month") {
      list = list.filter((t) => {
        const d = new Date(t.date);
        return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
      });
    } else if (period === "last_month") {
      const lastMonthDate = new Date(currentYear, currentMonth - 1, 1);
      const lYear = lastMonthDate.getFullYear();
      const lMonth = lastMonthDate.getMonth();
      list = list.filter((t) => {
        const d = new Date(t.date);
        return d.getFullYear() === lYear && d.getMonth() === lMonth;
      });
    } else if (period === "this_year") {
      list = list.filter((t) => {
        const d = new Date(t.date);
        return d.getFullYear() === currentYear;
      });
    } else if (period === "last_year") {
      list = list.filter((t) => {
        const d = new Date(t.date);
        return d.getFullYear() === currentYear - 1;
      });
    } else if (period === "custom") {
      if (customStartDate) {
        list = list.filter((t) => t.date >= customStartDate);
      }
      if (customEndDate) {
        list = list.filter((t) => t.date <= customEndDate);
      }
    }

    // 2. Search query (title, notes, counterparty, category)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.notes && t.notes.toLowerCase().includes(q)) ||
          (t.counterparty && t.counterparty.toLowerCase().includes(q)) ||
          t.category.toLowerCase().includes(q),
      );
    }

    // 3. Category filter
    if (selectedCategory !== "all") {
      list = list.filter((t) => t.category === selectedCategory);
    }

    // 4. Flow type filter (received vs given)
    if (selectedFlowType !== "all") {
      list = list.filter((t) => t.flowType === selectedFlowType);
    }

    // 5. Sorting
    list = [...list].sort((a, b) => {
      if (sortBy === "date_desc") {
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      }
      if (sortBy === "date_asc") {
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      }
      if (sortBy === "amount_desc") {
        return b.amount - a.amount;
      }
      if (sortBy === "amount_asc") {
        return a.amount - b.amount;
      }
      return 0;
    });

    return list;
  }, [
    transactions,
    mode,
    period,
    customStartDate,
    customEndDate,
    searchQuery,
    selectedCategory,
    selectedFlowType,
    sortBy,
  ]);

  // Aggregate stats on filtered
  const totalFilteredAmount = useMemo(() => {
    return filteredTransactions.reduce((sum, t) => sum + t.amount, 0);
  }, [filteredTransactions]);

  const totalReceivedFiltered = useMemo(() => {
    return filteredTransactions
      .filter((t) => t.flowType === "received")
      .reduce((sum, t) => sum + t.amount, 0);
  }, [filteredTransactions]);

  const totalGivenFiltered = useMemo(() => {
    return filteredTransactions
      .filter((t) => t.flowType === "given")
      .reduce((sum, t) => sum + t.amount, 0);
  }, [filteredTransactions]);

  // Debt-mode settlement stats — split by flowType, never combined
  const borrowedSettled = useMemo(
    () =>
      filteredTransactions
        .filter((t) => t.flowType === "received")
        .reduce((s, t) => s + getSettledAmount(t.id), 0),
    [filteredTransactions, getSettledAmount],
  );
  const lentReceived = useMemo(
    () =>
      filteredTransactions
        .filter((t) => t.flowType === "given")
        .reduce((s, t) => s + getSettledAmount(t.id), 0),
    [filteredTransactions, getSettledAmount],
  );
  const totalBorrowedDue = Math.max(0, totalReceivedFiltered - borrowedSettled);
  const totalLentDue = Math.max(0, totalGivenFiltered - lentReceived);

  // Export filtered to CSV
  const exportToCSV = () => {
    if (filteredTransactions.length === 0) {
      toast.error("No transactions to export");
      return;
    }
    const headers = [
      "ID",
      "Title",
      "Amount",
      "Currency",
      "Date",
      "Category",
      "FlowType",
      "Counterparty",
      "Notes",
    ];
    const rows = filteredTransactions.map((t) => [
      t.id,
      `"${t.title.replace(/"/g, '""')}"`,
      t.amount,
      currency.code,
      t.date,
      `"${t.category}"`,
      t.flowType,
      `"${(t.counterparty || "").replace(/"/g, '""')}"`,
      `"${(t.notes || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `${mode}_transactions_${period}_${new Date().toISOString().split("T")[0]}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("CSV Export downloaded!");
  };

  // Category Color Map
  const categoryColorMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.name, c.color));
    return map;
  }, [categories]);

  const periods: { key: DatePeriod; label: string }[] = [
    { key: "this_month", label: "This Month" },
    { key: "last_month", label: "Last Month" },
    { key: "this_year", label: "This Year" },
    { key: "last_year", label: "Last Year" },
    { key: "all_time", label: "All Time" },
    { key: "custom", label: "Custom Range" },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header — compact on mobile */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground truncate">
            {isIncome ? "Incomes" : "Debts & Liabilities"}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 hidden sm:block">
            {isIncome
              ? "Browse, filter and audit all revenue entries."
              : "Track loans, lenders, borrowings and settlement status."}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={exportToCSV} className="text-xs h-9">
            <FileSpreadsheet className="w-4 h-4 mr-1.5 text-emerald-600" />
            <span className="sm:hidden">CSV</span>
            <span className="hidden sm:inline">Export CSV</span>
          </Button>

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
            <Plus className="w-4 h-4 mr-1" />
            <span className="hidden sm:inline">Add {isIncome ? "Income" : "Debt"}</span>
            <span className="sm:hidden">Add</span>
          </Button>
        </div>
      </div>

      {/* Date Period Filter Pills (horizontally scrollable on mobile) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {periods.map((p) => {
          const isActive = period === p.key;
          return (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-full transition-all border whitespace-nowrap shrink-0 ${
                isActive
                  ? isIncome
                    ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                    : "bg-rose-600 text-white border-rose-600 shadow-xs"
                  : "bg-card text-muted-foreground border-border hover:bg-muted/60 hover:text-foreground"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {/* Custom Range Picker Inputs if period === 'custom' */}
      {period === "custom" && (
        <div className="p-4 rounded-xl border border-border bg-muted/30 flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">From:</span>
            <Input
              type="date"
              className="w-40 h-8 text-xs"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">To:</span>
            <Input
              type="date"
              className="w-40 h-8 text-xs"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
            />
          </div>
          {(customStartDate || customEndDate) && (
            <button
              onClick={() => {
                setCustomStartDate("");
                setCustomEndDate("");
              }}
              className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Clear
            </button>
          )}
        </div>
      )}

      {/* Advanced Filters Toggle & Drawer */}
      <div>
        <button
          onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
          className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer select-none"
        >
          <Filter className="w-4 h-4 text-blue-600" />
          <span>Advanced Filters</span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              showAdvancedFilters ? "rotate-180" : ""
            }`}
          />
        </button>

        {showAdvancedFilters && (
          <div className="mt-3 p-4 rounded-xl border border-border bg-card shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 animate-in fade-in-50 duration-200">
            {/* Search Input */}
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                Search
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-muted-foreground" />
                <Input
                  placeholder="Search title, client, note..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-9 text-xs"
                />
              </div>
            </div>

            {/* Category Filter */}
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                Category
              </label>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories
                    .filter((c) => c.mode === mode || c.mode === "both")
                    .map((c) => (
                      <SelectItem key={c.id} value={c.name}>
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: c.color }}
                          />
                          <span>{c.name}</span>
                        </div>
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            {/* Nature / Flow type Filter */}
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                {isIncome ? "Flow Type" : "Debt Type"}
              </label>
              <Select value={selectedFlowType} onValueChange={setSelectedFlowType}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="All Flows" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Flows</SelectItem>
                  <SelectItem value="received">
                    {isIncome ? "Income Earned (Received)" : "I Borrowed (Liabilities)"}
                  </SelectItem>
                  <SelectItem value="given">
                    {isIncome ? "Income Disbursed (Given)" : "I Lent (Receivable)"}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Sort order */}
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                Sort Order
              </label>
              <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Sort By" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="date_desc">Date: Newest First</SelectItem>
                  <SelectItem value="date_asc">Date: Oldest First</SelectItem>
                  <SelectItem value="amount_desc">Amount: Highest First</SelectItem>
                  <SelectItem value="amount_asc">Amount: Lowest First</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}
      </div>

      {isIncome ? (
        /* Income — filtered total banner */
        <div className="rounded-2xl p-4 sm:p-5 border-l-4 shadow-xs transition-colors border-l-blue-600 bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Total Income (Filtered)
              </p>
              <h3 className="text-xl sm:text-3xl font-extrabold tracking-tight mt-0.5 truncate text-blue-950 dark:text-blue-100">
                {formatAmount(totalFilteredAmount)}
              </h3>
              <div className="flex items-center gap-2 text-[11px] sm:text-xs mt-1 text-muted-foreground">
                <span className="text-emerald-600 font-medium">
                  +{formatAmount(totalReceivedFiltered)}
                </span>
                {totalGivenFiltered > 0 && (
                  <span className="text-blue-600 font-medium">
                    -{formatAmount(totalGivenFiltered)}
                  </span>
                )}
              </div>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300">
              {filteredTransactions.length}
            </span>
          </div>
        </div>
      ) : (
        /* Debt — split Borrowed / Lent, Due highlighted, never combined */
        <div className="space-y-3">
          {/* Top: gross totals — never combined */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl p-4 bg-card border border-border shadow-xs flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                  Total Borrowed
                </p>
                <p className="text-xl font-extrabold text-foreground truncate">
                  {formatAmount(totalReceivedFiltered)}
                </p>
              </div>
              <div className="p-2 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 shrink-0">
                <ArrowDownLeft className="w-5 h-5" />
              </div>
            </div>
            <div className="rounded-2xl p-4 bg-card border border-border shadow-xs flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                  Total Lent
                </p>
                <p className="text-xl font-extrabold text-foreground truncate">
                  {formatAmount(totalGivenFiltered)}
                </p>
              </div>
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                <ArrowUpRight className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Borrowed breakdown — Due highlighted */}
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
            <p className="text-sm text-white/80 font-medium">Due amount to repay</p>
            <h3 className="text-3xl font-extrabold tracking-tight mt-1 drop-shadow-sm">
              {formatAmount(totalBorrowedDue)}
            </h3>
            <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-white/15">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-white/60 font-semibold">
                  Total Borrowed
                </p>
                <p className="text-sm font-bold">{formatAmount(totalReceivedFiltered)}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-white/60 font-semibold">
                  Paid
                </p>
                <p className="text-sm font-bold">{formatAmount(borrowedSettled)}</p>
              </div>
            </div>
          </div>

          {/* Lent breakdown — Due highlighted */}
          <div className="rounded-2xl shadow-md p-5 text-white relative overflow-hidden bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800">
            <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-white/10 rounded-full blur-2xl pointer-events-none" />
            <div className="flex items-start justify-between mb-3 relative">
              <div className="p-2.5 bg-white/20 backdrop-blur-md rounded-xl">
                <ArrowUpRight className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-semibold px-2 py-1 rounded-full bg-white/10 border border-white/15">
                I'm Owed
              </span>
            </div>
            <p className="text-sm text-white/80 font-medium">Due amount to collect</p>
            <h3 className="text-3xl font-extrabold tracking-tight mt-1 drop-shadow-sm">
              {formatAmount(totalLentDue)}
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
                <p className="text-sm font-bold">{formatAmount(totalGivenFiltered)}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Transactions Registry Table */}
      <div className="bg-card rounded-2xl shadow-xs border border-border overflow-hidden">
        <TransactionTable
          transactions={filteredTransactions}
          mode={mode}
          formatAmount={formatAmount}
          categoryColorMap={categoryColorMap}
          onEdit={(tx) => {
            setEditingTransaction(tx);
            setIsAddModalOpen(true);
          }}
          onDelete={async (id) => {
            const tx = transactions.find((t) => t.id === id);
            const ok = await confirm({
              title: "Delete this transaction?",
              description: `"${tx?.title ?? "This transaction"}" (${formatAmount(tx?.amount ?? 0)}) will be permanently removed along with any settlement log. This cannot be undone.`,
              confirmLabel: "Delete",
            });
            if (ok) {
              deleteTransaction(id);
              toast.success("Transaction deleted");
            }
          }}
          onOpenAddModal={() => {
            setEditingTransaction(null);
            setIsAddModalOpen(true);
          }}
        />
      </div>
      {confirmDialog}
    </div>
  );
}
