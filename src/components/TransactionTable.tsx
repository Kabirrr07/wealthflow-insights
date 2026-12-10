import { useState } from "react";
import {
  Trash2,
  Edit2,
  Calendar,
  CreditCard,
  User,
  Clock,
  Layers,
  Plus,
  HandCoins,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ScrollText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useApp, type Transaction, type Settlement } from "@/lib/store";
import { SettlementDialog } from "@/components/SettlementDialog";
import { ContactLink } from "@/components/ContactModalProvider";
import { CategoryLink } from "@/components/CategoryModalProvider";

interface TransactionTableProps {
  transactions: Transaction[];
  mode: "income" | "debt";
  formatAmount: (val: number) => string;
  categoryColorMap: Map<string, string>;
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => void;
  onOpenAddModal: () => void;
}

export function TransactionTable({
  transactions,
  mode,
  formatAmount,
  categoryColorMap,
  onEdit,
  onDelete,
  onOpenAddModal,
}: TransactionTableProps) {
  const isIncome = mode === "income";
  const { getSettledAmount, getSettlements } = useApp();
  const [settleTarget, setSettleTarget] = useState<Transaction | null>(null);

  // Split debt transactions into active Borrowed (received, not settled),
  // active Lent (given, not settled), and a settled "Paid & received" group.
  const borrowedActive = transactions.filter((t) => t.flowType === "received" && !t.isSettled);
  const lentActive = transactions.filter((t) => t.flowType === "given" && !t.isSettled);
  const settledTx = transactions.filter((t) => t.isSettled);

  if (transactions.length === 0) {
    return (
      <div className="p-12 sm:p-16 text-center text-muted-foreground">
        <div className="inline-flex p-3 rounded-full bg-muted text-muted-foreground mb-3">
          <Layers className="w-6 h-6" />
        </div>
        <p className="text-base font-semibold text-foreground">
          No {isIncome ? "incomes" : "debts"} found for the selected period.
        </p>
        <p className="text-xs text-muted-foreground mt-1 mb-5">
          Try switching your date range, reset filters, or add a new transaction.
        </p>
        <Button
          size="sm"
          onClick={onOpenAddModal}
          className={isIncome ? "bg-blue-600 text-white text-xs" : "bg-rose-600 text-white text-xs"}
        >
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          Add {isIncome ? "Income" : "Debt"}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {isIncome ? (
        <TransactionGroup
          transactions={transactions}
          mode={mode}
          formatAmount={formatAmount}
          categoryColorMap={categoryColorMap}
          onEdit={onEdit}
          onDelete={onDelete}
          getSettledAmount={getSettledAmount}
          getSettlements={getSettlements}
          setSettleTarget={setSettleTarget}
          showSectionHeader={false}
        />
      ) : (
        <>
          {borrowedActive.length > 0 && (
            <TransactionGroup
              transactions={borrowedActive}
              mode={mode}
              formatAmount={formatAmount}
              categoryColorMap={categoryColorMap}
              onEdit={onEdit}
              onDelete={onDelete}
              getSettledAmount={getSettledAmount}
              getSettlements={getSettlements}
              setSettleTarget={setSettleTarget}
              sectionLabel="Borrowed — Outstanding"
              sectionIcon={<ArrowDownLeft className="w-4 h-4" />}
              sectionColor="rose"
            />
          )}
          {lentActive.length > 0 && (
            <TransactionGroup
              transactions={lentActive}
              mode={mode}
              formatAmount={formatAmount}
              categoryColorMap={categoryColorMap}
              onEdit={onEdit}
              onDelete={onDelete}
              getSettledAmount={getSettledAmount}
              getSettlements={getSettlements}
              setSettleTarget={setSettleTarget}
              sectionLabel="Lent — Outstanding"
              sectionIcon={<ArrowUpRight className="w-4 h-4" />}
              sectionColor="blue"
            />
          )}
          {settledTx.length > 0 && (
            <TransactionGroup
              transactions={settledTx}
              mode={mode}
              formatAmount={formatAmount}
              categoryColorMap={categoryColorMap}
              onEdit={onEdit}
              onDelete={onDelete}
              getSettledAmount={getSettledAmount}
              getSettlements={getSettlements}
              setSettleTarget={setSettleTarget}
              sectionLabel="Paid & Received — Settled"
              sectionIcon={<CheckCircle2 className="w-4 h-4" />}
              sectionColor="emerald"
              dimmed
            />
          )}
        </>
      )}
      <SettlementDialog
        open={!!settleTarget}
        onOpenChange={(o) => !o && setSettleTarget(null)}
        transaction={settleTarget}
      />
    </div>
  );
}

interface TransactionGroupProps {
  transactions: Transaction[];
  mode: "income" | "debt";
  formatAmount: (val: number) => string;
  categoryColorMap: Map<string, string>;
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => void;
  getSettledAmount: (id: string) => number;
  getSettlements: (id: string) => Settlement[];
  setSettleTarget: (tx: Transaction | null) => void;
  showSectionHeader?: boolean;
  sectionLabel?: string;
  sectionIcon?: React.ReactNode;
  sectionColor?: "rose" | "blue" | "emerald";
  dimmed?: boolean;
}

type LoggedSettlement = Settlement & { txTitle: string; txFlow: "received" | "given" };

function TransactionGroup({
  transactions,
  mode,
  formatAmount,
  categoryColorMap,
  onEdit,
  onDelete,
  getSettledAmount,
  getSettlements,
  setSettleTarget,
  showSectionHeader = true,
  sectionLabel,
  sectionIcon,
  sectionColor = "rose",
  dimmed = false,
}: TransactionGroupProps) {
  const isIncome = mode === "income";
  const [showLog, setShowLog] = useState(false);
  const totalAmount = transactions.reduce((s, t) => s + t.amount, 0);
  const totalSettled = transactions.reduce((s, t) => s + getSettledAmount(t.id), 0);

  const colorClasses = {
    rose: {
      header: "text-rose-600 dark:text-rose-400",
      border: "border-rose-200 dark:border-rose-900/50",
      bg: "bg-rose-50/60 dark:bg-rose-950/20",
      chip: "bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300",
    },
    blue: {
      header: "text-blue-600 dark:text-blue-400",
      border: "border-blue-200 dark:border-blue-900/50",
      bg: "bg-blue-50/60 dark:bg-blue-950/20",
      chip: "bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300",
    },
    emerald: {
      header: "text-emerald-600 dark:text-emerald-400",
      border: "border-emerald-200 dark:border-emerald-900/50",
      bg: "bg-emerald-50/60 dark:bg-emerald-950/20",
      chip: "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300",
    },
  };
  const cc = colorClasses[sectionColor];

  // Collect every settlement tied to this group's transactions, newest first.
  const groupSettlements: LoggedSettlement[] = isIncome
    ? []
    : transactions
        .flatMap((t) =>
          getSettlements(t.id).map((s) => ({
            ...s,
            txTitle: t.title,
            txFlow: t.flowType ?? "received",
          })),
        )
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const logLabel =
    sectionColor === "rose"
      ? "Payments Made"
      : sectionColor === "blue"
        ? "Receipts Received"
        : "Settlement Log";

  return (
    <div>
      {/* Section header */}
      {showSectionHeader && (
        <div
          className={`flex items-center justify-between gap-3 px-4 sm:px-5 py-3 rounded-xl border ${cc.border} ${cc.bg} mb-3`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`p-1.5 rounded-lg ${cc.chip} flex items-center justify-center shrink-0`}
            >
              {sectionIcon}
            </span>
            <div className="min-w-0">
              <h3 className={`text-sm font-bold ${cc.header} truncate`}>{sectionLabel}</h3>
              <p className="text-[11px] text-muted-foreground">
                {transactions.length} record{transactions.length !== 1 ? "s" : ""}
                {!isIncome && totalSettled > 0 && <> • Paid {formatAmount(totalSettled)}</>}
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            {dimmed ? (
              <>
                <p className={`text-base font-extrabold ${cc.header}`}>
                  {formatAmount(totalAmount)}
                </p>
                <p className="text-[10px] text-muted-foreground">settled &amp; collected</p>
              </>
            ) : (
              <>
                <p className={`text-base font-extrabold ${cc.header}`}>
                  {formatAmount(Math.max(0, totalAmount - totalSettled))}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  remaining of {formatAmount(totalAmount)}
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {/* Table Header (Desktop) */}
      <div className="hidden md:grid grid-cols-12 gap-3 px-6 py-3.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider bg-muted/30 border border-border rounded-t-xl items-center">
        <div className="col-span-4">Title & Details</div>
        <div className="col-span-2">Category & Channel</div>
        <div className="col-span-2">Date</div>
        <div className="col-span-2 text-right">Amount</div>
        <div className="col-span-2 text-right pr-1">Actions</div>
      </div>

      {/* Table Rows */}
      <div
        className={`divide-y divide-border border border-t-0 border-border ${
          showSectionHeader ? "rounded-b-xl" : "rounded-xl"
        } overflow-hidden ${dimmed ? "opacity-60" : ""}`}
      >
        {transactions.map((tx) => {
          const catColor = categoryColorMap.get(tx.category) || "#3b82f6";
          const settledAmt = getSettledAmount(tx.id);
          const remaining = Math.max(0, tx.amount - settledAmt);

          return (
            <div
              key={tx.id}
              className={`px-4 sm:px-6 py-4 flex flex-col md:grid md:grid-cols-12 gap-3 md:gap-4 md:items-center transition-colors ${
                dimmed ? "hover:bg-muted/20" : "hover:bg-muted/40"
              }`}
            >
              {/* Mobile layout: avatar + title + amount */}
              <div className="flex md:hidden items-start gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-bold text-white shadow-xs text-sm"
                  style={{ backgroundColor: catColor }}
                >
                  {tx.title.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-semibold text-foreground truncate">{tx.title}</h4>
                    {tx.isSettled && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                        Settled
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5 flex-wrap">
                    <span className="font-medium text-foreground/80 flex items-center gap-1">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: catColor }}
                      />
                      <CategoryLink name={tx.category} />
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {tx.date}
                    </span>
                  </div>
                  {(tx.counterparty || tx.paymentMethod || tx.dueDate) && (
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-1 flex-wrap">
                      {tx.counterparty && (
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          <ContactLink
                            name={tx.counterparty}
                            className="truncate max-w-[120px] text-foreground/80 font-medium"
                          />
                        </span>
                      )}
                      {tx.paymentMethod && (
                        <span className="flex items-center gap-1">
                          <CreditCard className="w-3 h-3" />
                          {tx.paymentMethod}
                        </span>
                      )}
                      {tx.dueDate && (
                        <span className="text-rose-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Due {tx.dueDate}
                        </span>
                      )}
                    </div>
                  )}
                  {tx.notes && (
                    <p className="text-[11px] text-muted-foreground italic mt-1 truncate max-w-full">
                      &ldquo;{tx.notes}&rdquo;
                    </p>
                  )}
                  {tx.tags && tx.tags.length > 0 && (
                    <div className="flex items-center gap-1 mt-1.5 flex-wrap">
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
                {/* Amount on mobile */}
                <div className="flex flex-col items-end shrink-0 pl-1">
                  <p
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
                  </p>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                    {tx.flowType === "received"
                      ? isIncome
                        ? "Received"
                        : "Borrowed"
                      : isIncome
                        ? "Given"
                        : "Lent"}
                  </p>
                </div>
              </div>

              {/* Mobile action row */}
              <div className="flex md:hidden items-center justify-end gap-1.5 pt-2 border-t border-border/50 mt-1 flex-wrap">
                {mode === "debt" && !tx.isSettled && (
                  <button
                    onClick={() => setSettleTarget(tx)}
                    className="text-[11px] font-semibold px-2.5 py-1 rounded-md border transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1.5 border-amber-300 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-300"
                  >
                    <HandCoins className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {settledAmt <= 0
                        ? "Record Payment"
                        : `${formatAmount(settledAmt)} / ${formatAmount(tx.amount)}`}
                    </span>
                  </button>
                )}
                {mode === "debt" && tx.isSettled && (
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-md border border-emerald-300 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5 shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Settled
                  </span>
                )}
                <button
                  onClick={() => onEdit(tx)}
                  className="p-1.5 text-muted-foreground hover:text-blue-600 rounded-lg hover:bg-muted transition-colors cursor-pointer"
                  title="Edit transaction"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onDelete(tx.id)}
                  className="p-1.5 text-muted-foreground hover:text-rose-600 rounded-lg hover:bg-muted transition-colors cursor-pointer"
                  title="Delete transaction"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Desktop: Title & Counterparty & Tags */}
              <div className="hidden md:flex col-span-4 items-start gap-3 min-w-0">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-bold text-white shadow-xs text-xs mt-0.5"
                  style={{ backgroundColor: catColor }}
                >
                  {tx.title.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-semibold text-foreground truncate">{tx.title}</h4>
                    {tx.isSettled && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                        Settled
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5 flex-wrap">
                    {tx.counterparty && (
                      <span className="font-medium text-foreground/80 flex items-center gap-1">
                        <User className="w-3 h-3 text-muted-foreground" />
                        <ContactLink name={tx.counterparty} className="truncate max-w-[200px]" />
                      </span>
                    )}
                    {tx.notes && (
                      <span className="truncate max-w-[200px] text-muted-foreground italic">
                        &ldquo;{tx.notes}&rdquo;
                      </span>
                    )}
                  </div>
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
              </div>

              {/* Desktop: Category & Channel */}
              <div className="hidden md:flex col-span-2 flex-col gap-0.5">
                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: catColor }}
                  />
                  <CategoryLink name={tx.category} />
                </span>
                {tx.paymentMethod && (
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <CreditCard className="w-3 h-3" />
                    {tx.paymentMethod}
                  </span>
                )}
              </div>

              {/* Desktop: Date */}
              <div className="hidden md:flex col-span-2 text-xs text-muted-foreground flex-col">
                <span className="font-medium text-foreground flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-muted-foreground" />
                  {tx.date}
                </span>
                {tx.dueDate && (
                  <span className="text-[11px] text-rose-500 flex items-center gap-1 mt-0.5">
                    <Clock className="w-3 h-3" /> Due {tx.dueDate}
                  </span>
                )}
              </div>

              {/* Desktop: Amount */}
              <div className="hidden md:block col-span-2 md:text-right">
                <p
                  className={`text-sm font-bold truncate ${
                    tx.flowType === "received"
                      ? isIncome
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                      : "text-blue-600 dark:text-blue-400"
                  }`}
                >
                  {tx.flowType === "received" ? "+" : "-"}
                  {formatAmount(tx.amount)}
                </p>
                {mode === "debt" && settledAmt > 0 && (
                  <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold truncate">
                    Paid {formatAmount(settledAmt)}
                  </p>
                )}
                {mode === "debt" && remaining > 0 && !tx.isSettled && (
                  <p className="text-[10px] text-amber-600 dark:text-amber-400 font-medium truncate">
                    Due {formatAmount(remaining)}
                  </p>
                )}
              </div>

              {/* Desktop: Actions */}
              <div className="hidden md:flex col-span-2 items-center justify-end gap-1.5 shrink-0">
                {mode === "debt" && !tx.isSettled && (
                  <button
                    onClick={() => setSettleTarget(tx)}
                    className="text-[11px] font-semibold px-2.5 py-1 rounded-md border transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1 border-amber-300 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-300 hover:bg-amber-100"
                    title="Record a payment — full or partial"
                  >
                    <HandCoins className="w-3.5 h-3.5 shrink-0" />
                    <span className="whitespace-nowrap">
                      {settledAmt <= 0
                        ? "Record Payment"
                        : `${formatAmount(settledAmt)} / ${formatAmount(tx.amount)}`}
                    </span>
                  </button>
                )}
                {mode === "debt" && tx.isSettled && (
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-md border border-emerald-300 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Settled
                  </span>
                )}

                <button
                  onClick={() => onEdit(tx)}
                  className="p-1.5 text-muted-foreground hover:text-blue-600 rounded-lg hover:bg-muted transition-colors cursor-pointer shrink-0"
                  title="Edit transaction"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={() => onDelete(tx.id)}
                  className="p-1.5 text-muted-foreground hover:text-rose-600 rounded-lg hover:bg-muted transition-colors cursor-pointer shrink-0"
                  title="Delete transaction"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Payment / Receipt log — debt mode only, collapsible audit trail */}
      {!isIncome && groupSettlements.length > 0 && (
        <div className="mt-3 rounded-xl border border-border bg-muted/20 overflow-hidden">
          <button
            onClick={() => setShowLog((v) => !v)}
            className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-semibold text-muted-foreground hover:bg-muted/40 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <ScrollText className={`w-3.5 h-3.5 ${cc.header}`} />
              {logLabel}
              <span className="text-muted-foreground/70 font-normal">
                · {groupSettlements.length} {groupSettlements.length === 1 ? "entry" : "entries"}
              </span>
            </span>
            <span className="flex items-center gap-2">
              <span className={`font-bold ${cc.header}`}>
                {formatAmount(groupSettlements.reduce((s, x) => s + x.amount, 0))}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${showLog ? "rotate-180" : ""}`}
              />
            </span>
          </button>
          {showLog && (
            <div className="divide-y divide-border/60 max-h-72 overflow-y-auto">
              {groupSettlements.map((s) => {
                const isOutflow = s.txFlow === "received";
                return (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-medium text-foreground truncate block">
                        {s.txTitle}
                      </span>
                      <span className="text-muted-foreground flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {s.date}
                        </span>
                        {s.note && (
                          <span className="italic truncate max-w-[180px]">· {s.note}</span>
                        )}
                      </span>
                    </div>
                    <span
                      className={`font-bold shrink-0 whitespace-nowrap ${
                        isOutflow
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      {isOutflow ? "−" : "+"}
                      {formatAmount(s.amount)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
