import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Mode = "income" | "debt";

export type TransactionType = "received" | "given";

export interface Transaction {
  id: string;
  mode: Mode;
  title: string;
  amount: number;
  date: string; // ISO string YYYY-MM-DD
  category: string;
  notes?: string | undefined;
  // For debts: "given" (I lent loan to someone) or "received" (I borrowed from someone)
  // For incomes: "received" (Direct income earned) or "given" (Income paid out / shared)
  flowType: TransactionType;
  counterparty?: string | undefined; // client, employer, or person/bank
  paymentMethod?: string | undefined; // UPI, Bank Transfer, Cash, Card, Crypto
  tags?: string[] | undefined;
  isSettled?: boolean | undefined; // relevant for debt tracking
  dueDate?: string | undefined; // for debts or upcoming milestone
  createdAt: number;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  mode: Mode | "both";
  iconName?: string;
  budgetMonthly?: number; // monthly income target or debt limit
}

export interface CurrencyConfig {
  symbol: string;
  code: string;
  locale: string;
}

export const DEFAULT_CURRENCIES: CurrencyConfig[] = [
  { symbol: "₹", code: "INR", locale: "en-IN" },
  { symbol: "$", code: "USD", locale: "en-US" },
  { symbol: "€", code: "EUR", locale: "de-DE" },
  { symbol: "£", code: "GBP", locale: "en-GB" },
  { symbol: "¥", code: "JPY", locale: "ja-JP" },
  { symbol: "AED", code: "AED", locale: "ar-AE" },
  { symbol: "C$", code: "CAD", locale: "en-CA" },
  { symbol: "A$", code: "AUD", locale: "en-AU" },
  { symbol: "CHF", code: "CHF", locale: "de-CH" },
  { symbol: "SGD", code: "SGD", locale: "en-SG" },
];

export const PAYMENT_METHODS = [
  "Bank Transfer",
  "UPI / Instant",
  "Direct Deposit",
  "Cash",
  "Credit Card",
  "PayPal / Stripe",
  "Crypto",
];

export const INITIAL_CATEGORIES: Category[] = [
  { id: "salary", name: "Salary", color: "#10b981", mode: "income" },
  { id: "freelance", name: "Freelance", color: "#3b82f6", mode: "income" },
  { id: "investments", name: "Investments", color: "#8b5cf6", mode: "income" },
  { id: "business", name: "Business", color: "#f59e0b", mode: "income" },
  { id: "rental", name: "Rental", color: "#06b6d4", mode: "income" },
  { id: "consulting", name: "Consulting", color: "#ec4899", mode: "income" },
  { id: "other_income", name: "Other", color: "#6b7280", mode: "income" },

  // Debt categories
  { id: "personal_loan", name: "Personal Loan", color: "#ef4444", mode: "debt" },
  { id: "credit_card", name: "Credit Card", color: "#f97316", mode: "debt" },
  { id: "friends_family", name: "Friends & Family", color: "#ec4899", mode: "debt" },
  { id: "business_debt", name: "Business Loan", color: "#6366f1", mode: "debt" },
  { id: "mortgage", name: "Mortgage / EMI", color: "#14b8a6", mode: "debt" },
  { id: "other_debt", name: "Other Debt", color: "#9ca3af", mode: "debt" },
];

function getDateOffset(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const iso = d.toISOString().split("T")[0];
  return iso ?? "2026-01-01";
}

