import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  User,
  CreditCard,
  Clock,
  Edit2,
  Trash2,
  HandCoins,
  CheckCircle2,
  type LucideIcon,
} from "lucide-react";
import type { Transaction, TransactionType, Mode } from "@/lib/store";
import { ContactLink } from "@/components/ContactModalProvider";

export type TxTypeKey = "all" | "income_received" | "income_given" | "debt_borrowed" | "debt_lent";

export interface TypeMeta {
  key: Exclude<TxTypeKey, "all">;
  label: string;
  short: string;
  icon: LucideIcon;
  accent: string;
  text: string;
  chip: string;
  sign: "+" | "-";
}

export const TYPE_META: Record<Exclude<TxTypeKey, "all">, TypeMeta> = {
  income_received: {
    key: "income_received",
    label: "Income Received",
    short: "Income",
    icon: ArrowDownLeft,
    accent: "#3b82f6",
    text: "text-blue-600 dark:text-blue-400",
    chip: "bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300",
    sign: "+",
  },
  income_given: {
    key: "income_given",
    label: "Income Given",
    short: "Given",
    icon: ArrowUpRight,
    accent: "#8b5cf6",
    text: "text-violet-600 dark:text-violet-400",
    chip: "bg-violet-100 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300",
    sign: "-",
  },
  debt_borrowed: {
    key: "debt_borrowed",
    label: "Borrowed",
    short: "Borrowed",
    icon: ArrowDownLeft,
    accent: "#f43f5e",
    text: "text-rose-600 dark:text-rose-400",
    chip: "bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300",
    sign: "+",
  },
  debt_lent: {
    key: "debt_lent",
    label: "Lent",
    short: "Lent",
    icon: ArrowUpRight,
    accent: "#10b981",
    text: "text-emerald-600 dark:text-emerald-400",
    chip: "bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300",
    sign: "-",
  },
};

export function classifyTx(tx: Transaction): Exclude<TxTypeKey, "all"> {
  if (tx.mode === "income") return tx.flowType === "received" ? "income_received" : "income_given";
  return tx.flowType === "received" ? "debt_borrowed" : "debt_lent";
}

export function modeAndFlowForType(typeKey: Exclude<TxTypeKey, "all">): {
  mode: Mode;
  flowType: TransactionType;
} {
  switch (typeKey) {
    case "income_received":
      return { mode: "income", flowType: "received" };
    case "income_given":
      return { mode: "income", flowType: "given" };
    case "debt_borrowed":
      return { mode: "debt", flowType: "received" };
    case "debt_lent":
      return { mode: "debt", flowType: "given" };
  }
}

interface TxCardProps {
  tx: Transaction;
  typeKey: Exclude<TxTypeKey, "all">;
  formatAmount: (val: number) => string;
  categoryColorMap: Map<string, string>;
  getSettledAmount: (id: string) => number;
  onEdit: () => void;
  onDelete: () => void;
  onSettle: () => void;
}

export function TxCard({
  tx,
  typeKey,
  formatAmount,
  categoryColorMap,
  getSettledAmount,
  onEdit,
  onDelete,
  onSettle,
}: TxCardProps) {
  const meta = TYPE_META[typeKey];
  const catColor = categoryColorMap.get(tx.category) || meta.accent;
  const settledAmt = getSettledAmount(tx.id);
  const remaining = Math.max(0, tx.amount - settledAmt);
  const isDebt = typeKey === "debt_borrowed" || typeKey === "debt_lent";
  const Icon = meta.icon;

  return (
    <div
      className={`rounded-2xl border bg-card shadow-xs overflow-hidden transition-all hover:shadow-md ${
        tx.isSettled ? "opacity-60" : ""
      }`}
      style={{ borderLeftColor: meta.accent, borderLeftWidth: "4px" }}
    >
      <div className="px-4 sm:px-5 py-4">
        <div className="flex items-start gap-3">
          {/* Type-colored avatar */}
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
            style={{ backgroundColor: `${meta.accent}1a` }}
          >
            <Icon className="w-5 h-5 shrink-0" style={{ color: meta.accent }} />
          </div>

          <div className="min-w-0 flex-1">
            {/* Title + type badge */}
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-sm font-semibold text-foreground truncate">{tx.title}</h4>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${meta.chip} shrink-0`}
              >
                {meta.short}
              </span>
              {tx.isSettled && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 shrink-0">
                  Settled
                </span>
              )}
            </div>

            {/* Meta row */}
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1 flex-wrap">
              <span className="font-medium flex items-center gap-1">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: catColor }}
                />
                <ContactLink name={tx.category} />
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {tx.date}
              </span>
            </div>

            {/* Extra meta */}
            {(tx.counterparty || tx.paymentMethod || tx.dueDate) && (
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-1 flex-wrap">
                {tx.counterparty && (
                  <span className="flex items-center gap-1">
                    <User className="w-3 h-3" />
                    <ContactLink name={tx.counterparty} className="truncate max-w-[120px]" />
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

            {/* Notes + tags */}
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

            {/* Debt settled/due inline */}
            {isDebt && settledAmt > 0 && (
              <div className="flex items-center gap-3 mt-2 text-[11px]">
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  Paid {formatAmount(settledAmt)}
                </span>
                {!tx.isSettled && remaining > 0 && (
                  <span className="text-amber-600 dark:text-amber-400 font-medium">
                    Due {formatAmount(remaining)}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Amount + actions */}
          <div className="flex flex-col items-end shrink-0 gap-2">
            <p className={`text-sm sm:text-base font-bold whitespace-nowrap ${meta.text}`}>
              {meta.sign}
              {formatAmount(tx.amount)}
            </p>
            <div className="flex items-center gap-1">
              {isDebt && !tx.isSettled && (
                <button
                  onClick={onSettle}
                  className="text-[11px] font-semibold px-2 py-1 rounded-md border border-amber-300 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-300 hover:bg-amber-100 transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1"
                  title="Record a payment"
                >
                  <HandCoins className="w-3 h-3" />
                  <span className="hidden sm:inline">Pay</span>
                </button>
              )}
              <button
                onClick={onEdit}
                className="p-1.5 text-muted-foreground hover:text-blue-600 rounded-lg hover:bg-muted transition-colors cursor-pointer"
                title="Edit"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={onDelete}
                className="p-1.5 text-muted-foreground hover:text-rose-600 rounded-lg hover:bg-muted transition-colors cursor-pointer"
                title="Delete"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export { CheckCircle2 };
