import { useState, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useApp } from "@/lib/store";
import {
  Plus,
  Filter,
  ChevronDown,
  Search,
  FileSpreadsheet,
  ArrowUpRight,
  X,
  HandCoins,
  CheckCircle2,
  Target,
  Zap,
  Briefcase,
  Sparkles,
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
import { emojiFavicon } from "@/lib/emoji-favicon";

export const Route = createFileRoute("/lent")({
  head: () => ({
    meta: [
      { title: "Lent & Receivables — IncomeTracker Pro" },
      {
        name: "description",
        content:
          "Track money you have lent to others, record repayments received, and monitor outstanding receivables.",
      },
      { property: "og:title", content: "Lent & Receivables — IncomeTracker Pro" },
      {
        property: "og:description",
        content: "Track loans you gave out and the repayments you have collected.",
      },
    ],
    links: [...emojiFavicon("🤝")],
  }),
  component: LentPage,
});

type DatePeriod =
  "this_month" | "last_month" | "this_quarter" | "this_year" | "last_year" | "all_time" | "custom";
type SortOption = "date_desc" | "date_asc" | "amount_desc" | "amount_asc";

function LentPage() {
  const { confirm, dialog: confirmDialog } = useConfirm();
  const {
    transactions,
    categories,
    formatAmount,
    currency,
    setIsAddModalOpen,
    setEditingTransaction,
    deleteTransaction,
    getSettledAmount,
    setDefaultFlowType,
  } = useApp();

  // Lent = debt mode + flowType "given"
  const lentTx = useMemo(
    () => transactions.filter((t) => t.mode === "debt" && t.flowType === "given"),
    [transactions],
  );

  const [period, setPeriod] = useState<DatePeriod>("all_time");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSettlementStatus, setSelectedSettlementStatus] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortOption>("date_desc");

  const filteredTransactions = useMemo(() => {
    let list = [...lentTx];
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    if (period === "this_month") {
      list = list.filter((t) => {
        const d = new Date(t.date);
        return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
      });
    } else if (period === "last_month") {
      const lm = new Date(currentYear, currentMonth - 1, 1);
      list = list.filter((t) => {
        const d = new Date(t.date);
        return d.getFullYear() === lm.getFullYear() && d.getMonth() === lm.getMonth();
      });
    } else if (period === "this_year") {
      list = list.filter((t) => new Date(t.date).getFullYear() === currentYear);
    } else if (period === "last_year") {
      list = list.filter((t) => new Date(t.date).getFullYear() === currentYear - 1);
    } else if (period === "custom") {
      if (customStartDate) list = list.filter((t) => t.date >= customStartDate);
      if (customEndDate) list = list.filter((t) => t.date <= customEndDate);
    }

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

    if (selectedSettlementStatus !== "all") {
      if (selectedSettlementStatus === "settled") list = list.filter((t) => t.isSettled);
      if (selectedSettlementStatus === "unsettled") list = list.filter((t) => !t.isSettled);
    }

    list = [...list].sort((a, b) => {
      if (sortBy === "date_desc") return new Date(b.date).getTime() - new Date(a.date).getTime();
      if (sortBy === "date_asc") return new Date(a.date).getTime() - new Date(b.date).getTime();
      if (sortBy === "amount_desc") return b.amount - a.amount;
      if (sortBy === "amount_asc") return a.amount - b.amount;
      return 0;
    });
    return list;
  }, [
    lentTx,
    period,
    customStartDate,
    customEndDate,
    searchQuery,
    selectedSettlementStatus,
    sortBy,
  ]);

  const totalLent = useMemo(
    () => filteredTransactions.reduce((s, t) => s + t.amount, 0),
    [filteredTransactions],
  );
  const totalReceived = useMemo(
    () => filteredTransactions.reduce((s, t) => s + getSettledAmount(t.id), 0),
    [filteredTransactions, getSettledAmount],
  );
  const totalDue = Math.max(0, totalLent - totalReceived);

  const categoryColorMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.name, c.color));
    return map;
  }, [categories]);

  const exportToCSV = () => {
    if (filteredTransactions.length === 0) {
      toast.error("No lent records to export");
      return;
    }
    const headers = ["ID", "Title", "Amount", "Currency", "Date", "Borrower", "Notes"];
    const rows = filteredTransactions.map((t) => [
      t.id,
      `"${t.title.replace(/"/g, '""')}"`,
      t.amount,
      currency.code,
      t.date,
      `"${(t.counterparty || "").replace(/"/g, '""')}"`,
      `"${(t.notes || "").replace(/"/g, '""')}"`,
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `lent_records_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("CSV Export downloaded!");
  };

  const openAddLent = () => {
    setEditingTransaction(null);
    setDefaultFlowType("given");
    setIsAddModalOpen(true);
  };

  const periods: { key: DatePeriod; label: string }[] = [
    { key: "this_month", label: "This Month" },
    { key: "last_month", label: "Last Month" },
    { key: "this_year", label: "This Year" },
    { key: "last_year", label: "Last Year" },
    { key: "all_time", label: "All Time" },
    { key: "custom", label: "Custom Range" },
  ];

  const activeCount = filteredTransactions.filter((t) => !t.isSettled).length;
  const collectedCount = filteredTransactions.filter((t) => t.isSettled).length;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground truncate">
            Lent & Receivables
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 hidden sm:block">
            Money you lent out. Track repayments received and what's still outstanding.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={exportToCSV} className="text-xs h-9">
            <FileSpreadsheet className="w-4 h-4 mr-1.5 text-emerald-600" />
            <span className="sm:hidden">CSV</span>
            <span className="hidden sm:inline">Export CSV</span>
          </Button>
          <Button
            onClick={openAddLent}
            className="shadow-sm font-semibold transition-all h-9 text-xs sm:text-sm bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <Plus className="w-4 h-4 mr-1" />
            <span className="hidden sm:inline">Add Lent</span>
            <span className="sm:hidden">Add</span>
          </Button>
        </div>
      </div>

      {/* Period pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {periods.map((p) => {
          const isActive = period === p.key;
          return (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-full transition-all border whitespace-nowrap shrink-0 ${
                isActive
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                  : "bg-card text-muted-foreground border-border hover:bg-muted/60 hover:text-foreground"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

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

      {/* Advanced filters */}
      <div>
        <button
          onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
          className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer select-none"
        >
          <Filter className="w-4 h-4 text-emerald-600" />
          <span>Advanced Filters</span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              showAdvancedFilters ? "rotate-180" : ""
            }`}
          />
        </button>
        {showAdvancedFilters && (
          <div className="mt-3 p-4 rounded-xl border border-border bg-card shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 animate-in fade-in-50 duration-200">
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                Search
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-muted-foreground" />
                <Input
                  placeholder="Search borrower, note..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-9 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                Status
              </label>
              <Select value={selectedSettlementStatus} onValueChange={setSelectedSettlementStatus}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Records</SelectItem>
                  <SelectItem value="unsettled">Outstanding Only</SelectItem>
                  <SelectItem value="settled">Collected Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                Sort Order
              </label>
              <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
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

      {/* Summary cards */}
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl p-4 bg-card border border-border shadow-xs flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                Total Lent
              </p>
              <p className="text-xl font-extrabold text-foreground truncate">
                {formatAmount(totalLent)}
              </p>
            </div>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </div>
          <div className="rounded-2xl p-4 bg-card border border-border shadow-xs flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                Received Back
              </p>
              <p className="text-xl font-extrabold text-foreground truncate">
                {formatAmount(totalReceived)}
              </p>
            </div>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
              <HandCoins className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Due highlighted */}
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
          <p className="text-sm text-white/80 font-medium">Remaining to collect</p>
          <h3 className="text-3xl font-extrabold tracking-tight mt-1 drop-shadow-sm">
            {formatAmount(totalDue)}
          </h3>
          <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-white/15">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-white/60 font-semibold">
                Received
              </p>
              <p className="text-sm font-bold">{formatAmount(totalReceived)}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-white/60 font-semibold">
                Total Lent
              </p>
              <p className="text-sm font-bold">{formatAmount(totalLent)}</p>
            </div>
          </div>
        </div>

        {/* Mini insight cards */}
        <div className="flex gap-3 overflow-x-auto pb-2 -mx-3 sm:mx-0 px-3 sm:px-0 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="shrink-0 w-[150px] sm:w-[170px] p-4 rounded-2xl border border-border bg-card shadow-xs snap-start">
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mb-2.5 inline-flex">
              <Target className="w-4 h-4" />
            </div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Outstanding
            </p>
            <p className="text-lg font-extrabold text-foreground truncate">{activeCount}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">active loans</p>
          </div>
          <div className="shrink-0 w-[150px] sm:w-[170px] p-4 rounded-2xl border border-border bg-card shadow-xs snap-start">
            <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 mb-2.5 inline-flex">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Collected
            </p>
            <p className="text-lg font-extrabold text-foreground truncate">{collectedCount}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">fully repaid</p>
          </div>
          <div className="shrink-0 w-[150px] sm:w-[170px] p-4 rounded-2xl border border-border bg-card shadow-xs snap-start">
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 mb-2.5 inline-flex">
              <Zap className="w-4 h-4" />
            </div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Avg Loan
            </p>
            <p className="text-lg font-extrabold text-foreground truncate">
              {formatAmount(
                filteredTransactions.length ? totalLent / filteredTransactions.length : 0,
              )}
            </p>
            <p className="text-[10px] text-muted-foreground mt-0.5">per record</p>
          </div>
        </div>
      </div>

      {/* Records table */}
      <div className="bg-card rounded-2xl shadow-xs border border-border overflow-hidden">
        <TransactionTable
          transactions={filteredTransactions}
          mode="debt"
          formatAmount={formatAmount}
          categoryColorMap={categoryColorMap}
          onEdit={(tx) => {
            setEditingTransaction(tx);
            setIsAddModalOpen(true);
          }}
          onDelete={async (id) => {
            const tx = transactions.find((t) => t.id === id);
            const ok = await confirm({
              title: "Delete this lent record?",
              description: `"${tx?.title ?? "This record"}" (${formatAmount(tx?.amount ?? 0)}) will be permanently removed along with any repayment log. This cannot be undone.`,
              confirmLabel: "Delete",
            });
            if (ok) {
              deleteTransaction(id);
              toast.success("Lent record deleted");
            }
          }}
          onOpenAddModal={openAddLent}
        />
      </div>
      {confirmDialog}
    </div>
  );
}
