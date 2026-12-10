import { useState, useMemo, useCallback } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useApp } from "@/lib/store";
import {
  Plus,
  Filter,
  ChevronDown,
  Search,
  FileSpreadsheet,
  X,
  CheckCircle2,
  Zap,
  TrendingUp,
  Layers,
  ArrowDownLeft,
  ArrowUpRight,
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
import { SettlementDialog } from "@/components/SettlementDialog";
import { useConfirm } from "@/components/useConfirm";
import { FlowToggle } from "@/components/FlowToggle";
import { toast } from "sonner";
import { emojiFavicon } from "@/lib/emoji-favicon";
import {
  TxCard,
  TYPE_META,
  classifyTx,
  modeAndFlowForType,
  type TxTypeKey,
} from "@/components/TxCard";

export const Route = createFileRoute("/transactions")({
  head: () => ({
    meta: [
      { title: "All Transactions — IncomeTracker Pro" },
      {
        name: "description",
        content:
          "Browse every income, borrowed, lent, and given transaction in one unified color-coded ledger.",
      },
      { property: "og:title", content: "All Transactions — IncomeTracker Pro" },
      {
        property: "og:description",
        content: "Unified ledger of every transaction with type-based color coding and filters.",
      },
    ],
    links: [...emojiFavicon("📋")],
  }),
  component: TransactionsPage,
});

type SortOption = "date_desc" | "date_asc" | "amount_desc" | "amount_asc";
type DatePeriod = "this_month" | "last_month" | "this_year" | "last_year" | "all_time" | "custom";

function TransactionsPage() {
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
    setMode,
  } = useApp();

  const [typeFilter, setTypeFilter] = useState<TxTypeKey>("all");
  const [period, setPeriod] = useState<DatePeriod>("all_time");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [settlementFilter, setSettlementFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortOption>("date_desc");
  const [flowFilter, setFlowFilter] = useState<"all" | "in" | "out">("all");
  const [settleTarget, setSettleTarget] = useState<(typeof transactions)[number] | null>(null);

  const categoryColorMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.name, c.color));
    return map;
  }, [categories]);

  const allTx = useMemo(
    () => transactions.map((tx) => ({ tx, typeKey: classifyTx(tx) })),
    [transactions],
  );

  const filtered = useMemo(() => {
    let list = [...allTx];
    const now = new Date();
    const cy = now.getFullYear();
    const cm = now.getMonth();

    if (period === "this_month") {
      list = list.filter(
        ({ tx }) => new Date(tx.date).getFullYear() === cy && new Date(tx.date).getMonth() === cm,
      );
    } else if (period === "last_month") {
      const lm = new Date(cy, cm - 1, 1);
      list = list.filter(
        ({ tx }) =>
          new Date(tx.date).getFullYear() === lm.getFullYear() &&
          new Date(tx.date).getMonth() === lm.getMonth(),
      );
    } else if (period === "this_year") {
      list = list.filter(({ tx }) => new Date(tx.date).getFullYear() === cy);
    } else if (period === "last_year") {
      list = list.filter(({ tx }) => new Date(tx.date).getFullYear() === cy - 1);
    } else if (period === "custom") {
      if (customStartDate) list = list.filter(({ tx }) => tx.date >= customStartDate);
      if (customEndDate) list = list.filter(({ tx }) => tx.date <= customEndDate);
    }

    if (typeFilter !== "all") list = list.filter((r) => r.typeKey === typeFilter);

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        ({ tx }) =>
          tx.title.toLowerCase().includes(q) ||
          (tx.notes && tx.notes.toLowerCase().includes(q)) ||
          (tx.counterparty && tx.counterparty.toLowerCase().includes(q)) ||
          tx.category.toLowerCase().includes(q),
      );
    }

    if (settlementFilter !== "all") {
      if (settlementFilter === "settled") list = list.filter(({ tx }) => tx.isSettled);
      if (settlementFilter === "unsettled") list = list.filter(({ tx }) => !tx.isSettled);
    }

    if (flowFilter === "in") list = list.filter(({ tx }) => tx.flowType === "received");
    if (flowFilter === "out") list = list.filter(({ tx }) => tx.flowType === "given");

    return [...list].sort((a, b) => {
      if (sortBy === "date_desc")
        return new Date(b.tx.date).getTime() - new Date(a.tx.date).getTime();
      if (sortBy === "date_asc")
        return new Date(a.tx.date).getTime() - new Date(b.tx.date).getTime();
      if (sortBy === "amount_desc") return b.tx.amount - a.tx.amount;
      if (sortBy === "amount_asc") return a.tx.amount - b.tx.amount;
      return 0;
    });
  }, [
    allTx,
    period,
    customStartDate,
    customEndDate,
    typeFilter,
    searchQuery,
    settlementFilter,
    flowFilter,
    sortBy,
  ]);

  const countByType = useMemo(() => {
    const c: Record<Exclude<TxTypeKey, "all">, number> = {
      income_received: 0,
      income_given: 0,
      debt_borrowed: 0,
      debt_lent: 0,
    };
    allTx.forEach((r) => {
      c[r.typeKey] = (c[r.typeKey] ?? 0) + 1;
    });
    return c;
  }, [allTx]);

  const flowTotals = useMemo(() => {
    const inAmt = allTx
      .filter((r) => r.tx.flowType === "received")
      .reduce((s, r) => s + r.tx.amount, 0);
    const outAmt = allTx
      .filter((r) => r.tx.flowType === "given")
      .reduce((s, r) => s + r.tx.amount, 0);
    return { inAmt, outAmt };
  }, [allTx]);

  const sumByType = useMemo(() => {
    const s: Record<Exclude<TxTypeKey, "all">, number> = {
      income_received: 0,
      income_given: 0,
      debt_borrowed: 0,
      debt_lent: 0,
    };
    filtered.forEach((r) => {
      s[r.typeKey] = (s[r.typeKey] ?? 0) + r.tx.amount;
    });
    return s;
  }, [filtered]);

  const netFlow = useMemo(() => {
    const inAmt = (sumByType.income_received ?? 0) + (sumByType.debt_borrowed ?? 0);
    const outAmt = (sumByType.income_given ?? 0) + (sumByType.debt_lent ?? 0);
    return inAmt - outAmt;
  }, [sumByType]);

  const totalSettledForDebts = useMemo(
    () =>
      filtered
        .filter((r) => r.typeKey === "debt_borrowed" || r.typeKey === "debt_lent")
        .reduce((s, r) => s + getSettledAmount(r.tx.id), 0),
    [filtered, getSettledAmount],
  );

  const exportToCSV = useCallback(() => {
    if (filtered.length === 0) {
      toast.error("No transactions to export");
      return;
    }
    const headers = [
      "ID",
      "Type",
      "Title",
      "Amount",
      "Currency",
      "Date",
      "Category",
      "Counterparty",
      "Payment Method",
      "Notes",
      "Settled",
    ];
    const rows = filtered.map(({ tx, typeKey }) => [
      tx.id,
      TYPE_META[typeKey].label,
      `"${tx.title.replace(/"/g, '""')}"`,
      tx.amount,
      currency.code,
      tx.date,
      `"${tx.category.replace(/"/g, '""')}"`,
      `"${(tx.counterparty || "").replace(/"/g, '""')}"`,
      `"${(tx.paymentMethod || "").replace(/"/g, '""')}"`,
      `"${(tx.notes || "").replace(/"/g, '""')}"`,
      tx.isSettled ? "Yes" : "No",
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const link = document.createElement("a");
    link.href = encodeURI(csvContent);
    link.download = `transactions_${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("CSV exported!");
  }, [filtered, currency.code]);

  const openAdd = useCallback(
    (typeKey: Exclude<TxTypeKey, "all">) => {
      setEditingTransaction(null);
      const { mode, flowType } = modeAndFlowForType(typeKey);
      setMode(mode);
      setDefaultFlowType(flowType);
      setIsAddModalOpen(true);
    },
    [setEditingTransaction, setMode, setDefaultFlowType, setIsAddModalOpen],
  );

  const periods: { key: DatePeriod; label: string }[] = [
    { key: "this_month", label: "This Month" },
    { key: "last_month", label: "Last Month" },
    { key: "this_year", label: "This Year" },
    { key: "last_year", label: "Last Year" },
    { key: "all_time", label: "All Time" },
    { key: "custom", label: "Custom" },
  ];

  const typePills: { key: TxTypeKey; label: string; count: number }[] = [
    { key: "all", label: "All", count: allTx.length },
    ...(["income_received", "income_given", "debt_borrowed", "debt_lent"] as const).map((k) => ({
      key: k as TxTypeKey,
      label: TYPE_META[k].label,
      count: countByType[k] ?? 0,
    })),
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
              Unified Ledger
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground truncate">
            All Transactions
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 hidden sm:block">
            Every income, borrowed, lent, and given record — color-coded by type.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={exportToCSV} className="text-xs h-9">
            <FileSpreadsheet className="w-4 h-4 mr-1.5 text-amber-600" />
            <span className="sm:hidden">CSV</span>
            <span className="hidden sm:inline">Export</span>
          </Button>
          <Button
            onClick={() => openAdd("income_received")}
            className="shadow-sm font-semibold transition-all h-9 text-xs sm:text-sm bg-amber-600 hover:bg-amber-700 text-white"
          >
            <Plus className="w-4 h-4 mr-1" />
            <span className="hidden sm:inline">Add Transaction</span>
            <span className="sm:hidden">Add</span>
          </Button>
        </div>
      </div>

      {/* Net flow hero */}
      <div className="rounded-2xl shadow-md p-5 sm:p-6 text-white relative overflow-hidden bg-gradient-to-br from-amber-600 via-amber-700 to-orange-800">
        <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="flex items-start justify-between mb-3 relative">
          <div className="p-2.5 bg-white/20 backdrop-blur-md rounded-xl">
            <TrendingUp className="w-6 h-6" />
          </div>
          <span className="text-[10px] font-semibold px-2 py-1 rounded-full bg-white/10 border border-white/15">
            Net Flow
          </span>
        </div>
        <p className="text-sm text-white/80 font-medium">Inflows − Outflows</p>
        <h3 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">
          {netFlow >= 0 ? "+" : "−"}
          {formatAmount(Math.abs(netFlow))}
        </h3>
        <div className="grid grid-cols-4 gap-2 mt-4 pt-3 border-t border-white/15">
          {(["income_received", "income_given", "debt_borrowed", "debt_lent"] as const).map((k) => (
            <div key={k}>
              <p className="text-[9px] sm:text-[10px] uppercase tracking-wider text-white/60 font-semibold truncate">
                {TYPE_META[k].short}
              </p>
              <p className="text-xs sm:text-sm font-bold truncate">
                {formatAmount(sumByType[k] ?? 0)}
              </p>
            </div>
          ))}
        </div>
      </div>

      <FlowToggle
        flowFilter={flowFilter}
        setFlowFilter={setFlowFilter}
        allCount={allTx.length}
        inAmount={flowTotals.inAmt}
        outAmount={flowTotals.outAmt}
        formatAmount={formatAmount}
      />

      {/* Type pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {typePills.map((p) => {
          const isActive = typeFilter === p.key;
          const meta = p.key === "all" ? null : TYPE_META[p.key as Exclude<TxTypeKey, "all">];
          return (
            <button
              key={p.key}
              onClick={() => setTypeFilter(p.key)}
              className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-full transition-all border whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                isActive
                  ? "bg-amber-600 text-white border-amber-600 shadow-xs"
                  : "bg-card text-muted-foreground border-border hover:bg-muted/60 hover:text-foreground"
              }`}
            >
              {meta && (
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: meta.accent }}
                />
              )}
              {p.label}
              <span
                className={`text-[10px] px-1.5 py-0 rounded-full ${
                  isActive ? "bg-white/20" : "bg-muted text-muted-foreground"
                }`}
              >
                {p.count}
              </span>
            </button>
          );
        })}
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
                  ? "bg-foreground text-background border-foreground shadow-xs"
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
          <Filter className="w-4 h-4 text-amber-600" />
          <span>Advanced Filters</span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${showAdvancedFilters ? "rotate-180" : ""}`}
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
                  placeholder="Search title, note, person…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-9 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
                Settlement Status
              </label>
              <Select value={settlementFilter} onValueChange={setSettlementFilter}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Records</SelectItem>
                  <SelectItem value="unsettled">Outstanding Only</SelectItem>
                  <SelectItem value="settled">Settled Only</SelectItem>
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

      {/* KPI cards — color-coded per type */}
      <div className="flex gap-3 overflow-x-auto pb-2 -mx-3 sm:mx-0 px-3 sm:px-0 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {(["income_received", "income_given", "debt_borrowed", "debt_lent"] as const).map((k) => {
          const meta = TYPE_META[k];
          const count = filtered.filter((r) => r.typeKey === k).length;
          if (count === 0 && typeFilter !== "all" && typeFilter !== k) return null;
          return (
            <div
              key={k}
              className="shrink-0 w-[150px] sm:w-[170px] p-4 rounded-2xl border border-border bg-card shadow-xs snap-start"
            >
              <div className={`p-1.5 rounded-lg ${meta.chip} mb-2.5 inline-flex`}>
                <meta.icon className="w-4 h-4" />
              </div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {meta.label}
              </p>
              <p className={`text-lg font-extrabold ${meta.text} truncate`}>
                {meta.sign}
                {formatAmount(sumByType[k] ?? 0)}
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{count} records</p>
            </div>
          );
        })}
        <div className="shrink-0 w-[150px] sm:w-[170px] p-4 rounded-2xl border border-border bg-card shadow-xs snap-start">
          <div className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 mb-2.5 inline-flex">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Settled
          </p>
          <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 truncate">
            {formatAmount(totalSettledForDebts)}
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">debt payments</p>
        </div>
        <div className="shrink-0 w-[150px] sm:w-[170px] p-4 rounded-2xl border border-border bg-card shadow-xs snap-start">
          <div className="p-1.5 rounded-lg bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 mb-2.5 inline-flex">
            <Zap className="w-4 h-4" />
          </div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Avg Ticket
          </p>
          <p className="text-lg font-extrabold text-foreground truncate">
            {formatAmount(
              filtered.length ? filtered.reduce((s, r) => s + r.tx.amount, 0) / filtered.length : 0,
            )}
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">per record</p>
        </div>
      </div>

      {/* Results count + reset */}
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">{filtered.length}</span> transaction
          {filtered.length !== 1 ? "s" : ""}
          {typeFilter !== "all" && (
            <>
              {" "}
              · filtered by{" "}
              <span className="font-semibold text-foreground">
                {TYPE_META[typeFilter as Exclude<TxTypeKey, "all">].label}
              </span>
            </>
          )}
        </p>
        {(typeFilter !== "all" ||
          period !== "all_time" ||
          searchQuery ||
          settlementFilter !== "all" ||
          sortBy !== "date_desc") && (
          <button
            onClick={() => {
              setTypeFilter("all");
              setPeriod("all_time");
              setSearchQuery("");
              setSettlementFilter("all");
              setSortBy("date_desc");
              setCustomStartDate("");
              setCustomEndDate("");
            }}
            className="text-xs font-semibold text-amber-600 hover:text-amber-700 dark:text-amber-400 flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" /> Reset
          </button>
        )}
      </div>

      {/* Transaction list */}
      {filtered.length === 0 ? (
        <div className="bg-card rounded-2xl shadow-xs border border-border p-12 sm:p-16 text-center text-muted-foreground">
          <div className="inline-flex p-3 rounded-full bg-muted text-muted-foreground mb-3">
            <Layers className="w-6 h-6" />
          </div>
          <p className="text-base font-semibold text-foreground">No transactions match.</p>
          <p className="text-xs text-muted-foreground mt-1 mb-5">
            Try a different type filter, date range, or reset your filters.
          </p>
          <Button
            size="sm"
            onClick={() => openAdd("income_received")}
            className="bg-amber-600 text-white text-xs"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" /> Add a transaction
          </Button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map(({ tx, typeKey }) => (
            <TxCard
              key={tx.id}
              tx={tx}
              typeKey={typeKey}
              formatAmount={formatAmount}
              categoryColorMap={categoryColorMap}
              getSettledAmount={getSettledAmount}
              onEdit={() => {
                setEditingTransaction(tx);
                setMode(tx.mode);
                setIsAddModalOpen(true);
              }}
              onDelete={async () => {
                const ok = await confirm({
                  title: "Delete this transaction?",
                  description: `"${tx.title}" (${formatAmount(tx.amount)}) will be permanently removed. This cannot be undone.`,
                  confirmLabel: "Delete",
                });
                if (ok) {
                  deleteTransaction(tx.id);
                  toast.success("Transaction deleted");
                }
              }}
              onSettle={() => setSettleTarget(tx)}
            />
          ))}
        </div>
      )}

      {settleTarget && (
        <SettlementDialog
          open={!!settleTarget}
          onOpenChange={(o) => !o && setSettleTarget(null)}
          transaction={settleTarget}
        />
      )}
      {confirmDialog}
    </div>
  );
}
