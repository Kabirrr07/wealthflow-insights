import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { parseImport, type ImportReport } from "./importer";
export type { ImportReport } from "./importer";
import type {
  Mode,
  TransactionType,
  Transaction,
  Category,
  Person,
  InvestmentContribution,
  Investment,
  CurrencyConfig,
} from "./types";
export type {
  Mode,
  TransactionType,
  Transaction,
  Category,
  Person,
  InvestmentContribution,
  Investment,
  CurrencyConfig,
} from "./types";
import {
  DEFAULT_CURRENCIES,
  INITIAL_CATEGORIES,
  INITIAL_INVESTMENTS,
  INITIAL_TRANSACTIONS,
  PAYMENT_METHODS,
  INVESTMENT_TYPES,
} from "./seed";
export { DEFAULT_CURRENCIES, PAYMENT_METHODS, INVESTMENT_TYPES } from "./seed";

interface AppContextType {
  mode: Mode;
  setMode: (mode: Mode) => void;
  toggleMode: () => void;
  currency: CurrencyConfig;
  setCurrency: (c: CurrencyConfig) => void;
  transactions: Transaction[];
  categories: Category[];
  investments: Investment[];
  addTransaction: (tx: Omit<Transaction, "id" | "createdAt">) => void;
  updateTransaction: (id: string, tx: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;
  deleteMultipleTransactions: (ids: string[]) => void;
  settleDebt: (id: string, isSettled: boolean) => void;
  addCategory: (cat: Omit<Category, "id">) => void;
  updateCategory: (id: string, cat: Partial<Category>) => void;
  deleteCategory: (id: string) => void;
  addInvestment: (inv: Omit<Investment, "id" | "createdAt" | "contributions">) => void;
  updateInvestment: (id: string, inv: Partial<Investment>) => void;
  deleteInvestment: (id: string) => void;
  addContribution: (
    investmentId: string,
    c: Omit<InvestmentContribution, "id" | "createdAt">,
  ) => void;
  deleteContribution: (investmentId: string, contributionId: string) => void;
  addReturn: (investmentId: string, r: Omit<InvestmentContribution, "id" | "createdAt">) => void;
  deleteReturn: (investmentId: string, returnId: string) => void;
  resetToSampleData: () => void;
  clearAllData: () => void;
  exportDataJSON: () => string;
  importDataJSON: (jsonStr: string) => ImportReport;
  formatAmount: (amount: number) => string;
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
const STORAGE_KEY_INV = "income_tracker_investments_v1";

export function AppProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<Mode>("income");
  const [currency, setCurrencyState] = useState<CurrencyConfig>(DEFAULT_CURRENCIES[0]!);
  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [investments, setInvestments] = useState<Investment[]>(INITIAL_INVESTMENTS);
  const [monthlyIncomeGoal, setMonthlyIncomeGoalState] = useState<number>(200000);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  useEffect(() => {
    try {
      const savedMode = localStorage.getItem(STORAGE_KEY_MODE);
      if (savedMode === "income" || savedMode === "debt") setModeState(savedMode);
      const savedCurr = localStorage.getItem(STORAGE_KEY_CURR);
      if (savedCurr) setCurrencyState(JSON.parse(savedCurr));
      const savedGoal = localStorage.getItem(STORAGE_KEY_GOAL);
      if (savedGoal) setMonthlyIncomeGoalState(Number(savedGoal) || 200000);
      const savedTx = localStorage.getItem(STORAGE_KEY_TX);
      if (savedTx) {
        const parsed = JSON.parse(savedTx);
        if (Array.isArray(parsed) && parsed.length > 0) setTransactions(parsed);
      }
      const savedCat = localStorage.getItem(STORAGE_KEY_CAT);
      if (savedCat) {
        const parsedCat = JSON.parse(savedCat);
        if (Array.isArray(parsedCat) && parsedCat.length > 0) setCategories(parsedCat);
      }
      const savedInv = localStorage.getItem(STORAGE_KEY_INV);
      if (savedInv) {
        const parsedInv = JSON.parse(savedInv);
        if (Array.isArray(parsedInv)) setInvestments(parsedInv);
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
  const toggleMode = () => setMode(mode === "income" ? "debt" : "income");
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
  const saveInvestments = (next: Investment[]) => {
    setInvestments(next);
    try {
      localStorage.setItem(STORAGE_KEY_INV, JSON.stringify(next));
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
  const updateTransaction = (id: string, updated: Partial<Transaction>) =>
    saveTransactions(transactions.map((t) => (t.id === id ? { ...t, ...updated } : t)));
  const deleteTransaction = (id: string) =>
    saveTransactions(transactions.filter((t) => t.id !== id));
  const deleteMultipleTransactions = (ids: string[]) => {
    const idSet = new Set(ids);
    saveTransactions(transactions.filter((t) => !idSet.has(t.id)));
  };
  const settleDebt = (id: string, isSettled: boolean) => updateTransaction(id, { isSettled });

  const addCategory = (cat: Omit<Category, "id">) =>
    saveCategories([...categories, { ...cat, id: "cat-" + Date.now() }]);
  const updateCategory = (id: string, updated: Partial<Category>) =>
    saveCategories(categories.map((c) => (c.id === id ? { ...c, ...updated } : c)));
  const deleteCategory = (id: string) => saveCategories(categories.filter((c) => c.id !== id));

  const addInvestment = (inv: Omit<Investment, "id" | "createdAt" | "contributions">) => {
    const newInv: Investment = {
      ...inv,
      id: "inv-" + Date.now() + "-" + Math.random().toString(36).substr(2, 5),
      createdAt: Date.now(),
      contributions: [],
      returns: [],
    };
    saveInvestments([newInv, ...investments]);
  };
  const updateInvestment = (id: string, updated: Partial<Investment>) =>
    saveInvestments(investments.map((i) => (i.id === id ? { ...i, ...updated } : i)));
  const deleteInvestment = (id: string) => saveInvestments(investments.filter((i) => i.id !== id));
  const addContribution = (
    investmentId: string,
    c: Omit<InvestmentContribution, "id" | "createdAt">,
  ) => {
    const newContribution: InvestmentContribution = {
      ...c,
      id: "ic-" + Date.now() + "-" + Math.random().toString(36).substr(2, 5),
      createdAt: Date.now(),
    };
    saveInvestments(
      investments.map((i) =>
        i.id === investmentId ? { ...i, contributions: [...i.contributions, newContribution] } : i,
      ),
    );
  };
  const deleteContribution = (investmentId: string, contributionId: string) =>
    saveInvestments(
      investments.map((i) =>
        i.id === investmentId
          ? { ...i, contributions: i.contributions.filter((c) => c.id !== contributionId) }
          : i,
      ),
    );
  const addReturn = (
    investmentId: string,
    r: Omit<InvestmentContribution, "id" | "createdAt">,
  ) => {
    const newReturn: InvestmentContribution = {
      ...r,
      id: "ir-" + Date.now() + "-" + Math.random().toString(36).substr(2, 5),
      createdAt: Date.now(),
    };
    saveInvestments(
      investments.map((i) =>
        i.id === investmentId
          ? { ...i, returns: [...(i.returns ?? []), newReturn] }
          : i,
      ),
    );
  };
  const deleteReturn = (investmentId: string, returnId: string) =>
    saveInvestments(
      investments.map((i) =>
        i.id === investmentId
          ? { ...i, returns: (i.returns ?? []).filter((r) => r.id !== returnId) }
          : i,
      ),
    );

  const resetToSampleData = () => {
    saveTransactions(INITIAL_TRANSACTIONS);
    saveCategories(INITIAL_CATEGORIES);
    saveInvestments(INITIAL_INVESTMENTS);
    setMode("income");
  };
  const clearAllData = () => saveTransactions([]);

  const exportDataJSON = () =>
    JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        app: "IncomeTracker Pro",
        version: 3,
        currency,
        monthlyIncomeGoal,
        categories,
        transactions,
        investments,
      },
      null,
      2,
    );

  const importDataJSON = (jsonStr: string): ImportReport => {
    try {
      const result = parseImport(jsonStr);
      saveTransactions(result.transactions);
      saveCategories(result.categories);
      if (result.investments) saveInvestments(result.investments);
      if (result.currency) setCurrency(result.currency);
      if (result.monthlyIncomeGoal) setMonthlyIncomeGoal(result.monthlyIncomeGoal);
      return result.report;
    } catch (e) {
      console.error("Failed to import JSON:", e);
      return {
        status: "FAILED",
        message: "Import failed unexpectedly.",
        counts: {
          incomes: { source: 0, imported: 0, skipped: 0, conflicted: 0 },
          categories: { source: 0, imported: 0, skipped: 0, conflicted: 0 },
          debts: { source: 0, imported: 0, skipped: 0, conflicted: 0 },
          people: { source: 0, imported: 0, skipped: 0, conflicted: 0 },
        },
        totals: {
          incomes: { source: 0, destination: 0 },
          debts: { source: 0, destination: 0 },
        },
        errors: [e instanceof Error ? e.message : String(e)],
        warnings: [],
        format: "v2",
      };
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
        investments,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        deleteMultipleTransactions,
        settleDebt,
        addCategory,
        updateCategory,
        deleteCategory,
        addInvestment,
        updateInvestment,
        deleteInvestment,
        addContribution,
        deleteContribution,
        addReturn,
        deleteReturn,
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
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
}
