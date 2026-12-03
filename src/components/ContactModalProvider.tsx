import { createContext, useContext, useState, useMemo, useCallback, type ReactNode } from "react";
import { useApp, type Transaction } from "@/lib/store";
import { ContactDetailDialog, type ContactSummary } from "./ContactDetailDialog";

interface ContactModalCtx {
  openContact: (name: string) => void;
}

const Ctx = createContext<ContactModalCtx | null>(null);

export function useContactModal() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useContactModal must be used within ContactModalProvider");
  return c;
}

/**
 * A clickable inline contact name. Renders as a button that opens the global
 * contact detail modal showing every transaction tied to that name.
 */
export function ContactLink({
  name,
  className,
  children,
}: {
  name: string;
  className?: string;
  children?: ReactNode;
}) {
  const { openContact } = useContactModal();
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        openContact(name);
      }}
      className={`inline-flex items-center gap-1 text-left hover:underline decoration-violet-500/60 hover:text-violet-600 dark:hover:text-violet-400 transition-colors cursor-pointer ${className ?? ""}`}
    >
      {children ?? name}
    </button>
  );
}

export function ContactModalProvider({ children }: { children: ReactNode }) {
  const { transactions, getSettledAmount, setEditingTransaction, setIsAddModalOpen } = useApp();
  const [name, setName] = useState<string | null>(null);

  const summary = useMemo<ContactSummary | null>(() => {
    if (!name) return null;
    const norm = name.trim().toLowerCase();
    if (!norm) return null;
    const items = transactions.filter((t) => {
      const cp = (t.counterparty ?? "").trim().toLowerCase();
      const cat = (t.category ?? "").trim().toLowerCase();
      if (cp === norm) return true;
      if (!cp && cat === norm) return true;
      return false;
    });
    if (items.length === 0) return null;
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
    return {
      name,
      transactions: items.sort((a, b) => (a.date < b.date ? 1 : -1)) as Transaction[],
      totalReceived,
      totalGiven,
      net: totalReceived - totalGiven,
      settled,
      remaining,
      lastDate,
    };
  }, [name, transactions, getSettledAmount]);

  const openContact = useCallback((n: string) => setName(n), []);
  const close = useCallback(() => setName(null), []);

  return (
    <Ctx.Provider value={{ openContact }}>
      {children}
      <ContactDetailDialog
        contact={summary}
        onClose={close}
        onEdit={(tx) => {
          close();
          setEditingTransaction(tx);
          setIsAddModalOpen(true);
        }}
      />
    </Ctx.Provider>
  );
}
