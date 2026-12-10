import { useState } from "react";
import { useApp, type Transaction } from "@/lib/store";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRightLeft,
  Calendar,
  CreditCard,
  Edit2,
  HandCoins,
  CheckCircle2,
  Inbox,
  Trash2,
} from "lucide-react";
import { SettlementDialog } from "@/components/SettlementDialog";
import { CategoryLink } from "@/components/CategoryModalProvider";
import { ContactActionDialog, type ContactActionType } from "@/components/ContactActionDialog";
import { useConfirm } from "@/components/useConfirm";

export interface ContactSummary {
  name: string;
  transactions: Transaction[];
  totalReceived: number;
  totalGiven: number;
  net: number;
  settled: number;
  remaining: number;
  lastDate: string;
}

type RangeKey = "3m" | "6m" | "12m" | "all" | "custom";

const RANGE_OPTIONS: { key: RangeKey; label: string }[] = [
  { key: "3m", label: "3M" },
  { key: "6m", label: "6M" },
  { key: "12m", label: "12M" },
  { key: "all", label: "All" },
  { key: "custom", label: "Custom" },
];

/** Local-calendar YYYY-MM-DD (avoids UTC shifting of dates). */
function toIsoLocal(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

function startOfMonthIso(): string {
  const now = new Date();
  return toIsoLocal(new Date(now.getFullYear(), now.getMonth(), 1));
}

interface Bounds {
  start: string | null;
  end: string | null;
}

function periodBounds(range: RangeKey, from: string, to: string): Bounds {
  if (range === "all") return { start: null, end: null };
  if (range === "custom") {
    if (from && to && from > to) return { start: to, end: from };
    return { start: from || null, end: to || null };
  }
  const months = range === "3m" ? 3 : range === "6m" ? 6 : 12;
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  return { start: toIsoLocal(d), end: null };
}

function inBounds(date: string, b: Bounds): boolean {
  if (b.start && date < b.start) return false;
  if (b.end && date > b.end) return false;
  return true;
}

function avatarColor(name: string): string {
  const palette = [
    "#3b82f6",
    "#10b981",
    "#f59e0b",
    "#ec4899",
    "#8b5cf6",
    "#14b8a6",
    "#ef4444",
    "#0ea5e9",
    "#f97316",
    "#6366f1",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return palette[Math.abs(hash) % palette.length]!;
}

function txBadge(tx: Transaction): { label: string; chip: string } {
  if (tx.mode === "income") {
    return tx.flowType === "received"
      ? { label: "Income", chip: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300" }
      : {
          label: "Given",
          chip: "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300",
        };
  }
  return tx.flowType === "received"
    ? { label: "Borrowed", chip: "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300" }
    : {
        label: "Lent",
        chip: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
      };
}

interface ContactDetailDialogProps {
  contact: ContactSummary | null;
  onClose: () => void;
  onEdit: (tx: Transaction) => void;
  onAddIncome?: () => void;
}

export function ContactDetailDialog({
  contact,
  onClose,
  onEdit,
  onAddIncome,
}: ContactDetailDialogProps) {
  const { mode, categories, formatAmount, getSettledAmount, getSettlements, deleteTransaction } =
    useApp();
  const { confirm, dialog: confirmDialog } = useConfirm();
  const isIncome = mode === "income";
  const [settleTarget, setSettleTarget] = useState<Transaction | null>(null);
  const [actionType, setActionType] = useState<ContactActionType | null>(null);
  const [range, setRange] = useState<RangeKey>("all");
  const [customFrom, setCustomFrom] = useState<string>(() => startOfMonthIso());
  const [customTo, setCustomTo] = useState<string>(() => toIsoLocal(new Date()));

  const open = !!contact;

  const categoryColorMap = new Map<string, string>();
  categories.forEach((c) => categoryColorMap.set(c.name, c.color));

  if (!contact) {
    return (
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent />
      </Dialog>
    );
  }

  const color = avatarColor(contact.name);
  const netPositive = contact.net >= 0;
  const sortedTx = [...contact.transactions].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );

  // ---- Date range (affects period stats + history only) ----
  const bounds = periodBounds(range, customFrom, customTo);
  const periodTx = sortedTx.filter((t) => inBounds(t.date, bounds));
  const periodIn = periodTx
    .filter((t) => t.flowType === "received")
    .reduce((s, t) => s + t.amount, 0);
  const periodOut = periodTx
    .filter((t) => t.flowType === "given")
    .reduce((s, t) => s + t.amount, 0);
  const periodNet = periodIn - periodOut;

  // ---- All-time debt position (drives the hero + deduction) ----
  const lentTx = sortedTx.filter((t) => t.mode === "debt" && t.flowType === "given");
  const borrowedTx = sortedTx.filter((t) => t.mode === "debt" && t.flowType === "received");
  const hasDebt = sortedTx.some((t) => t.mode === "debt");
  // Check if this contact only has lent transactions (no borrowed debt at all)
  const isLentOnly = lentTx.length > 0 && borrowedTx.length === 0;

  // Amount already covered by payments. Fully-settled flags count as the full amount.
  const settledOf = (t: Transaction) =>
    t.isSettled ? t.amount : Math.min(t.amount, getSettledAmount(t.id));
  const totalLent = lentTx.reduce((s, t) => s + t.amount, 0);
  const receivedAll = lentTx.reduce((s, t) => s + settledOf(t), 0);
  const owedToYou = totalLent - receivedAll;
  const totalBorrowed = borrowedTx.reduce((s, t) => s + t.amount, 0);
  const paidAll = borrowedTx.reduce((s, t) => s + settledOf(t), 0);
  const youOwe = totalBorrowed - paidAll;
  const netOutstanding = owedToYou - youOwe;

  // ---- Period settlement totals (payments logged inside the selected range) ----
  const settlementsInPeriod = (txs: Transaction[]) =>
    txs.reduce(
      (s, t) =>
        s +
        getSettlements(t.id)
          .filter((st) => inBounds(st.date, bounds))
          .reduce((a, st) => a + st.amount, 0),
      0,
    );
  const periodReceived = settlementsInPeriod(lentTx);
  const periodPaid = settlementsInPeriod(borrowedTx);

  const rangeLabel =
    range === "custom"
      ? `${customFrom || "…"} → ${customTo || "…"}`
      : (RANGE_OPTIONS.find((r) => r.key === range)?.label ?? "All");

  // ---- Hero tone ----
  const heroLabel = !hasDebt
    ? "Net Balance"
    : isLentOnly
      ? owedToYou <= 0
        ? "All Received"
        : "Remaining to Receive"
      : netOutstanding > 0
        ? "Remaining to Receive"
        : netOutstanding < 0
          ? "Remaining to Pay"
          : "All Settled";
  const heroValue = isLentOnly
    ? owedToYou
    : hasDebt
      ? Math.abs(netOutstanding)
      : Math.abs(contact.net);
  const heroPositive = isLentOnly ? true : hasDebt ? netOutstanding >= 0 : contact.net >= 0;
  const heroTone =
    (isLentOnly ? owedToYou === 0 : netOutstanding === 0 && hasDebt)
      ? "muted"
      : heroPositive
        ? "emerald"
        : "rose";
  const heroToneClasses =
    heroTone === "emerald"
      ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/60"
      : heroTone === "rose"
        ? "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/60"
        : "bg-muted/40 border-border";
  const heroAccent =
    heroTone === "emerald"
      ? "text-emerald-600 dark:text-emerald-400"
      : heroTone === "rose"
        ? "text-rose-600 dark:text-rose-400"
        : "text-muted-foreground";
  const HeroIcon = heroPositive ? ArrowDownLeft : ArrowUpRight;

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-[560px] max-w-[calc(100vw-1.5rem)] p-4 sm:p-6 max-h-[90vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-1">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-white shadow-xs shrink-0"
                style={{ backgroundColor: color }}
              >
                {contact.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <DialogTitle className="text-lg font-bold text-foreground truncate">
                  {contact.name}
                </DialogTitle>
                <DialogDescription className="text-xs mt-0.5">
                  {contact.transactions.length} transaction
                  {contact.transactions.length === 1 ? "" : "s"} • All modes
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* HERO — Remaining to receive or pay */}
          <div className={`rounded-2xl border p-4 sm:p-5 text-center ${heroToneClasses}`}>
            <div
              className={`inline-flex items-center gap-1.5 mb-2 text-[10px] font-bold uppercase tracking-wider ${heroAccent}`}
            >
              <HeroIcon className="w-3.5 h-3.5" />
              {heroLabel}
            </div>
            <p className={`text-2xl sm:text-3xl font-extrabold ${heroAccent}`}>
              {heroTone === "muted" ? "" : heroPositive ? "+" : "-"}
              {formatAmount(heroValue)}
            </p>

            {/* Deduction breakdown (debt mode) */}
            {hasDebt && !isLentOnly && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 text-left">
                <div className="rounded-xl bg-card/80 border border-border px-3 py-2">
                  <p className="text-[9px] uppercase tracking-wider font-semibold text-muted-foreground">
                    Lent − Received
                  </p>
                  <p className="text-xs font-semibold text-foreground mt-0.5">
                    {formatAmount(totalLent)} <span className="text-muted-foreground">−</span>{" "}
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {formatAmount(receivedAll)}
                    </span>
                  </p>
                  <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                    = {formatAmount(owedToYou)} to receive
                  </p>
                </div>
                <div className="rounded-xl bg-card/80 border border-border px-3 py-2">
                  <p className="text-[9px] uppercase tracking-wider font-semibold text-muted-foreground">
                    Borrowed − Paid
                  </p>
                  <p className="text-xs font-semibold text-foreground mt-0.5">
                    {formatAmount(totalBorrowed)} <span className="text-muted-foreground">−</span>{" "}
                    <span className="text-amber-600 dark:text-amber-400">
                      {formatAmount(paidAll)}
                    </span>
                  </p>
                  <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400 mt-0.5">
                    = {formatAmount(youOwe)} to pay
                  </p>
                </div>
              </div>
            )}
            {isLentOnly && (
              <div className="rounded-xl bg-card/80 border border-border px-3 py-2 mt-3 text-left">
                <p className="text-[9px] uppercase tracking-wider font-semibold text-muted-foreground">
                  Total Lent − Received
                </p>
                <p className="text-xs font-semibold text-foreground mt-0.5">
                  {formatAmount(totalLent)} <span className="text-muted-foreground">−</span>{" "}
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {formatAmount(receivedAll)}
                  </span>
                </p>
                <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  = {formatAmount(owedToYou)} remaining to receive
                </p>
              </div>
            )}
            {!hasDebt && (
              <p className={`text-[11px] mt-1.5 ${heroAccent} font-medium`}>
                {heroPositive ? "Net received" : "Net given"} across all records
              </p>
            )}
          </div>

          {/* Quick Action Buttons */}
          {isIncome ? (
            onAddIncome && (
              <button
                type="button"
                onClick={onAddIncome}
                className="w-full flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-bold bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-300/60 dark:border-blue-800/60 transition-colors shadow-xs"
              >
                <ArrowDownLeft className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Add Income for this Category</span>
              </button>
            )
          ) : isLentOnly ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setActionType("settle")}
                className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-bold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-300/60 dark:border-emerald-800/60 transition-colors shadow-xs"
              >
                <HandCoins className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Record Received Payment</span>
              </button>
              <button
                type="button"
                onClick={() => setActionType("lend")}
                className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-bold bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 transition-colors shadow-xs"
              >
                <ArrowUpRight className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Lend More</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setActionType("settle")}
                className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-bold bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-300/60 dark:border-amber-800/60 transition-colors shadow-xs"
              >
                <HandCoins className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Settle / Pay</span>
              </button>
              <button
                type="button"
                onClick={() => setActionType("borrow")}
                className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-bold bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900 transition-colors shadow-xs"
              >
                <ArrowDownLeft className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                <span>Borrow</span>
              </button>
              <button
                type="button"
                onClick={() => setActionType("lend")}
                className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-bold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900 transition-colors shadow-xs"
              >
                <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Lend</span>
              </button>
            </div>
          )}

          {/* Date range selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                <Calendar className="w-3.5 h-3.5" />
                Period · {rangeLabel}
              </div>
              <div
                className="inline-flex p-0.5 rounded-lg bg-muted border border-border"
                role="tablist"
                aria-label="Date range"
              >
                {RANGE_OPTIONS.map((r) => {
                  const active = r.key === range;
                  return (
                    <button
                      key={r.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setRange(r.key)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors ${
                        active
                          ? "bg-card text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {r.label}
                    </button>
                  );
                })}
              </div>
            </div>
            {range === "custom" && (
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                    From
                  </span>
                  <input
                    type="date"
                    value={customFrom}
                    max={customTo || undefined}
                    onChange={(e) => setCustomFrom(e.target.value)}
                    className="w-full h-9 px-2 rounded-lg border border-input bg-background text-xs"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                    To
                  </span>
                  <input
                    type="date"
                    value={customTo}
                    min={customFrom || undefined}
                    onChange={(e) => setCustomTo(e.target.value)}
                    className="w-full h-9 px-2 rounded-lg border border-input bg-background text-xs"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Period stats */}
          <div className="grid grid-cols-3 gap-2">
            <div className="text-center px-2 py-2 rounded-lg bg-muted/30">
              <div className="flex items-center justify-center gap-1 mb-0.5">
                <ArrowDownLeft className="w-3 h-3 text-muted-foreground" />
                <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold">
                  In
                </span>
              </div>
              <p className="text-xs font-semibold text-muted-foreground truncate">
                {formatAmount(periodIn)}
              </p>
            </div>
            <div className="text-center px-2 py-2 rounded-lg bg-muted/30 border-x border-border">
              <div className="flex items-center justify-center gap-1 mb-0.5">
                <ArrowUpRight className="w-3 h-3 text-muted-foreground" />
                <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold">
                  Out
                </span>
              </div>
              <p className="text-xs font-semibold text-muted-foreground truncate">
                {formatAmount(periodOut)}
              </p>
            </div>
            <div className="text-center px-2 py-2 rounded-lg bg-muted/30">
              <div className="flex items-center justify-center gap-1 mb-0.5">
                <ArrowRightLeft className="w-3 h-3 text-muted-foreground" />
                <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold">
                  Net
                </span>
              </div>
              <p
                className={`text-xs font-semibold truncate ${
                  periodNet >= 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {periodNet >= 0 ? "+" : "-"}
                {formatAmount(Math.abs(periodNet))}
              </p>
            </div>
          </div>

          {/* Received / Paid in period (debt mode) */}
          {hasDebt && !isLentOnly && (
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30">
                <div className="min-w-0">
                  <p className="text-[9px] uppercase tracking-wider text-emerald-700 dark:text-emerald-300 font-semibold">
                    Received
                  </p>
                  <p className="text-[10px] text-muted-foreground">from them</p>
                </div>
                <p className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 truncate">
                  {formatAmount(periodReceived)}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/30">
                <div className="min-w-0">
                  <p className="text-[9px] uppercase tracking-wider text-amber-700 dark:text-amber-300 font-semibold">
                    Paid
                  </p>
                  <p className="text-[10px] text-muted-foreground">to them</p>
                </div>
                <p className="text-sm font-extrabold text-amber-600 dark:text-amber-400 truncate">
                  {formatAmount(periodPaid)}
                </p>
              </div>
            </div>
          )}
          {isLentOnly && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30">
              <div className="min-w-0">
                <p className="text-[9px] uppercase tracking-wider text-emerald-700 dark:text-emerald-300 font-semibold">
                  Repayments Received in Period
                </p>
                <p className="text-[10px] text-muted-foreground">repaid by {contact.name}</p>
              </div>
              <p className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 truncate">
                {formatAmount(periodReceived)}
              </p>
            </div>
          )}

          {/* Transaction list */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-2.5">
              <h4 className="text-sm font-bold text-foreground">History</h4>
              <span className="text-[11px] text-muted-foreground">
                {periodTx.length} of {sortedTx.length} entries
              </span>
            </div>

            {sortedTx.length === 0 ? (
              <div className="py-8 text-center">
                <Inbox className="w-6 h-6 mx-auto text-muted-foreground mb-2" />
                <p className="text-xs text-muted-foreground">No transactions for this contact.</p>
              </div>
            ) : periodTx.length === 0 ? (
              <div className="py-8 text-center">
                <Inbox className="w-6 h-6 mx-auto text-muted-foreground mb-2" />
                <p className="text-xs text-muted-foreground">No transactions in this period.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[44vh] overflow-y-auto pr-1">
                {periodTx.map((tx) => {
                  const catColor = categoryColorMap.get(tx.category) || "#3b82f6";
                  const sa = getSettledAmount(tx.id);
                  const badge = txBadge(tx);
                  const isIn = tx.flowType === "received";
                  return (
                    <div
                      key={tx.id}
                      className="flex items-center gap-3 p-2.5 rounded-xl border border-border bg-card hover:shadow-xs transition-shadow"
                    >
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                        style={{ backgroundColor: catColor + "22" }}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: catColor }}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-foreground truncate max-w-[140px]">
                            {tx.title}
                          </span>
                          <span
                            className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${badge.chip}`}
                          >
                            {badge.label}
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
                          <span>•</span>
                          <span className="truncate max-w-[90px]">
                            <CategoryLink name={tx.category} />
                          </span>
                          {tx.paymentMethod && (
                            <span className="flex items-center gap-1 truncate max-w-[80px]">
                              <CreditCard className="w-3 h-3" />
                              {tx.paymentMethod}
                            </span>
                          )}
                        </div>
                        {tx.notes && (
                          <p className="text-[11px] text-muted-foreground italic mt-1 truncate">
                            &ldquo;{tx.notes}&rdquo;
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <p
                          className={`text-sm font-bold ${
                            isIn
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {isIn ? "+" : "-"}
                          {formatAmount(tx.amount)}
                        </p>
                        <div className="flex items-center gap-1">
                          {tx.mode === "debt" && (
                            <button
                              onClick={() => setSettleTarget(tx)}
                              className="text-[10px] font-semibold px-2 py-1 rounded border border-amber-300 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:border-amber-800 dark:text-amber-300 flex items-center gap-1"
                            >
                              <HandCoins className="w-3 h-3" />
                              {sa <= 0 ? "Settle" : tx.isSettled ? "Done" : formatAmount(sa)}
                            </button>
                          )}
                          <button
                            onClick={() => onEdit(tx)}
                            className="p-1.5 text-muted-foreground hover:text-blue-600 rounded-lg hover:bg-muted transition-colors"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={async () => {
                              const ok = await confirm({
                                title: "Delete transaction?",
                                description: `Are you sure you want to delete "${tx.title}" (${formatAmount(tx.amount)})? This cannot be undone.`,
                                confirmLabel: "Delete",
                              });
                              if (ok) {
                                deleteTransaction(tx.id);
                              }
                            }}
                            className="p-1.5 text-muted-foreground hover:text-rose-600 rounded-lg hover:bg-muted transition-colors"
                            title="Delete transaction"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

      <ContactActionDialog
        open={!!actionType}
        onOpenChange={(o) => !o && setActionType(null)}
        contactName={contact.name}
        defaultAction={actionType ?? "settle"}
      />
    </>
  );
}