export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: "tx-1",
    mode: "income",
    title: "Senior Product Tech Lead Salary",
    amount: 145000,
    date: getDateOffset(2),
    category: "Salary",
    flowType: "received",
    counterparty: "Stripe India Inc.",
    paymentMethod: "Direct Deposit",
    notes: "Monthly compensation wire direct credit",
    tags: ["Full-Time", "Fixed"],
    createdAt: Date.now() - 2 * 86400000,
  },
  {
    id: "tx-2",
    mode: "income",
    title: "Full-Stack Web App Consultation",
    amount: 42000,
    date: getDateOffset(5),
    category: "Freelance",
    flowType: "received",
    counterparty: "Nordic Labs AS",
    paymentMethod: "Bank Transfer",
    notes: "Completed milestone 2: Dashboard and real-time telemetry",
    tags: ["Contract", "USD Conversion"],
    createdAt: Date.now() - 5 * 86400000,
  },
  {
    id: "tx-3",
    mode: "income",
    title: "Quarterly Index Fund Dividend",
    amount: 16500,
    date: getDateOffset(11),
    category: "Investments",
    flowType: "received",
    counterparty: "Vanguard Total Stock ETF",
    paymentMethod: "Bank Transfer",
    notes: "Quarterly dividend reinvestment",
    tags: ["Passive"],
    createdAt: Date.now() - 11 * 86400000,
  },
  {
    id: "tx-4",
    mode: "income",
    title: "Apartment Rental Passive Income",
    amount: 28000,
    date: getDateOffset(16),
    category: "Rental",
    flowType: "received",
    counterparty: "Tenant Unit 4B",
    paymentMethod: "UPI / Instant",
    notes: "Monthly advance rental payment received",
    tags: ["Real Estate", "Recurring"],
    createdAt: Date.now() - 16 * 86400000,
  },
  {
    id: "tx-5",
    mode: "income",
    title: "Family Assistance Disbursed",
    amount: 15000,
    date: getDateOffset(21),
    category: "Other",
    flowType: "given",
    counterparty: "Brother Education Fund",
    paymentMethod: "UPI / Instant",
    notes: "Family support for semester admission fees",
    tags: ["Family", "Disbursed"],
    createdAt: Date.now() - 21 * 86400000,
  },
  {
    id: "tx-6",
    mode: "income",
    title: "Design System Workshop Advisory",
    amount: 24000,
    date: getDateOffset(25),
    category: "Consulting",
    flowType: "received",
    counterparty: "Apex SaaS Tech",
    paymentMethod: "Bank Transfer",
    notes: "2-day virtual technical architecture intensive",
    tags: ["Advisory"],
    createdAt: Date.now() - 25 * 86400000,
  },
  // Last Month transactions for robust MoM comparison
  {
    id: "tx-7",
    mode: "income",
    title: "Monthly Salary Previous Month",
    amount: 145000,
    date: getDateOffset(34),
    category: "Salary",
    flowType: "received",
    counterparty: "Stripe India Inc.",
    paymentMethod: "Direct Deposit",
    createdAt: Date.now() - 34 * 86400000,
  },
  {
    id: "tx-8",
    mode: "income",
    title: "Mobile Application Redesign",
    amount: 38000,
    date: getDateOffset(40),
    category: "Freelance",
    flowType: "received",
    counterparty: "HyperStudio",
    paymentMethod: "Bank Transfer",
    createdAt: Date.now() - 40 * 86400000,
  },
  {
    id: "tx-9",
    mode: "income",
    title: "SaaS Affiliate & Referral Revenue",
    amount: 12500,
    date: getDateOffset(48),
    category: "Business",
    flowType: "received",
    counterparty: "PartnerStack Revenue",
    paymentMethod: "PayPal / Stripe",
    createdAt: Date.now() - 48 * 86400000,
  },
  {
    id: "tx-10",
    mode: "income",
    title: "Apartment Rental Previous Month",
    amount: 28000,
    date: getDateOffset(46),
    category: "Rental",
    flowType: "received",
    counterparty: "Tenant Unit 4B",
    paymentMethod: "UPI / Instant",
    createdAt: Date.now() - 46 * 86400000,
  },
  // Debt records for Debt mode
  {
    id: "debt-1",
    mode: "debt",
    title: "MacBook Pro M3 Max Hardware EMI",
    amount: 65000,
    date: getDateOffset(8),
    category: "Personal Loan",
    flowType: "received", // I borrowed
    counterparty: "HDFC Bank Ltd",
    paymentMethod: "Credit Card",
    dueDate: getDateOffset(-22),
    isSettled: false,
    notes: "0% interest financing for work workstation",
    tags: ["Hardware", "Monthly EMI"],
    createdAt: Date.now() - 8 * 86400000,
  },
  {
    id: "debt-2",
    mode: "debt",
    title: "Lent Studio Setup Capital to Rohan",
    amount: 25000,
    date: getDateOffset(14),
    category: "Friends & Family",
    flowType: "given", // I gave loan to someone
    counterparty: "Rohan Verma",
    paymentMethod: "UPI / Instant",
    dueDate: getDateOffset(-10),
    isSettled: false,
    notes: "Promised return before the end of this month",
    tags: ["Personal"],
    createdAt: Date.now() - 14 * 86400000,
  },
  {
    id: "debt-3",
    mode: "debt",
    title: "Corporate Platinum Card Balance",
    amount: 18200,
    date: getDateOffset(19),
    category: "Credit Card",
    flowType: "received", // I owe
    counterparty: "American Express",
    paymentMethod: "Credit Card",
    dueDate: getDateOffset(-5),
    isSettled: false,
    notes: "SaaS subscriptions and server hosting bill",
    createdAt: Date.now() - 19 * 86400000,
  },
  {
    id: "debt-4",
    mode: "debt",
    title: "Emergency Loan from Cousin",
    amount: 20000,
    date: getDateOffset(45),
    category: "Friends & Family",
    flowType: "received",
    counterparty: "Vikram Sharma",
    paymentMethod: "Bank Transfer",
    isSettled: true, // already settled
    notes: "Repaid in full with thanks",
    createdAt: Date.now() - 45 * 86400000,
  },
];

