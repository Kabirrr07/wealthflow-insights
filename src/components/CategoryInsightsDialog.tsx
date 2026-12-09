import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Calendar,
  Edit2,
  HandCoins,
  CheckCircle2,
  ArrowDownLeft,
  ArrowUpRight,
  Inbox,
  CalendarRange,
} from "lucide-react";
import { SettlementDialog } from "@/components/SettlementDialog";
import { RANGE_PRESETS } from "@/components/CategoryModalProvider";
import type { Transaction } from "@/lib/store";

export type RangePreset =
  "thisMonth" | "lastMonth" | "3m" | "6m" | "12m" | "thisYear" | "lastYear" | "all";

export interface CategoryInsights {
  name: string;
  color: string;
  range: RangePreset;
  rangeStart: string;
  rangeEnd: string;
  transactions: Transaction[];
  total: number;
  lifetimeTotal: number;
  thisMonth: number;
  lastMonth: number;
  last3Months: number;
  totalReceived: number;
  totalGiven: number;
  avg: number;
  highest: Transaction | null;
  monthly: { key: string; amount: number }[];
  count: number;
  lifetimeCount: number;
}

interface Props {
  insights: CategoryInsights | null;
  onClose: () => void;
  onEdit: (tx: Transaction) => void;
  getSettledAmount: (id: string) => number;
  range: RangePreset;
  onRangeChange: (r: RangePreset) => void;
  customRange: { start: string; end: string } | null;
  onCustomRangeChange: (r: { start: string; end: string } | null) => void;
}

