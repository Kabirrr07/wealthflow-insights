import { useState, useMemo } from "react";
import { useApp, type Investment } from "@/lib/store";
import {
  Plus,
  TrendingUp,
  TrendingDown,
  Wallet,
  PiggyBank,
  Edit2,
  Trash2,
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  Percent,
  Calendar,
  History,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useConfirm } from "@/components/useConfirm";
import {
  InvestmentFormDialog,
  ContributionDialog,
  ReturnDialog,
  INV_COLORS,
  totalInvested,
  totalReturns,
  recoveredPct,
  gain,
  gainPct,
} from "./InvestmentDialogs";

export function InvestmentsPage() {
  const { confirm, dialog: confirmDialog } = useConfirm();
  const {
    investments,
    updateInvestment,
    deleteInvestment,
    deleteContribution,
    deleteReturn,
    formatAmount,
    currency,
  } = useApp();

  const [isInvModalOpen, setIsInvModalOpen] = useState(false);
  const [editingInv, setEditingInv] = useState<Investment | null>(null);
  const [contribFor, setContribFor] = useState<Investment | null>(null);
  const [returnFor, setReturnFor] = useState<Investment | null>(null);
  const [detailInv, setDetailInv] = useState<Investment | null>(null);

  const totalPortfolioValue = useMemo(
    () => investments.reduce((s, i) => s + i.currentValue, 0),
    [investments],
  );
  const totalInvestedAll = useMemo(
    () => investments.reduce((s, i) => s + totalInvested(i), 0),
    [investments],
  );
  const totalReturnsAll = useMemo(
    () => investments.reduce((s, i) => s + totalReturns(i), 0),
    [investments],
  );
  const totalRecoveredPct = totalInvestedAll > 0 ? (totalReturnsAll / totalInvestedAll) * 100 : 0;
  const totalGain = totalPortfolioValue - totalInvestedAll;
  const totalGainPct = totalInvestedAll > 0 ? (totalGain / totalInvestedAll) * 100 : 0;
  const bestPerformer = useMemo(() => {
    if (investments.length === 0) return null;
    return [...investments].sort((a, b) => gainPct(b) - gainPct(a))[0]!;
  }, [investments]);

  const openAddInv = () => {
    setEditingInv(null);
    setIsInvModalOpen(true);
  };
  const openEditInv = (inv: Investment) => {
    setEditingInv(inv);
    setIsInvModalOpen(true);
  };
  const handleDeleteInv = async (inv: Investment) => {
    const ok = await confirm({
      title: `Delete investment "${inv.name}"?`,
      description: `This will permanently remove the investment along with all its contributions and returns. This cannot be undone.`,
      confirmLabel: "Delete",
    });
    if (ok) {
      deleteInvestment(inv.id);
      toast.success("Investment removed");
      if (detailInv?.id === inv.id) setDetailInv(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
              Portfolio
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
            Investments
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Track invested capital, current value, gains and add money to your holdings.
          </p>
        </div>
        <Button
          onClick={openAddInv}
          className="bg-violet-600 hover:bg-violet-700 text-white font-semibold h-9 shadow-sm"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Add Investment
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl shadow-md border-0 p-6 text-white bg-gradient-to-br from-violet-600 via-violet-700 to-indigo-800 relative overflow-hidden group">
          <div className="absolute -right-6 -bottom-6 w-36 h-36 bg-white/10 rounded-full blur-2xl pointer-events-none group-hover:scale-125 transition-transform duration-500" />
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-white/20 backdrop-blur-md rounded-xl">
              <PiggyBank className="w-6 h-6 text-white" />
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full text-violet-100 bg-violet-900/40 border border-white/15">
              Capital In
            </span>
          </div>
          <p className="text-sm mb-1 text-violet-100 font-medium">Total Invested</p>
          <h3 className="text-3xl font-extrabold tracking-tight">
            {formatAmount(totalInvestedAll)}
          </h3>
          <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between text-xs text-violet-100">
            <span>Across {investments.length} holdings</span>
            <span className="font-semibold">{currency.code}</span>
          </div>
        </div>

        <div className="rounded-2xl shadow-xs p-6 bg-card border border-border hover:border-border/80 transition-all">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-blue-500/10 rounded-xl">
              <Wallet className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <span className="text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-500/10 px-2.5 py-1 rounded-full">
              Market Value
            </span>
          </div>
          <p className="text-sm text-muted-foreground mb-1 font-medium">Current Value</p>
          <h3 className="text-3xl font-extrabold text-foreground tracking-tight">
            {formatAmount(totalPortfolioValue)}
          </h3>
          <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <span>Latest valuation</span>
            <span className="font-semibold text-blue-600 dark:text-blue-400">Live</span>
          </div>
        </div>

        <div
          className={`rounded-2xl shadow-xs p-6 border transition-all ${
            totalGain >= 0
              ? "bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50"
              : "bg-rose-50/80 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50"
          }`}
        >
          <div className="flex items-center justify-between mb-4">
            <div
              className={`p-2.5 rounded-xl ${
                totalGain >= 0
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
              }`}
            >
              {totalGain >= 0 ? (
                <TrendingUp className="w-6 h-6" />
              ) : (
                <TrendingDown className="w-6 h-6" />
              )}
            </div>
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                totalGain >= 0
                  ? "text-emerald-700 dark:text-emerald-300 bg-emerald-500/10"
                  : "text-rose-700 dark:text-rose-300 bg-rose-500/10"
              }`}
            >
              {totalGain >= 0 ? "Profit" : "Loss"}
            </span>
          </div>
          <p className="text-sm text-muted-foreground mb-1 font-medium">Total Gain / Loss</p>
          <h3
            className={`text-3xl font-extrabold tracking-tight ${
              totalGain >= 0
                ? "text-emerald-700 dark:text-emerald-300"
                : "text-rose-700 dark:text-rose-300"
            }`}
          >
            {totalGain >= 0 ? "+" : "-"}
            {formatAmount(Math.abs(totalGain))}
          </h3>
          <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Overall return</span>
            <span
              className={`font-semibold flex items-center gap-1 ${
                totalGain >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              <Percent className="w-3 h-3" />
              {totalGain >= 0 ? "+" : ""}
              {totalGainPct.toFixed(2)}%
            </span>
          </div>
        </div>
      </div>

      {/* Insight cards */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-3">
        <div className="p-4 sm:p-5 rounded-2xl border border-border bg-card/60 backdrop-blur-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Best Performer
            </span>
            <p className="text-xl font-extrabold text-foreground truncate">
              {bestPerformer ? bestPerformer.name : "—"}
            </p>
            <span className="text-[11px] text-muted-foreground block">
              {bestPerformer ? `${gainPct(bestPerformer).toFixed(2)}% return` : "No holdings yet"}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
        <div className="p-4 sm:p-5 rounded-2xl border border-border bg-card/60 backdrop-blur-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Contributions
            </span>
            <p className="text-xl font-extrabold text-foreground">
              {formatAmount(
                investments.reduce(
                  (s, i) => s + i.contributions.reduce((a, c) => a + c.amount, 0),
                  0,
                ),
              )}
            </p>
            <span className="text-[11px] text-muted-foreground block">Added over time</span>
          </div>
          <div className="p-3 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
            <ArrowDownLeft className="w-5 h-5" />
          </div>
        </div>
        <div className="p-4 sm:p-5 rounded-2xl border border-border bg-card/60 backdrop-blur-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Recovered / Returned
            </span>
            <p className="text-xl font-extrabold text-foreground">
              {formatAmount(totalReturnsAll)}
            </p>
            <span className="text-[11px] text-muted-foreground block">
              {totalRecoveredPct.toFixed(1)}% of capital recovered
            </span>
          </div>
          <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
            <RotateCcw className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Holdings */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground tracking-tight">Holdings</h3>
          <span className="text-xs text-muted-foreground">{investments.length} investments</span>
        </div>

        {investments.length === 0 ? (
          <div className="p-12 text-center bg-card rounded-2xl border border-border">
            <div className="inline-flex p-3 rounded-full bg-muted text-muted-foreground mb-3">
              <PiggyBank className="w-6 h-6" />
            </div>
            <p className="text-sm font-medium text-foreground">No investments yet</p>
            <p className="text-xs text-muted-foreground mt-1 mb-4">
              Add your first investment to start tracking portfolio performance.
            </p>
            <Button
              onClick={openAddInv}
              className="bg-violet-600 hover:bg-violet-700 text-white text-xs"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add Investment
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
            {investments.map((inv) => {
              const g = gain(inv);
              const pct = gainPct(inv);
              const invested = totalInvested(inv);
              return (
                <div
                  key={inv.id}
                  className="p-5 rounded-2xl border border-border bg-card shadow-xs hover:border-border/80 transition-all"
                >
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 font-bold text-white shadow-xs"
                        style={{ backgroundColor: inv.color }}
                      >
                        {inv.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-semibold text-foreground truncate">
                          {inv.name}
                        </h4>
                        <span className="text-[11px] text-muted-foreground">{inv.type}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => openEditInv(inv)}
                        className="p-1.5 text-muted-foreground hover:text-blue-600 rounded-lg hover:bg-muted transition-colors"
                        title="Edit"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteInv(inv)}
                        className="p-1.5 text-muted-foreground hover:text-rose-600 rounded-lg hover:bg-muted transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <p className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">
                        Invested
                      </p>
                      <p className="text-sm font-bold text-foreground">{formatAmount(invested)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground uppercase tracking-wider text-[10px] font-semibold">
                        Current
                      </p>
                      <p className="text-sm font-bold text-foreground">
                        {formatAmount(inv.currentValue)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-muted-foreground">Gain</span>
                      <span
                        className={`font-semibold ${
                          g >= 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {g >= 0 ? "+" : "-"}
                        {formatAmount(Math.abs(g))} ({pct >= 0 ? "+" : ""}
                        {pct.toFixed(2)}%)
                      </span>
                    </div>
                    <div className="w-full bg-muted h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          g >= 0 ? "bg-emerald-500" : "bg-rose-500"
                        }`}
                        style={{ width: `${Math.min(Math.abs(pct), 100)}%` }}
                      />
                    </div>
                  </div>

                  {/* Recovered / returned capital */}
                  {(() => {
                    const recovered = totalReturns(inv);
                    const recPct = recoveredPct(inv);
                    return (
                      <div className="mt-3">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-muted-foreground">Recovered</span>
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {formatAmount(recovered)} ({recPct.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="w-full bg-muted h-2 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                            style={{ width: `${Math.min(recPct, 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })()}

                  <div className="mt-4 pt-3 border-t border-border grid grid-cols-3 gap-2">
                    <Button
                      size="sm"
                      onClick={() => setContribFor(inv)}
                      className="bg-violet-600 hover:bg-violet-700 text-white text-xs h-8"
                    >
                      <ArrowDownLeft className="w-3.5 h-3.5 mr-1" />
                      Add
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => setReturnFor(inv)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5 mr-1" />
                      Return
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setDetailInv(inv)}
                      className="text-xs h-8"
                    >
                      <History className="w-3.5 h-3.5 mr-1" />
                      Details
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <InvestmentFormDialog
        open={isInvModalOpen}
        onOpenChange={setIsInvModalOpen}
        editingInv={editingInv}
        count={investments.length}
      />
      <ContributionDialog investment={contribFor} onClose={() => setContribFor(null)} />
      <ReturnDialog investment={returnFor} onClose={() => setReturnFor(null)} />

      {/* Details Dialog */}
      <Dialog open={!!detailInv} onOpenChange={(o) => !o && setDetailInv(null)}>
        <DialogContent className="sm:max-w-[480px] p-6 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: detailInv?.color }}
              />
              {detailInv?.name}
            </DialogTitle>
          </DialogHeader>
          {detailInv && (
            <div className="py-2 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-border p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Invested
                  </p>
                  <p className="text-sm font-bold text-foreground">
                    {formatAmount(totalInvested(detailInv))}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Current
                  </p>
                  <p className="text-sm font-bold text-foreground">
                    {formatAmount(detailInv.currentValue)}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Gain
                  </p>
                  <p
                    className={`text-sm font-bold ${
                      gain(detailInv) >= 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {gain(detailInv) >= 0 ? "+" : "-"}
                    {formatAmount(Math.abs(gain(detailInv)))}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Recovered
                  </p>
                  <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    {formatAmount(totalReturns(detailInv))}
                  </p>
                </div>
              </div>

              {/* Unified transaction log: contributions + returns merged */}
              {(() => {
                const contribs = detailInv.contributions.map((c) => ({
                  ...c,
                  kind: "investment" as const,
                  sign: -1,
                }));
                const returns = (detailInv.returns ?? []).map((r) => ({
                  ...r,
                  kind: "return" as const,
                  sign: 1,
                }));
                const log = [...contribs, ...returns].sort(
                  (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
                );
                const totalContribs = contribs.reduce((s, c) => s + c.amount, 0);
                const totalRets = returns.reduce((s, r) => s + r.amount, 0);
                return (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                        <History className="w-4 h-4 text-muted-foreground" />
                        Transaction Log
                      </h4>
                      <span className="text-xs text-muted-foreground">{log.length} entries</span>
                    </div>

                    {/* Summary row */}
                    <div className="grid grid-cols-2 gap-2 mb-3">
                      <div className="rounded-lg border border-violet-500/30 bg-violet-500/5 p-2.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                          Invested
                        </p>
                        <p className="text-sm font-bold text-foreground">
                          {formatAmount(totalContribs)}
                        </p>
                      </div>
                      <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-2.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                          Returned
                        </p>
                        <p className="text-sm font-bold text-foreground">
                          {formatAmount(totalRets)}
                        </p>
                      </div>
                    </div>

                    {log.length === 0 ? (
                      <p className="text-xs text-muted-foreground p-4 rounded-lg bg-muted/30 text-center">
                        No transactions yet. Use "Add Money" or "Record Return" to log activity.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {log.map((e) => {
                          const isInvestment = e.kind === "investment";
                          return (
                            <div
                              key={e.id}
                              className="flex items-center justify-between p-2.5 rounded-lg border border-border bg-card"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <div
                                  className={`p-1.5 rounded-lg shrink-0 ${
                                    isInvestment
                                      ? "bg-violet-500/10 text-violet-600"
                                      : "bg-emerald-500/10 text-emerald-600"
                                  }`}
                                >
                                  {isInvestment ? (
                                    <ArrowDownLeft className="w-3.5 h-3.5" />
                                  ) : (
                                    <ArrowUpRight className="w-3.5 h-3.5" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span
                                      className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                                        isInvestment
                                          ? "bg-violet-500/15 text-violet-600 dark:text-violet-400"
                                          : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                      }`}
                                    >
                                      {isInvestment ? "Invest" : "Return"}
                                    </span>
                                    <p
                                      className={`text-xs font-semibold ${
                                        isInvestment
                                          ? "text-foreground"
                                          : "text-emerald-600 dark:text-emerald-400"
                                      }`}
                                    >
                                      {isInvestment ? "-" : "+"}
                                      {formatAmount(e.amount)}
                                    </p>
                                  </div>
                                  <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                                    {e.date}
                                    {e.note ? ` • ${e.note}` : ""}
                                  </p>
                                </div>
                              </div>
                              <button
                                onClick={async () => {
                                  const ok = await confirm({
                                    title: `Delete this ${isInvestment ? "contribution" : "return"}?`,
                                    description: `This ${isInvestment ? "contribution" : "return"} of ${formatAmount(e.amount)} will be permanently removed from the investment. This cannot be undone.`,
                                    confirmLabel: "Delete",
                                  });
                                  if (ok) {
                                    if (isInvestment) deleteContribution(detailInv.id, e.id);
                                    else deleteReturn(detailInv.id, e.id);
                                  }
                                }}
                                className="p-1.5 text-muted-foreground hover:text-rose-600 rounded-lg hover:bg-muted transition-colors shrink-0"
                                title="Delete entry"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="grid grid-cols-2 gap-2">
                <Button
                  onClick={() => {
                    setContribFor(detailInv);
                    setDetailInv(null);
                  }}
                  className="bg-violet-600 hover:bg-violet-700 text-white"
                >
                  <ArrowDownLeft className="w-4 h-4 mr-2" />
                  Add Money
                </Button>
                <Button
                  onClick={() => {
                    setReturnFor(detailInv);
                    setDetailInv(null);
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Record Return
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      {confirmDialog}
    </div>
  );
}
