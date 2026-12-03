import { useState, type ReactNode } from "react";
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
  Award,
  Zap,
  Calendar,
  TrendingUp,
  Edit2,
  HandCoins,
  CheckCircle2,
  ArrowDownLeft,
  ArrowUpRight,
  Inbox,
  CalendarRange,
  type LucideIcon,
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

function InsightStat({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  accent: string;
}) {
  return (
    <div className="p-2.5 rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <div className={`p-1 rounded-md ${accent}`}>
          <Icon className="w-3 h-3" />
        </div>
      </div>
      <p className="text-sm font-extrabold text-foreground tabular-nums truncate">{value}</p>
    </div>
  );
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
    total,
    lifetimeTotal,
    thisMonth,
    lastMonth,
    last3Months,
    totalReceived,
    totalGiven,
    avg,
    highest,
    monthly,
    count,
    lifetimeCount,
  } = insights;

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-[600px] max-w-[calc(100vw-1.5rem)] p-4 sm:p-6 max-h-[92vh] overflow-y-auto rounded-2xl">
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

          {/* Time-based insights (always full-life) */}
          <div className="grid grid-cols-3 gap-2">
            <InsightStat
              label="This Month"
              value={formatShort(thisMonth)}
              icon={Calendar}
              accent="bg-blue-500/10 text-blue-600 dark:text-blue-400"
            />
            <InsightStat
              label="Last Month"
              value={formatShort(lastMonth)}
              icon={TrendingUp}
              accent="bg-violet-500/10 text-violet-600 dark:text-violet-400"
            />
            <InsightStat
              label="Last 3M"
              value={formatShort(last3Months)}
              icon={TrendingUp}
              accent="bg-amber-500/10 text-amber-600 dark:text-amber-400"
            />
          </div>

          {/* Range-scoped flow + totals */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <InsightStat
              label="In Range"
              value={formatShort(total)}
              icon={Zap}
              accent="bg-muted text-muted-foreground"
            />
            <InsightStat
              label="Received"
              value={formatShort(totalReceived)}
              icon={ArrowDownLeft}
              accent="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
            />
            <InsightStat
              label="Given"
              value={formatShort(totalGiven)}
              icon={ArrowUpRight}
              accent="bg-rose-500/10 text-rose-600 dark:text-rose-400"
            />
            <InsightStat
              label="Avg / Entry"
              value={formatShort(avg)}
              icon={Award}
              accent="bg-amber-500/10 text-amber-600 dark:text-amber-400"
            />
          </div>

          {/* Lifetime reference */}
          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-muted/50">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Lifetime total
            </span>
            <span className="text-sm font-bold text-foreground tabular-nums">
              {formatShort(lifetimeTotal)}{" "}
              <span className="text-[10px] font-medium text-muted-foreground">
                · {lifetimeCount} entries
              </span>
            </span>
          </div>

          {/* Monthly trend bars within range */}
          {monthly.length > 0 && (
            <div className="p-3 rounded-xl border border-border bg-card">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
                Monthly trend ({monthly.length} active month{monthly.length === 1 ? "" : "s"} in
                range)
              </p>
              <div className="space-y-1.5">
                {monthly.map((m) => {
                  const max = Math.max(...monthly.map((x) => x.amount), 1);
                  const pct = (m.amount / max) * 100;
                  const label = new Date(m.key + "-01T00:00:00").toLocaleDateString("en-US", {
                    month: "short",
                    year: "2-digit",
                  });
                  return (
                    <div key={m.key} className="flex items-center gap-2">
                      <span className="text-[10px] text-muted-foreground w-12 shrink-0">
                        {label}
                      </span>
                      <div className="flex-1 bg-muted h-2 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(pct, 100)}%`, backgroundColor: color }}
                        />
                      </div>
                      <span className="text-[10px] font-semibold text-foreground w-16 text-right tabular-nums">
                        {formatShort(m.amount)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Highest entry */}
          {highest && (
            <div className="flex items-center justify-between p-3 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Highest in range
                </p>
                <p className="text-sm font-bold text-foreground truncate">{highest.title}</p>
                <p className="text-[10px] text-muted-foreground">{highest.date}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
                <Award className="w-4 h-4" />
              </div>
            </div>
          )}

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
              <div className="space-y-2 max-h-[40vh] overflow-y-auto pr-1">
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