export function CategoryInsightsDialog({
  insights,
  onClose,
  onEdit,
  getSettledAmount,
  range,
  onRangeChange,
  customRange,
  onCustomRangeChange,
}: Props) {
  const [settleTarget, setSettleTarget] = useState<Transaction | null>(null);
  const [showCustom, setShowCustom] = useState(false);
  const open = !!insights;

  if (!insights) {
    return (
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent />
      </Dialog>
    );
  }

  const {
    name,
    color,
    rangeStart,
    rangeEnd,
    transactions,
    totalReceived,
    totalGiven,
    count,
    lifetimeCount,
  } = insights;

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-[560px] max-w-[calc(100vw-1.5rem)] p-4 sm:p-6 max-h-[92vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-1">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center font-bold text-white shadow-xs shrink-0"
                style={{ backgroundColor: color }}
              >
                {name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <DialogTitle className="text-lg font-bold text-foreground truncate">
                  {name}
                </DialogTitle>
                <DialogDescription className="text-xs mt-0.5">
                  {count} of {lifetimeCount} transaction{lifetimeCount === 1 ? "" : "s"} · Category
                  insights
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* Range selector */}
          <div className="rounded-xl border border-border bg-card p-2.5">
            <div className="flex items-center gap-1.5 mb-2">
              <CalendarRange className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Range
              </span>
              <span className="text-[10px] text-muted-foreground ml-auto tabular-nums">
                {fmtDate(rangeStart)} → {fmtDate(rangeEnd)}
              </span>
            </div>
            <div className="flex flex-wrap gap-1">
              {RANGE_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onRangeChange(p.id);
                    setShowCustom(false);
                  }}
                  className={`text-[10px] font-semibold px-2 py-1 rounded-md transition-colors ${
                    range === p.id && !customRange && !showCustom
                      ? "text-white"
                      : "bg-muted text-muted-foreground hover:bg-muted/70"
                  }`}
                  style={
                    range === p.id && !customRange && !showCustom
                      ? { backgroundColor: color }
                      : undefined
                  }
                >
                  {p.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowCustom((s) => !s)}
                className={`text-[10px] font-semibold px-2 py-1 rounded-md transition-colors ${
                  showCustom || customRange
                    ? "text-white"
                    : "bg-muted text-muted-foreground hover:bg-muted/70"
                }`}
                style={showCustom || customRange ? { backgroundColor: color } : undefined}
              >
                Custom
              </button>
            </div>

            {showCustom && (
              <div className="flex flex-col sm:flex-row gap-2 mt-2 pt-2 border-t border-border">
                <Input
                  type="date"
                  value={customRange?.start ?? ""}
                  onChange={(e) =>
                    onCustomRangeChange({
                      start: e.target.value,
                      end: customRange?.end ?? "",
                    })
                  }
                  className="h-8 text-xs flex-1"
                />
                <Input
                  type="date"
                  value={customRange?.end ?? ""}
                  onChange={(e) =>
                    onCustomRangeChange({
                      start: customRange?.start ?? "",
                      end: e.target.value,
                    })
                  }
                  className="h-8 text-xs flex-1"
                />
                {customRange && (
                  <button
                    type="button"
                    onClick={() => onCustomRangeChange(null)}
                    className="text-[10px] font-semibold text-muted-foreground hover:text-foreground px-2"
                  >
                    Clear
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Clean, focused cards: ONLY Total Received and Total Given */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/25 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Total Received
                </span>
                <div className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  <ArrowDownLeft className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums truncate">
                +{formatShort(totalReceived)}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                Income / money received in selected range
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/25 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                  Total Given
                </span>
                <div className="p-1.5 rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400">
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-blue-600 dark:text-blue-400 tabular-nums truncate">
                -{formatShort(totalGiven)}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                Money given / paid in selected range
              </p>
            </div>
          </div>

          {/* Transaction history — editable */}
          <div className="pt-1">
            <div className="flex items-center justify-between mb-2.5">
              <h4 className="text-sm font-bold text-foreground">History</h4>
              <span className="text-[11px] text-muted-foreground">
                {transactions.length} entries
              </span>
            </div>
            {transactions.length === 0 ? (
              <div className="py-8 text-center">
                <Inbox className="w-6 h-6 mx-auto text-muted-foreground mb-2" />
                <p className="text-xs text-muted-foreground">No transactions in this range.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[44vh] overflow-y-auto pr-1">
                {transactions.map((tx) => {
                  const sa = getSettledAmount(tx.id);
                  const isIn = tx.flowType === "received";
                  return (
                    <div
                      key={tx.id}
                      className="flex items-center gap-3 p-2.5 rounded-xl border border-border bg-card hover:shadow-xs transition-shadow"
                    >
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                        style={{ backgroundColor: color + "22" }}
                      >
                        {isIn ? (
                          <ArrowDownLeft className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <ArrowUpRight className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-foreground truncate max-w-[130px]">
                            {tx.title}
                          </span>
                          {tx.isSettled && (
                            <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 flex items-center gap-1">
                              <CheckCircle2 className="w-2.5 h-2.5" /> Settled
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-0.5 flex-wrap">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {tx.date}
                          </span>
                          {tx.notes && (
                            <span className="italic truncate max-w-[120px]">· {tx.notes}</span>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <p
                          className={`text-sm font-bold tabular-nums ${
                            isIn
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {isIn ? "+" : "-"}
                          {formatShort(tx.amount)}
                        </p>
                        <div className="flex items-center gap-1">
                          {tx.mode === "debt" && !tx.isSettled && (
                            <button
                              onClick={() => setSettleTarget(tx)}
                              className="text-[10px] font-semibold px-1.5 py-0.5 rounded border border-amber-300 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:border-amber-800 dark:text-amber-300 flex items-center gap-0.5"
                            >
                              <HandCoins className="w-2.5 h-2.5" />
                              {sa <= 0 ? "Settle" : formatShort(sa)}
                            </button>
                          )}
                          <button
                            onClick={() => onEdit(tx)}
                            className="p-1 text-muted-foreground hover:text-blue-600 rounded-lg hover:bg-muted transition-colors"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-3 flex justify-end">
            <Button variant="outline" onClick={onClose} className="h-9 text-xs font-semibold">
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

// Lightweight formatter — uses Indian-style grouping via Intl.
function formatShort(n: number): string {
  const formatted = Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 0 });
  return `₹${formatted}`;
}
