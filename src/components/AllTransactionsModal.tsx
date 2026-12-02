import { useState, useMemo, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Search,
  Calendar,
  CreditCard,
  Edit2,
  HandCoins,
  CheckCircle2,
  X,
  Layers,
  User,
  ArrowUpRight,
  ArrowDownLeft,
  Tag,
} from "lucide-react";
import type { Transaction } from "@/lib/store";
import { SettlementDialog } from "@/components/SettlementDialog";

interface AllTransactionsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transactions: Transaction[];
  mode: "income" | "debt";
  formatAmount: (n: number) => string;
  categoryColorMap: Map<string, string>;
  onEdit: (tx: Transaction) => void;
  onSettleDebt: (id: string, isSettled: boolean) => void;
  getSettledAmount?: (id: string) => number;
}

export function AllTransactionsModal({
  open,
  onOpenChange,
  transactions,
  mode,
  formatAmount,
  categoryColorMap,
  onEdit,
  onSettleDebt,
  getSettledAmount,
}: AllTransactionsModalProps) {
  const isIncome = mode === "income";
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [flowFilter, setFlowFilter] = useState<"all" | "received" | "given">("all");
  const [settleTarget, setSettleTarget] = useState<Transaction | null>(null);
  const [visibleCount, setVisibleCount] = useState(20);

  // Reset incremental rendering when filters/search change or modal reopens
  useEffect(() => {
    if (open) setVisibleCount(20);
  }, [open, search, selectedCategory, flowFilter]);

  // Extract unique categories present in these transactions
  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    transactions.forEach((t) => set.add(t.category));
    return Array.from(set).sort();
  }, [transactions]);

  // Filter list
  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      if (flowFilter !== "all" && t.flowType !== flowFilter) return false;
      if (selectedCategory !== "all" && t.category !== selectedCategory) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesTitle = t.title.toLowerCase().includes(q);
        const matchesCat = t.category.toLowerCase().includes(q);
        const matchesNote = t.notes?.toLowerCase().includes(q);
        const matchesCounterparty = t.counterparty?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesCat && !matchesNote && !matchesCounterparty) return false;
      }
      return true;
    });
  }, [transactions, flowFilter, selectedCategory, search]);

  const totalFiltered = useMemo(() => filtered.reduce((sum, t) => sum + t.amount, 0), [filtered]);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-2xl max-w-[calc(100vw-1.5rem)] p-4 sm:p-6 max-h-[90vh] flex flex-col rounded-2xl">
          <DialogHeader className="pb-3 border-b border-border/60">
            <div className="flex items-center justify-between gap-3">
              <div>
                <DialogTitle className="text-lg sm:text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                  <span>All {isIncome ? "Incomes" : "Debts"}</span>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                    {filtered.length} entries
                  </span>
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Browse, search, and manage all your {isIncome ? "income" : "debt"} records grouped
                  by category.
                </DialogDescription>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block">
                  Total
                </span>
                <span className="text-base sm:text-lg font-extrabold text-foreground">
                  {formatAmount(totalFiltered)}
                </span>
              </div>
            </div>

            {/* Filter controls */}
            <div className="pt-3 space-y-2">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search by title, note, counterparty..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-8 h-8 text-xs bg-muted/40"
                  />
                  {search && (
                    <button
                      onClick={() => setSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="flex items-center bg-muted/60 p-0.5 rounded-lg border border-border text-xs shrink-0">
                  <button
                    onClick={() => setFlowFilter("all")}
                    className={`px-2 py-1 rounded-md transition-colors text-[11px] ${
                      flowFilter === "all"
                        ? "bg-card text-foreground font-semibold shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    All
                  </button>
                  <button
                    onClick={() => setFlowFilter("received")}
                    className={`px-2 py-1 rounded-md transition-colors text-[11px] ${
                      flowFilter === "received"
                        ? "bg-card text-foreground font-semibold shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {isIncome ? "Earned" : "Owed"}
                  </button>
                  <button
                    onClick={() => setFlowFilter("given")}
                    className={`px-2 py-1 rounded-md transition-colors text-[11px] ${
                      flowFilter === "given"
                        ? "bg-card text-foreground font-semibold shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {isIncome ? "Given" : "Lent"}
                  </button>
                </div>
              </div>

              {/* Category pills */}
              {availableCategories.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <button
                    onClick={() => setSelectedCategory("all")}
                    className={`text-[11px] font-medium px-2.5 py-1 rounded-full border transition-colors shrink-0 ${
                      selectedCategory === "all"
                        ? "bg-foreground text-background border-foreground font-semibold"
                        : "bg-muted/40 border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    All Categories
                  </button>
                  {availableCategories.map((cat) => {
                    const color = categoryColorMap.get(cat) || "#3b82f6";
                    const isSelected = selectedCategory === cat;
                    return (
                      <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`text-[11px] font-medium px-2.5 py-1 rounded-full border transition-colors shrink-0 flex items-center gap-1.5 ${
                          isSelected
                            ? "bg-card text-foreground border-foreground font-semibold shadow-xs"
                            : "bg-muted/40 border-border text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                        <span>{cat}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </DialogHeader>

          {/* Scrollable card grid — incremental render for mobile speed */}
          <div className="flex-1 overflow-y-auto pr-1 py-3">
            {filtered.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                <div className="inline-flex p-3 rounded-full bg-muted text-muted-foreground mb-3">
                  <Layers className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-foreground">No entries found</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Try adjusting your search query or category filter.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filtered.slice(0, visibleCount).map((tx) => {
                  const accent = categoryColorMap.get(tx.category) || "#3b82f6";
                  const sa = getSettledAmount ? getSettledAmount(tx.id) : 0;
                  const isReceived = tx.flowType === "received";
                  const positive = isIncome ? isReceived : !isReceived;

                  return (
                    <div
                      key={tx.id}
                      className="group relative rounded-2xl border border-border bg-card p-3.5 shadow-xs hover:shadow-md hover:border-primary/40 transition-all duration-200 overflow-hidden"
                    >
                      <span
                        className="absolute left-0 top-3 bottom-3 w-1 rounded-r-full"
                        style={{ backgroundColor: accent }}
                      />

                      <div className="flex items-start justify-between gap-2 pl-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`shrink-0 w-9 h-9 rounded-xl flex items-center justify-center ${
                              positive
                                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                            }`}
                          >
                            {positive ? (
                              <ArrowDownLeft className="w-4 h-4" />
                            ) : (
                              <ArrowUpRight className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-foreground truncate max-w-[160px] sm:max-w-[220px]">
                              {tx.title}
                            </p>
                            <p className="text-[11px] font-medium text-muted-foreground truncate max-w-[160px] sm:max-w-[220px]">
                              {tx.category}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <p
                            className={`text-base font-extrabold tabular-nums whitespace-nowrap ${
                              positive
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                            }`}
                          >
                            {positive ? "+" : "-"}
                            {formatAmount(tx.amount)}
                          </p>
                          {mode === "debt" && sa > 0 && (
                            <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                              settled {formatAmount(sa)}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 flex-wrap mt-2.5 pl-2 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {tx.date}
                        </span>
                        {tx.counterparty && (
                          <span className="inline-flex items-center gap-1 min-w-0">
                            <User className="w-3 h-3 shrink-0" />
                            <span className="truncate max-w-[100px]">{tx.counterparty}</span>
                          </span>
                        )}
                        {tx.paymentMethod && (
                          <span className="inline-flex items-center gap-1">
                            <CreditCard className="w-3 h-3" />
                            {tx.paymentMethod}
                          </span>
                        )}
                        {tx.isSettled && (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3 h-3" />
                            Settled
                          </span>
                        )}
                      </div>

                      {tx.notes && (
                        <p className="text-[11px] text-muted-foreground italic mt-1.5 pl-2 truncate">
                          &ldquo;{tx.notes}&rdquo;
                        </p>
                      )}

                      {tx.tags && tx.tags.length > 0 && (
                        <div className="flex items-center gap-1 mt-1.5 pl-2 flex-wrap">
                          {tx.tags.map((tag) => (
                            <span
                              key={tag}
                              className="inline-flex items-center text-[9px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-medium"
                            >
                              <Tag className="w-2.5 h-2.5 mr-0.5" />
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-1.5 mt-2.5 pl-2">
                        {mode === "debt" && (
                          <>
                            <button
                              onClick={() => setSettleTarget(tx)}
                              className="text-[10px] font-semibold px-2 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:border-amber-800 dark:text-amber-300 flex items-center gap-1 cursor-pointer hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors"
                              title="Record settlement"
                            >
                              <HandCoins className="w-3 h-3" />
                              {sa <= 0 ? "Settle" : "Log"}
                            </button>
                            <button
                              onClick={() => onSettleDebt(tx.id, !tx.isSettled)}
                              className="text-[10px] font-semibold px-2 py-1 rounded-lg border border-border text-muted-foreground hover:bg-muted transition-colors cursor-pointer"
                            >
                              {tx.isSettled ? "Reopen" : "Full"}
                            </button>
                          </>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            onEdit(tx);
                            onOpenChange(false);
                          }}
                          className="text-[10px] text-muted-foreground hover:text-foreground h-7 px-2 font-medium cursor-pointer ml-auto"
                        >
                          <Edit2 className="w-3 h-3 mr-1" />
                          Edit
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {visibleCount < filtered.length && (
              <div className="flex justify-center mt-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setVisibleCount((c) => c + 20)}
                  className="text-xs h-8"
                >
                  Load more ({filtered.length - visibleCount} left)
                </Button>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-border/60 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              Showing {Math.min(visibleCount, filtered.length)} of {transactions.length} records
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs h-8"
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <SettlementDialog
        open={!!settleTarget}
        onOpenChange={(o) => !o && setSettleTarget(null)}
        transaction={settleTarget}
      />
    </>
  );
}
