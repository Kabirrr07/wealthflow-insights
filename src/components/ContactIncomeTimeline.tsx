import { useMemo, useState } from "react";
import { TrendingUp } from "lucide-react";
import type { Transaction } from "@/lib/store";

type RangeKey = "3" | "6" | "12" | "all";

const RANGES: { key: RangeKey; label: string; months: number }[] = [
  { key: "3", label: "3M", months: 3 },
  { key: "6", label: "6M", months: 6 },
  { key: "12", label: "12M", months: 12 },
  { key: "all", label: "All", months: 0 },
];

interface MonthBucket {
  key: string;
  label: string;
  fullLabel: string;
  amount: number;
  count: number;
}

function monthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

interface ContactIncomeTimelineProps {
  transactions: Transaction[];
  formatAmount: (amount: number) => string;
}

/**
 * Per-contact "income over time" mini chart with its own range selector.
 * Buckets received income by the calendar month of the transaction date
 * (read from the YYYY-MM-DD string, so no timezone shifting).
 */
export function ContactIncomeTimeline({ transactions, formatAmount }: ContactIncomeTimelineProps) {
  const [range, setRange] = useState<RangeKey>("12");

  const data = useMemo(() => {
    const received = transactions.filter(
      (t) => t.flowType === "received" && typeof t.date === "string" && t.date.length >= 7,
    );

    const now = new Date();
    const preset = RANGES.find((r) => r.key === range) ?? RANGES[2]!;

    let start: Date;
    if (preset.months > 0) {
      start = new Date(now.getFullYear(), now.getMonth() - (preset.months - 1), 1);
    } else {
      const earliest = received.reduce<string | null>(
        (min, t) => (min === null || t.date < min ? t.date : min),
        null,
      );
      start = earliest
        ? new Date(Number(earliest.slice(0, 4)), Number(earliest.slice(5, 7)) - 1, 1)
        : new Date(now.getFullYear(), now.getMonth(), 1);
    }
    const end = new Date(now.getFullYear(), now.getMonth(), 1);

    const buckets = new Map<string, { amount: number; count: number }>();
    const months: MonthBucket[] = [];
    const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
    let guard = 0;
    while (cursor <= end && guard < 240) {
      const key = monthKey(cursor);
      months.push({
        key,
        label: cursor.toLocaleString("en-US", { month: "short" }),
        fullLabel: cursor.toLocaleString("en-US", { month: "long", year: "numeric" }),
        amount: 0,
        count: 0,
      });
      buckets.set(key, { amount: 0, count: 0 });
      cursor.setMonth(cursor.getMonth() + 1);
      guard++;
    }

    const startKey = months[0]?.key ?? "";
    const endKey = months[months.length - 1]?.key ?? "";
    received.forEach((t) => {
      const key = t.date.slice(0, 7);
      if (key < startKey || key > endKey) return;
      const b = buckets.get(key);
      if (!b) return;
      b.amount += t.amount;
      b.count += 1;
    });

    months.forEach((m) => {
      const b = buckets.get(m.key);
      if (b) {
        m.amount = b.amount;
        m.count = b.count;
      }
    });

    // Year hint on January and the first bar so the axis reads correctly across years
    const withLabels = months.map((m, i) => {
      const isJan = m.key.endsWith("-01");
      return {
        ...m,
        label: i === 0 || isJan ? `${m.label} '${m.key.slice(2, 4)}` : m.label,
      };
    });

    const total = withLabels.reduce((s, m) => s + m.amount, 0);
    const count = withLabels.reduce((s, m) => s + m.count, 0);
    const avg = withLabels.length > 0 ? total / withLabels.length : 0;
    const best = withLabels.reduce<MonthBucket | null>(
      (top, m) => (m.amount > 0 && (!top || m.amount > top.amount) ? m : top),
      null,
    );
    const max = Math.max(1, ...withLabels.map((m) => m.amount));

    return { months: withLabels, total, count, avg, best, max };
  }, [transactions, range]);

  return (
    <div className="border-t border-border bg-muted/10 px-3 sm:px-4 py-3">
      <div className="flex items-center justify-between gap-2 mb-2.5 flex-wrap">
        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          <TrendingUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          Income over time
        </div>
        <div
          className="inline-flex p-0.5 rounded-lg bg-muted border border-border"
          role="tablist"
          aria-label="Time range"
        >
          {RANGES.map((r) => {
            const active = r.key === range;
            return (
              <button
                key={r.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={(e) => {
                  e.stopPropagation();
                  setRange(r.key);
                }}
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

      {/* Bars */}
      <div className="flex items-end gap-1">
        {data.months.map((m) => {
          const pct = m.amount > 0 ? Math.max(6, (m.amount / data.max) * 100) : 2;
          return (
            <div
              key={m.key}
              className="flex-1 min-w-0 flex flex-col items-center gap-1"
              title={`${m.fullLabel}: ${formatAmount(m.amount)} · ${m.count} entr${
                m.count === 1 ? "y" : "ies"
              }`}
            >
              <div className="w-full h-16 sm:h-20 flex items-end">
                <div
                  className={`w-full rounded-t-md transition-all duration-500 ${
                    m.amount > 0
                      ? "bg-gradient-to-t from-emerald-600 to-emerald-400 dark:from-emerald-700 dark:to-emerald-400"
                      : "bg-muted-foreground/20"
                  }`}
                  style={{ height: `${pct}%` }}
                />
              </div>
              <span className="text-[8px] sm:text-[9px] text-muted-foreground leading-none whitespace-nowrap truncate w-full text-center">
                {m.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Range stats */}
      <div className="grid grid-cols-3 gap-2 mt-3">
        <div className="rounded-lg bg-card border border-border px-2 py-1.5 min-w-0">
          <p className="text-[9px] uppercase tracking-wider font-semibold text-muted-foreground">
            Total
          </p>
          <p className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 truncate">
            {formatAmount(data.total)}
          </p>
          <p className="text-[9px] text-muted-foreground">
            {data.count} entr{data.count === 1 ? "y" : "ies"}
          </p>
        </div>
        <div className="rounded-lg bg-card border border-border px-2 py-1.5 min-w-0">
          <p className="text-[9px] uppercase tracking-wider font-semibold text-muted-foreground">
            Avg / month
          </p>
          <p className="text-xs font-extrabold text-foreground truncate">
            {formatAmount(data.avg)}
          </p>
          <p className="text-[9px] text-muted-foreground">over {data.months.length} mo</p>
        </div>
        <div className="rounded-lg bg-card border border-border px-2 py-1.5 min-w-0">
          <p className="text-[9px] uppercase tracking-wider font-semibold text-muted-foreground">
            Best month
          </p>
          <p className="text-xs font-extrabold text-foreground truncate">
            {data.best ? formatAmount(data.best.amount) : "—"}
          </p>
          <p className="text-[9px] text-muted-foreground truncate">
            {data.best ? data.best.fullLabel : "No income yet"}
          </p>
        </div>
      </div>
    </div>
  );
}
