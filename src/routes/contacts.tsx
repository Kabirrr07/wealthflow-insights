import { useState, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useApp, type Transaction } from "@/lib/store";
import {
  Users,
  Search,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowRightLeft,
  ChevronDown,
  ChevronRight,
  Edit2,
  HandCoins,
  CheckCircle2,
  Calendar,
  CreditCard,
  Inbox,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SettlementDialog } from "@/components/SettlementDialog";

export const Route = createFileRoute("/contacts")({
  head: () => ({
    meta: [
      { title: "Contacts — IncomeTracker Pro" },
      {
        name: "description",
        content:
          "See every transaction grouped by contact — net balance, total given and received, and full history per person.",
      },
      { property: "og:title", content: "Contacts — IncomeTracker Pro" },
      {
        property: "og:description",
        content: "All your income and debt transactions organized by contact.",
      },
    ],
  }),
  component: ContactsPage,
});

interface ContactGroup {
  name: string;
  transactions: Transaction[];
  totalReceived: number;
  totalGiven: number;
  net: number; // received - given (positive = you net received)
  settled: number;
  remaining: number;
  lastDate: string;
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

function ContactsPage() {
  const {
    mode,
    transactions,
    categories,
    formatAmount,
    setIsAddModalOpen,
    setEditingTransaction,
    settleDebt,
    getSettledAmount,
  } = useApp();

  const isIncome = mode === "income";
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [settleTarget, setSettleTarget] = useState<Transaction | null>(null);

  const categoryColorMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.name, c.color));
    return map;
  }, [categories]);

  // Group all transactions in current mode by counterparty.
  // Transactions without a counterparty are bucketed under "Uncategorized".
  const contacts = useMemo<ContactGroup[]>(() => {
    const modeTx = transactions.filter((t) => t.mode === mode);
    const map = new Map<string, Transaction[]>();
    modeTx.forEach((t) => {
      const key = (t.counterparty && t.counterparty.trim()) || "Uncategorized";
      const arr = map.get(key) ?? [];
      arr.push(t);
      map.set(key, arr);
    });

    const groups: ContactGroup[] = [];
    map.forEach((items, name) => {
      const totalReceived = items
        .filter((t) => t.flowType === "received")
        .reduce((s, t) => s + t.amount, 0);
      const totalGiven = items
        .filter((t) => t.flowType === "given")
        .reduce((s, t) => s + t.amount, 0);
      const settled = items.reduce((s, t) => s + getSettledAmount(t.id), 0);
      const remaining = Math.max(
        0,
        items.filter((t) => !t.isSettled).reduce((s, t) => s + t.amount, 0) - settled,
      );
      const lastDate = items.map((t) => t.date).sort((a, b) => (a < b ? 1 : -1))[0] ?? "";
      groups.push({
        name,
        transactions: items.sort((a, b) => (a.date < b.date ? 1 : -1)),
        totalReceived,
        totalGiven,
        net: totalReceived - totalGiven,
        settled,
        remaining,
        lastDate,
      });
    });

    // Sort by absolute net volume, then by name
    groups.sort((a, b) => Math.abs(b.net) - Math.abs(a.net) || a.name.localeCompare(b.name));
    return groups;
  }, [transactions, mode, getSettledAmount]);

  const filteredContacts = useMemo(() => {
    if (!search.trim()) return contacts;
    const q = search.toLowerCase().trim();
    return contacts.filter((c) => c.name.toLowerCase().includes(q));
  }, [contacts, search]);

  const toggle = (name: string) => {
    const next = new Set(expanded);
    if (next.has(name)) next.delete(name);
    else next.add(name);
    setExpanded(next);
  };

  const expandAll = () => setExpanded(new Set(filteredContacts.map((c) => c.name)));
  const collapseAll = () => setExpanded(new Set());

  // Aggregate summary
  const summary = useMemo(() => {
    const totalReceived = contacts.reduce((s, c) => s + c.totalReceived, 0);
    const totalGiven = contacts.reduce((s, c) => s + c.totalGiven, 0);
    const totalRemaining = contacts.reduce((s, c) => s + c.remaining, 0);
    return { totalReceived, totalGiven, totalRemaining, count: contacts.length };
  }, [contacts]);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
              {isIncome ? "Income Mode" : "Debt Mode"}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-foreground truncate">
            Contacts
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 hidden sm:block">
            Every transaction grouped by the person or party you transacted with.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingTransaction(null);
            setIsAddModalOpen(true);
          }}
          className={`shadow-sm font-semibold h-9 text-xs sm:text-sm shrink-0 ${
            isIncome
              ? "bg-blue-600 hover:bg-blue-700 text-white"
              : "bg-rose-600 hover:bg-rose-700 text-white"
          }`}
        >
          <ArrowUpRight className="w-4 h-4 mr-1" />
          <span className="hidden sm:inline">Add {isIncome ? "Income" : "Debt"}</span>
          <span className="sm:hidden">Add</span>
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-xs">
          <div className="flex items-center gap-1.5 mb-1.5">
            <Users className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Contacts
            </p>
          </div>
          <p className="text-lg font-extrabold text-foreground">{summary.count}</p>
          <p className="text-[10px] text-muted-foreground">unique parties</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-xs">
          <div className="flex items-center gap-1.5 mb-1.5">
            <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {isIncome ? "Received" : "Borrowed"}
            </p>
          </div>
          <p className="text-base sm:text-lg font-extrabold text-emerald-600 dark:text-emerald-400 truncate">
            {formatAmount(summary.totalReceived)}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-xs">
          <div className="flex items-center gap-1.5 mb-1.5">
            <ArrowUpRight className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {isIncome ? "Given" : "Lent"}
            </p>
          </div>
          <p className="text-base sm:text-lg font-extrabold text-blue-600 dark:text-blue-400 truncate">
            {formatAmount(summary.totalGiven)}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-xs">
          <div className="flex items-center gap-1.5 mb-1.5">
            <ArrowRightLeft className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Outstanding
            </p>
          </div>
          <p className="text-base sm:text-lg font-extrabold text-rose-600 dark:text-rose-400 truncate">
            {formatAmount(summary.totalRemaining)}
          </p>
        </div>
      </div>

      {/* Search + expand controls */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
          <Input
            placeholder="Search contacts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-10 text-sm"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={expandAll} className="text-xs h-9">
            Expand all
          </Button>
          <Button variant="outline" size="sm" onClick={collapseAll} className="text-xs h-9">
            Collapse all
          </Button>
        </div>
      </div>

      {/* Contact list */}
      {filteredContacts.length === 0 ? (
        <div className="p-12 text-center text-muted-foreground">
          <div className="inline-flex p-3 rounded-full bg-muted text-muted-foreground mb-3">
            <Inbox className="w-6 h-6" />
          </div>
          <p className="text-sm font-medium text-foreground">No contacts found</p>
          <p className="text-xs text-muted-foreground mt-1">
            Add a counterparty to your transactions to see them grouped here.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredContacts.map((c) => {
            const color = avatarColor(c.name);
            const isOpen = expanded.has(c.name);
            const netPositive = c.net >= 0;
            return (
              <div
                key={c.name}
                className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden"
              >
                {/* Contact header row */}
                <button
                  onClick={() => toggle(c.name)}
                  className="w-full flex items-center gap-3 p-3.5 sm:p-4 text-left hover:bg-muted/40 transition-colors"
                >
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center font-bold text-white shadow-xs shrink-0"
                    style={{ backgroundColor: color }}
                  >
                    {c.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm sm:text-base font-bold text-foreground truncate max-w-[160px] sm:max-w-xs">
                        {c.name}
                      </h4>
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                        {c.transactions.length} tx
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5 flex-wrap">
                      <span className="flex items-center gap-1">
                        <ArrowDownLeft className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                        {formatAmount(c.totalReceived)}
                      </span>
                      <span className="flex items-center gap-1">
                        <ArrowUpRight className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                        {formatAmount(c.totalGiven)}
                      </span>
                      {c.lastDate && (
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {c.lastDate}
                        </span>
                      )}
                    </div>
                  </div>
                  {/* Net badge */}
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span
                      className={`text-[10px] font-semibold uppercase tracking-wider ${
                        netPositive
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      Net
                    </span>
                    <span
                      className={`text-sm sm:text-base font-extrabold ${
                        netPositive
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {netPositive ? "+" : "-"}
                      {formatAmount(Math.abs(c.net))}
                    </span>
                    {!isIncome && c.remaining > 0 && (
                      <span className="text-[10px] text-rose-600 dark:text-rose-400 font-semibold">
                        {formatAmount(c.remaining)} due
                      </span>
                    )}
                  </div>
                  {isOpen ? (
                    <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                  )}
                </button>

                {/* Expanded transaction list */}
                {isOpen && (
                  <div className="border-t border-border bg-muted/20">
                    <div className="px-3 sm:px-4 py-2 space-y-1.5">
                      {c.transactions.map((tx) => {
                        const catColor = categoryColorMap.get(tx.category) || "#3b82f6";
                        return (
                          <div
                            key={tx.id}
                            className="flex items-center gap-3 p-2.5 rounded-xl bg-card border border-border hover:shadow-xs transition-shadow"
                          >
                            <div
                              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                              style={{ backgroundColor: catColor + "22" }}
                            >
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: catColor }}
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-semibold text-foreground truncate max-w-[140px] sm:max-w-xs">
                                  {tx.title}
                                </span>
                                {tx.isSettled && (
                                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 flex items-center gap-1">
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
                                <span className="truncate max-w-[100px] sm:max-w-[160px]">
                                  {tx.category}
                                </span>
                                {tx.paymentMethod && (
                                  <>
                                    <span className="hidden sm:inline">•</span>
                                    <span className="hidden sm:flex items-center gap-1">
                                      <CreditCard className="w-3 h-3" />
                                      {tx.paymentMethod}
                                    </span>
                                  </>
                                )}
                              </div>
                              {tx.notes && (
                                <p className="text-[11px] text-muted-foreground italic mt-1 truncate">
                                  &ldquo;{tx.notes}&rdquo;
                                </p>
                              )}
                            </div>
                            <div className="flex flex-col items-end gap-1 shrink-0">
                              <p
                                className={`text-sm font-bold ${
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
                              <div className="flex items-center gap-1">
                                {mode === "debt" && (
                                  <button
                                    onClick={() => setSettleTarget(tx)}
                                    className="text-[10px] font-semibold px-2 py-1 rounded border border-amber-300 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:border-amber-800 dark:text-amber-300 flex items-center gap-1"
                                  >
                                    <HandCoins className="w-3 h-3" />
                                    {(() => {
                                      const sa = getSettledAmount(tx.id);
                                      if (sa <= 0) return "Settle";
                                      if (tx.isSettled) return "Done";
                                      return formatAmount(sa);
                                    })()}
                                  </button>
                                )}
                                <button
                                  onClick={() => {
                                    setEditingTransaction(tx);
                                    setIsAddModalOpen(true);
                                  }}
                                  className="p-1.5 text-muted-foreground hover:text-blue-600 rounded-lg hover:bg-muted transition-colors"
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
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <SettlementDialog
        open={!!settleTarget}
        onOpenChange={(o) => !o && setSettleTarget(null)}
        transaction={settleTarget}
      />
    </div>
  );
}
