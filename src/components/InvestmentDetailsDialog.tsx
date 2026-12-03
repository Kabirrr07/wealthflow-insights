import { useState } from "react";
import { useApp, type Investment } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useConfirm } from "@/components/useConfirm";
import { InvestmentEditEntryForm, type EditEntryPayload } from "./InvestmentEditEntryForm";
import { ArrowDownLeft, ArrowUpRight, Edit2, Trash2, History, RotateCcw } from "lucide-react";
import { totalInvested, totalReturns, gain } from "./InvestmentDialogs";

export function InvestmentDetailsDialog({
  investment,
  onClose,
  onAddMoney,
  onRecordReturn,
}: {
  investment: Investment | null;
  onClose: () => void;
  onAddMoney: (inv: Investment) => void;
  onRecordReturn: (inv: Investment) => void;
}) {
  const { confirm, dialog: confirmDialog } = useConfirm();
  const {
    deleteContribution,
    updateContribution,
    deleteReturn,
    updateReturn,
    formatAmount,
    currency,
  } = useApp();
  const [editEntry, setEditEntry] = useState<EditEntryPayload | null>(null);

  return (
    <>
      <Dialog open={!!investment} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-[480px] p-6 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: investment?.color }}
              />
              {investment?.name}
            </DialogTitle>
          </DialogHeader>
          {investment && (
            <div className="py-2 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-border p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Invested
                  </p>
                  <p className="text-sm font-bold text-foreground">
                    {formatAmount(totalInvested(investment))}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Current
                  </p>
                  <p className="text-sm font-bold text-foreground">
                    {formatAmount(investment.currentValue)}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Gain
                  </p>
                  <p
                    className={`text-sm font-bold ${
                      gain(investment) >= 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {gain(investment) >= 0 ? "+" : "-"}
                    {formatAmount(Math.abs(gain(investment)))}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Recovered
                  </p>
                  <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    {formatAmount(totalReturns(investment))}
                  </p>
                </div>
              </div>

              {/* Unified transaction log: contributions + returns merged */}
              {(() => {
                const contribs = investment.contributions.map((c) => ({
                  ...c,
                  kind: "investment" as const,
                }));
                const returns = (investment.returns ?? []).map((r) => ({
                  ...r,
                  kind: "return" as const,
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
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  onClick={() =>
                                    setEditEntry({
                                      investmentId: investment.id,
                                      entryId: e.id,
                                      kind: isInvestment ? "investment" : "return",
                                      amount: e.amount,
                                      date: e.date,
                                      note: e.note ?? "",
                                    })
                                  }
                                  className="p-1.5 text-muted-foreground hover:text-blue-600 rounded-lg hover:bg-muted transition-colors"
                                  title="Edit entry"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={async () => {
                                    const ok = await confirm({
                                      title: `Delete this ${isInvestment ? "contribution" : "return"}?`,
                                      description: `This ${isInvestment ? "contribution" : "return"} of ${formatAmount(e.amount)} will be permanently removed from the investment. This cannot be undone.`,
                                      confirmLabel: "Delete",
                                    });
                                    if (ok) {
                                      if (isInvestment) deleteContribution(investment.id, e.id);
                                      else deleteReturn(investment.id, e.id);
                                    }
                                  }}
                                  className="p-1.5 text-muted-foreground hover:text-rose-600 rounded-lg hover:bg-muted transition-colors"
                                  title="Delete entry"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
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
                  onClick={() => onAddMoney(investment)}
                  className="bg-violet-600 hover:bg-violet-700 text-white"
                >
                  <ArrowDownLeft className="w-4 h-4 mr-2" />
                  Add Money
                </Button>
                <Button
                  onClick={() => onRecordReturn(investment)}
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

      {/* Edit Entry Dialog */}
      <Dialog open={!!editEntry} onOpenChange={(o) => !o && setEditEntry(null)}>
        <DialogContent className="sm:max-w-[420px] p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              {editEntry?.kind === "investment" ? (
                <ArrowDownLeft className="w-4 h-4 text-violet-600" />
              ) : (
                <ArrowUpRight className="w-4 h-4 text-emerald-600" />
              )}
              Edit {editEntry?.kind === "investment" ? "Contribution" : "Return"}
            </DialogTitle>
          </DialogHeader>
          {editEntry && (
            <InvestmentEditEntryForm
              key={editEntry.entryId}
              entry={editEntry}
              onSave={(amount, date, note) => {
                const patch = { amount, date, note: note.trim() || undefined };
                if (editEntry.kind === "investment") {
                  updateContribution(editEntry.investmentId, editEntry.entryId, patch);
                  toast.success("Contribution updated");
                } else {
                  updateReturn(editEntry.investmentId, editEntry.entryId, patch);
                  toast.success("Return updated");
                }
                setEditEntry(null);
              }}
              onCancel={() => setEditEntry(null)}
              currencySymbol={currency.symbol}
            />
          )}
        </DialogContent>
      </Dialog>
      {confirmDialog}
    </>
  );
}
