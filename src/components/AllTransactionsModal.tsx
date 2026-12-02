import { useState, useMemo } from "react";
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
  Filter,
  Calendar,
  CreditCard,
  Edit2,
  HandCoins,
  CheckCircle2,
  X,
  Layers,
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

  // Group filtered by category
  const grouped = useMemo(() => {
    const groups = new Map<string, Transaction[]>();
    filtered.forEach((t) => {
      const arr = groups.get(t.category) ?? [];
      arr.push(t);
      groups.set(t.category, arr);
    });
    return Array.from(groups.entries()).sort((a, b) => {
      const sumA = a[1].reduce((s, t) => s + t.amount, 0);
      const sumB = b[1].reduce((s, t) => s + t.amount, 0);
      return sumB - sumA;
    });
  }, [filtered]);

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

          {/* Scrollable list */}
          <div className="flex-1 overflow-y-auto pr-1 py-3 space-y-5">
            {grouped.length === 0 ? (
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
              grouped.map(([catName, items]) => {
                const catColor = categoryColorMap.get(catName) || "#3b82f6";
                const catTotal = items.reduce((s, t) => s + t.amount, 0);

                return (
                  <div key={catName} className="space-y-1">
                    {/* Category header */}
                    <div className="flex items-center justify-between pb-1.5 border-b border-border/40">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: catColor }}
                        />
                        <h4 className="text-sm font-bold text-foreground">{catName}</h4>
                        <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-md bg-muted text-muted-foreground">
                          {items.length}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-muted-foreground">
                        {formatAmount(catTotal)}
                      </span>
                    </div>

                    {/* Transaction list */}
                    <div className="divide-y divide-border/40 pl-2">
                      {items.map((tx) => {
                        const sa = getSettledAmount ? getSettledAmount(tx.id) : 0;
                        return (
                          <div
                            key={tx.id}
                            className="flex items-start justify-between gap-3 py-2.5 hover:bg-muted/40 rounded-lg px-2 -mx-2 transition-colors"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-semibold text-foreground truncate max-w-[200px] sm:max-w-md">
                                  {tx.title}
                                </span>
                                {tx.isSettled && (
                                  <span className="text-[9px] font-semibold px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 inline-flex items-center gap-1">
                                    <CheckCircle2 className="w-2.5 h-2.5" /> Settled
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-0.5 flex-wrap">
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  {tx.date}
                                </span>
                                {tx.counterparty && (
                                  <>
                                    <span>•</span>
                                    <span className="font-medium text-foreground/80">
                                      {tx.counterparty}
                                    </span>
                                  </>
                                )}
                                {tx.paymentMethod && (
                                  <>
                                    <span>•</span>
                                    <span className="flex items-center gap-1">
                                      <CreditCard className="w-3 h-3" />
                                      {tx.paymentMethod}
                                    </span>
                                  </>
                                )}
                              </div>

                              {tx.notes && (
                                <p className="text-[11px] text-muted-foreground italic mt-1">
                                  &ldquo;{tx.notes}&rdquo;
                                </p>
                              )}

                              {tx.tags && tx.tags.length > 0 && (
                                <div className="flex items-center gap-1 mt-1 flex-wrap">
                                  {tx.tags.map((tag) => (
                                    <span
                                      key={tag}
                                      className="text-[10px] px-1.5 py-0.2 rounded bg-muted text-muted-foreground font-medium"
                                    >
                                      #{tag}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0 pt-0.5">
                              <span
                                className={`text-sm sm:text-base font-bold whitespace-nowrap ${
                                  tx.flowType === "received"
                                    ? isIncome
                                      ? "text-emerald-600 dark:text-emerald-400"
                                      : "text-rose-600 dark:text-rose-400"
                                    : "text-blue-600 dark:text-blue-400"
                                }`}
                              >
                                {tx.flowType === "received" ? "+" : "-"}
                                {formatAmount(tx.amount)}
                              </span>

                              {mode === "debt" && (
                                <button
                                  onClick={() => setSettleTarget(tx)}
                                  className="text-[10px] font-semibold px-2 py-1 rounded border border-amber-300 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:border-amber-800 dark:text-amber-300 flex items-center gap-1 cursor-pointer"
                                  title="Record settlement"
                                >
                                  <HandCoins className="w-3 h-3" />
                                  {sa <= 0 ? "Settle" : tx.isSettled ? "Done" : formatAmount(sa)}
                                </button>
                              )}

                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  onEdit(tx);
                                  onOpenChange(false);
                                }}
                                className="text-xs text-muted-foreground hover:text-foreground h-7 px-2 font-medium"
                              >
                                <Edit2 className="w-3 h-3 sm:mr-1" />
                                <span className="hidden sm:inline">Edit</span>
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="pt-3 border-t border-border/60 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              Showing {filtered.length} of {transactions.length} records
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