interface AppContextType {
  mode: Mode;
  setMode: (mode: Mode) => void;
  toggleMode: () => void;
  currency: CurrencyConfig;
  setCurrency: (c: CurrencyConfig) => void;
  transactions: Transaction[];
  categories: Category[];
  addTransaction: (tx: Omit<Transaction, "id" | "createdAt">) => void;
  updateTransaction: (id: string, tx: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;
  deleteMultipleTransactions: (ids: string[]) => void;
  settleDebt: (id: string, isSettled: boolean) => void;
  addCategory: (cat: Omit<Category, "id">) => void;
  updateCategory: (id: string, cat: Partial<Category>) => void;
  deleteCategory: (id: string) => void;
  resetToSampleData: () => void;
  clearAllData: () => void;
  exportDataJSON: () => string;
  importDataJSON: (jsonStr: string) => boolean;
  formatAmount: (amount: number) => string;
  // Modal states
  isAddModalOpen: boolean;
  setIsAddModalOpen: (open: boolean) => void;
  editingTransaction: Transaction | null;
  setEditingTransaction: (tx: Transaction | null) => void;
  monthlyIncomeGoal: number;
  setMonthlyIncomeGoal: (target: number) => void;
}

const AppContext = createContext<AppContextType | null>(null);

const STORAGE_KEY_TX = "income_tracker_transactions_v3";
const STORAGE_KEY_CAT = "income_tracker_categories_v3";
const STORAGE_KEY_MODE = "income_tracker_mode_v3";
const STORAGE_KEY_CURR = "income_tracker_currency_v3";
const STORAGE_KEY_GOAL = "income_tracker_goal_v3";

export function AppProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<Mode>("income");
  const [currency, setCurrencyState] = useState<CurrencyConfig>(DEFAULT_CURRENCIES[0]!);
  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [monthlyIncomeGoal, setMonthlyIncomeGoalState] = useState<number>(200000);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  // Load from localStorage safely on mount
  useEffect(() => {
    try {
      const savedMode = localStorage.getItem(STORAGE_KEY_MODE);
      if (savedMode === "income" || savedMode === "debt") {
        setModeState(savedMode);
      }
      const savedCurr = localStorage.getItem(STORAGE_KEY_CURR);
      if (savedCurr) {
        setCurrencyState(JSON.parse(savedCurr));
      }
      const savedGoal = localStorage.getItem(STORAGE_KEY_GOAL);
      if (savedGoal) {
        setMonthlyIncomeGoalState(Number(savedGoal) || 200000);
      }
      const savedTx = localStorage.getItem(STORAGE_KEY_TX);
      if (savedTx) {
        const parsed = JSON.parse(savedTx);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setTransactions(parsed);
        }
      }
      const savedCat = localStorage.getItem(STORAGE_KEY_CAT);
      if (savedCat) {
        const parsedCat = JSON.parse(savedCat);
        if (Array.isArray(parsedCat) && parsedCat.length > 0) {
          setCategories(parsedCat);
        }
      }
    } catch (e) {
      console.warn("Could not read local storage:", e);
    }
  }, []);

  const setMode = (newMode: Mode) => {
    setModeState(newMode);
    try {
      localStorage.setItem(STORAGE_KEY_MODE, newMode);
    } catch {}
  };

  const toggleMode = () => {
    const next = mode === "income" ? "debt" : "income";
    setMode(next);
  };

  const setCurrency = (c: CurrencyConfig) => {
    setCurrencyState(c);
    try {
      localStorage.setItem(STORAGE_KEY_CURR, JSON.stringify(c));
    } catch {}
  };

  const setMonthlyIncomeGoal = (target: number) => {
    setMonthlyIncomeGoalState(target);
    try {
      localStorage.setItem(STORAGE_KEY_GOAL, String(target));
    } catch {}
  };

  const saveTransactions = (next: Transaction[]) => {
    setTransactions(next);
    try {
      localStorage.setItem(STORAGE_KEY_TX, JSON.stringify(next));
    } catch {}
  };

  const saveCategories = (next: Category[]) => {
    setCategories(next);
    try {
      localStorage.setItem(STORAGE_KEY_CAT, JSON.stringify(next));
    } catch {}
  };

  const addTransaction = (tx: Omit<Transaction, "id" | "createdAt">) => {
    const newTx: Transaction = {
      ...tx,
      id: "tx-" + Date.now() + "-" + Math.random().toString(36).substr(2, 5),
      createdAt: Date.now(),
    };
    saveTransactions([newTx, ...transactions]);
  };

  const updateTransaction = (id: string, updated: Partial<Transaction>) => {
    saveTransactions(transactions.map((t) => (t.id === id ? { ...t, ...updated } : t)));
  };

  const deleteTransaction = (id: string) => {
    saveTransactions(transactions.filter((t) => t.id !== id));
  };

  const deleteMultipleTransactions = (ids: string[]) => {
    const idSet = new Set(ids);
    saveTransactions(transactions.filter((t) => !idSet.has(t.id)));
  };

  const settleDebt = (id: string, isSettled: boolean) => {
    updateTransaction(id, { isSettled });
  };

  const addCategory = (cat: Omit<Category, "id">) => {
    const newCat: Category = {
      ...cat,
      id: "cat-" + Date.now(),
    };
    saveCategories([...categories, newCat]);
  };

  const updateCategory = (id: string, updated: Partial<Category>) => {
    saveCategories(categories.map((c) => (c.id === id ? { ...c, ...updated } : c)));
  };

  const deleteCategory = (id: string) => {
    saveCategories(categories.filter((c) => c.id !== id));
  };

  const resetToSampleData = () => {
    saveTransactions(INITIAL_TRANSACTIONS);
    saveCategories(INITIAL_CATEGORIES);
    setMode("income");
  };

  const clearAllData = () => {
    saveTransactions([]);
  };

  const exportDataJSON = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      app: "IncomeTracker Pro",
      version: 3,
      currency,
      monthlyIncomeGoal,
      categories,
      transactions,
    };
    return JSON.stringify(data, null, 2);
  };

  const importDataJSON = (jsonStr: string): boolean => {
    try {
      const parsed = JSON.parse(jsonStr);

      // Format A: { incomes: [{ amount, date, categoryId, note, id }] }
      // This is the lightweight export format from the original income-tracker app.
      if (Array.isArray(parsed.incomes)) {
        const PALETTE = [
          "#3b82f6",
          "#10b981",
          "#8b5cf6",
          "#f59e0b",
          "#06b6d4",
          "#ec4899",
          "#ef4444",
          "#6366f1",
          "#14b8a6",
          "#f97316",
          "#0ea5e9",
          "#84cc16",
          "#a855f7",
          "#14b8a6",
          "#eab308",
        ];

        // Build a lookup of existing categories by id and by name.
        const existingById = new Map<string, Category>();
        const existingByName = new Map<string, Category>();
        categories.forEach((c) => {
          existingById.set(c.id, c);
          existingByName.set(c.name.toLowerCase(), c);
        });

        // Collect unique categoryIds in order of appearance.
        const orderedCategoryIds: string[] = [];
        const seenCategoryIds = new Set<string>();
        parsed.incomes.forEach((inc: any) => {
          const cid = String(inc.categoryId ?? "uncategorized");
          if (!seenCategoryIds.has(cid)) {
            seenCategoryIds.add(cid);
            orderedCategoryIds.push(cid);
          }
        });

        // Create or reuse categories for each categoryId.
        const newCategories: Category[] = [];
        const categoryIdToName = new Map<string, string>();
        const usedNames = new Set<string>();
        categories.forEach((c) => usedNames.add(c.name.toLowerCase()));
        orderedCategoryIds.forEach((cid, idx) => {
          const existing = existingById.get(cid);
          if (existing) {
            categoryIdToName.set(cid, existing.name);
            return;
          }
          // Generate a friendly name for unknown category ids.
          const short = cid.length > 8 ? cid.substring(0, 8) : cid;
          const baseName = `Imported ${short}`;
          let finalName = baseName;
          let suffix = 2;
          while (usedNames.has(finalName.toLowerCase())) {
            finalName = `${baseName} ${suffix}`;
            suffix++;
          }
          usedNames.add(finalName.toLowerCase());
          const newCat: Category = {
            id: cid,
            name: finalName,
            color: PALETTE[idx % PALETTE.length] || "#6b7280",
            mode: "income",
          };
          newCategories.push(newCat);
          categoryIdToName.set(cid, finalName);
        });

        // Convert incomes to transactions.
        const importedTx: Transaction[] = parsed.incomes
          .filter((inc: any) => inc != null && typeof inc.amount === "number")
          .map((inc: any) => {
            const cid = String(inc.categoryId ?? "uncategorized");
            const dateStr =
              typeof inc.date === "string" ? inc.date : new Date().toISOString().split("T")[0]!;
            const note = typeof inc.note === "string" ? inc.note.trim() : "";
            const title = note || `Income ${dateStr}`;
            return {
              id: String(
                inc.id ?? `tx-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
              ),
              mode: "income" as Mode,
              title,
              amount: Number(inc.amount) || 0,
              date: dateStr,
              category: categoryIdToName.get(cid) || "Other",
              notes: note ? note : undefined,
              flowType: "received" as TransactionType,
              createdAt: Date.now(),
            };
          });

        // Merge with existing data (dedupe by id).
        const existingTxIds = new Set(transactions.map((t) => t.id));
        const mergedTx = [...importedTx.filter((t) => !existingTxIds.has(t.id)), ...transactions];
        saveTransactions(mergedTx);

        // Merge categories (add new ones, keep existing).
        const mergedCats = [...categories, ...newCategories];
        saveCategories(mergedCats);

        return true;
      }

      // Format B: full backup { transactions, categories, currency, monthlyIncomeGoal }
      if (Array.isArray(parsed.transactions)) {
        saveTransactions(parsed.transactions);
      }
      if (Array.isArray(parsed.categories)) {
        saveCategories(parsed.categories);
      }
      if (parsed.currency) {
        setCurrency(parsed.currency);
      }
      if (parsed.monthlyIncomeGoal) {
        setMonthlyIncomeGoal(parsed.monthlyIncomeGoal);
      }
      return true;
    } catch (e) {
      console.error("Failed to import JSON:", e);
      return false;
    }
  };

  const formatAmount = (amount: number): string => {
    const formatted = Math.abs(amount).toLocaleString(currency.locale, {
      maximumFractionDigits: 2,
    });
    return `${currency.symbol}${formatted}`;
  };

  return (
    <AppContext.Provider
      value={{
        mode,
        setMode,
        toggleMode,
        currency,
        setCurrency,
        transactions,
        categories,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        deleteMultipleTransactions,
        settleDebt,
        addCategory,
        updateCategory,
        deleteCategory,
        resetToSampleData,
        clearAllData,
        exportDataJSON,
        importDataJSON,
        formatAmount,
        isAddModalOpen,
        setIsAddModalOpen,
        editingTransaction,
        setEditingTransaction,
        monthlyIncomeGoal,
        setMonthlyIncomeGoal,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within AppProvider");
  }
  return context;
}
