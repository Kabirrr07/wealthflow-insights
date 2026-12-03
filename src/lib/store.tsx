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
  WealthCategory,
  WealthItem,
  EMI,
  Purchase,
  Expense,
  Settlement,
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
  WealthCategory,
  WealthItem,
  EMI,
  Purchase,
  Expense,
  Settlement,
} from "./types";
import {
  DEFAULT_CURRENCIES,
  INITIAL_CATEGORIES,
  INITIAL_INVESTMENTS,
  INITIAL_TRANSACTIONS,
  PAYMENT_METHODS,
  INVESTMENT_TYPES,
  INITIAL_WEALTH_CATEGORIES,
  INITIAL_WEALTH_ITEMS,
  INITIAL_EMIS,
  INITIAL_PURCHASES,
  INITIAL_EXPENSES,
} from "./seed";
export {
  DEFAULT_CURRENCIES,
  PAYMENT_METHODS,
  INVESTMENT_TYPES,
  INITIAL_WEALTH_CATEGORIES,
} from "./seed";

interface AppContextType {
  mode: Mode;
  setMode: (mode: Mode) => void;
  toggleMode: () => void;
  currency: CurrencyConfig;
  setCurrency: (c: CurrencyConfig) => void;
  transactions: Transaction[];
  categories: Category[];
  investments: Investment[];
  wealthCategories: WealthCategory[];
  wealthItems: WealthItem[];
  emis: EMI[];
  purchases: Purchase[];
  expenses: Expense[];
  settlements: Settlement[];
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
  updateContribution: (
    investmentId: string,
    contributionId: string,
    c: Partial<InvestmentContribution>,
  ) => void;
  addReturn: (investmentId: string, r: Omit<InvestmentContribution, "id" | "createdAt">) => void;
  deleteReturn: (investmentId: string, returnId: string) => void;
  updateReturn: (
    investmentId: string,
    returnId: string,
    r: Partial<InvestmentContribution>,
  ) => void;
  addWealthCategory: (cat: Omit<WealthCategory, "id">) => void;
  updateWealthCategory: (id: string, cat: Partial<WealthCategory>) => void;
  deleteWealthCategory: (id: string) => void;
  addWealthItem: (item: Omit<WealthItem, "id" | "createdAt">) => void;
  updateWealthItem: (id: string, item: Partial<WealthItem>) => void;
  deleteWealthItem: (id: string) => void;
  addEMI: (emi: Omit<EMI, "id" | "createdAt">) => void;
  updateEMI: (id: string, emi: Partial<EMI>) => void;
  deleteEMI: (id: string) => void;
  addPurchase: (p: Omit<Purchase, "id" | "createdAt">) => void;
  updatePurchase: (id: string, p: Partial<Purchase>) => void;
  deletePurchase: (id: string) => void;
  addExpense: (e: Omit<Expense, "id" | "createdAt">) => void;
  updateExpense: (id: string, e: Partial<Expense>) => void;
  deleteExpense: (id: string) => void;
  addSettlement: (s: Omit<Settlement, "id" | "createdAt">) => void;
  deleteSettlement: (id: string) => void;
  clearSettlementsForTransaction: (transactionId: string) => void;
  getSettlements: (transactionId: string) => Settlement[];
  getSettledAmount: (transactionId: string) => number;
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
  defaultFlowType: TransactionType | null;
  setDefaultFlowType: (ft: TransactionType | null) => void;
}

const AppContext = createContext<AppContextType | null>(null);

const STORAGE_KEY_TX = "income_tracker_transactions_v3";
const STORAGE_KEY_CAT = "income_tracker_categories_v3";
const STORAGE_KEY_MODE = "income_tracker_mode_v3";
const STORAGE_KEY_CURR = "income_tracker_currency_v3";
const STORAGE_KEY_GOAL = "income_tracker_goal_v3";
const STORAGE_KEY_INV = "income_tracker_investments_v1";
const STORAGE_KEY_WCAT = "income_tracker_wealth_cat_v1";
const STORAGE_KEY_WITEM = "income_tracker_wealth_item_v1";
const STORAGE_KEY_EMI = "income_tracker_emis_v1";
const STORAGE_KEY_PUR = "income_tracker_purchases_v1";
const STORAGE_KEY_EXP = "income_tracker_expenses_v1";
const STORAGE_KEY_SET = "income_tracker_settlements_v1";

function uid(prefix: string) {
  return prefix + "-" + Date.now() + "-" + Math.random().toString(36).substr(2, 5);
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<Mode>("income");
  const [currency, setCurrencyState] = useState<CurrencyConfig>(DEFAULT_CURRENCIES[0]!);
  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [investments, setInvestments] = useState<Investment[]>(INITIAL_INVESTMENTS);
  const [wealthCategories, setWealthCategories] =
    useState<WealthCategory[]>(INITIAL_WEALTH_CATEGORIES);
  const [wealthItems, setWealthItems] = useState<WealthItem[]>(INITIAL_WEALTH_ITEMS);
  const [emis, setEmis] = useState<EMI[]>(INITIAL_EMIS);
  const [purchases, setPurchases] = useState<Purchase[]>(INITIAL_PURCHASES);
  const [expenses, setExpenses] = useState<Expense[]>(INITIAL_EXPENSES);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [monthlyIncomeGoal, setMonthlyIncomeGoalState] = useState<number>(200000);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [defaultFlowType, setDefaultFlowType] = useState<TransactionType | null>(null);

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
      const savedWCat = localStorage.getItem(STORAGE_KEY_WCAT);
      if (savedWCat) {
        const p = JSON.parse(savedWCat);
        if (Array.isArray(p) && p.length > 0) setWealthCategories(p);
      }
      const savedWItem = localStorage.getItem(STORAGE_KEY_WITEM);
      if (savedWItem) {
        const p = JSON.parse(savedWItem);
        if (Array.isArray(p)) setWealthItems(p);
      }
      const savedEmi = localStorage.getItem(STORAGE_KEY_EMI);
      if (savedEmi) {
        const p = JSON.parse(savedEmi);
        if (Array.isArray(p)) setEmis(p);
      }
      const savedPur = localStorage.getItem(STORAGE_KEY_PUR);
      if (savedPur) {
        const p = JSON.parse(savedPur);
        if (Array.isArray(p)) setPurchases(p);
      }
      const savedExp = localStorage.getItem(STORAGE_KEY_EXP);
      if (savedExp) {
        const p = JSON.parse(savedExp);
        if (Array.isArray(p)) setExpenses(p);
      }
      const savedSet = localStorage.getItem(STORAGE_KEY_SET);
      if (savedSet) {
        const p = JSON.parse(savedSet);
        if (Array.isArray(p)) setSettlements(p);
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
  const saveWealthCategories = (next: WealthCategory[]) => {
    setWealthCategories(next);
    try {
      localStorage.setItem(STORAGE_KEY_WCAT, JSON.stringify(next));
    } catch {}
  };
  const saveWealthItems = (next: WealthItem[]) => {
    setWealthItems(next);
    try {
      localStorage.setItem(STORAGE_KEY_WITEM, JSON.stringify(next));
    } catch {}
  };
  const saveEmis = (next: EMI[]) => {
    setEmis(next);
    try {
      localStorage.setItem(STORAGE_KEY_EMI, JSON.stringify(next));
    } catch {}
  };
  const savePurchases = (next: Purchase[]) => {
    setPurchases(next);
    try {
      localStorage.setItem(STORAGE_KEY_PUR, JSON.stringify(next));
    } catch {}
  };
  const saveExpenses = (next: Expense[]) => {
    setExpenses(next);
    try {
      localStorage.setItem(STORAGE_KEY_EXP, JSON.stringify(next));
    } catch {}
  };
  const saveSettlements = (next: Settlement[]) => {
    setSettlements(next);
    try {
      localStorage.setItem(STORAGE_KEY_SET, JSON.stringify(next));
    } catch {}
  };

  const addTransaction = (tx: Omit<Transaction, "id" | "createdAt">) => {
    const newTx: Transaction = { ...tx, id: uid("tx"), createdAt: Date.now() };
    saveTransactions([newTx, ...transactions]);
  };
  const updateTransaction = (id: string, updated: Partial<Transaction>) =>
    saveTransactions(transactions.map((t) => (t.id === id ? { ...t, ...updated } : t)));
  const deleteTransaction = (id: string) => {
    saveTransactions(transactions.filter((t) => t.id !== id));
    saveSettlements(settlements.filter((s) => s.transactionId !== id));
  };
  const deleteMultipleTransactions = (ids: string[]) => {
    const idSet = new Set(ids);
    saveTransactions(transactions.filter((t) => !idSet.has(t.id)));
    saveSettlements(settlements.filter((s) => !idSet.has(s.transactionId)));
  };
  // Toggle the fully-settled flag. Also auto-marks as settled if the
  // accumulated settlement log already covers the full amount.
  const settleDebt = (id: string, isSettled: boolean) =>
    saveTransactions(transactions.map((t) => (t.id === id ? { ...t, isSettled } : t)));

  const addCategory = (cat: Omit<Category, "id">) =>
    saveCategories([...categories, { ...cat, id: uid("cat") }]);
  const updateCategory = (id: string, updated: Partial<Category>) =>
    saveCategories(categories.map((c) => (c.id === id ? { ...c, ...updated } : c)));
  const deleteCategory = (id: string) => saveCategories(categories.filter((c) => c.id !== id));

  const addInvestment = (inv: Omit<Investment, "id" | "createdAt" | "contributions">) => {
    const newInv: Investment = {
      ...inv,
      id: uid("inv"),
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
    const newContribution: InvestmentContribution = { ...c, id: uid("ic"), createdAt: Date.now() };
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
  const updateContribution = (
    investmentId: string,
    contributionId: string,
    updated: Partial<InvestmentContribution>,
  ) =>
    saveInvestments(
      investments.map((i) =>
        i.id === investmentId
          ? {
              ...i,
              contributions: i.contributions.map((c) =>
                c.id === contributionId ? { ...c, ...updated } : c,
              ),
            }
          : i,
      ),
    );
  const addReturn = (investmentId: string, r: Omit<InvestmentContribution, "id" | "createdAt">) => {
    const newReturn: InvestmentContribution = { ...r, id: uid("ir"), createdAt: Date.now() };
    saveInvestments(
      investments.map((i) =>
        i.id === investmentId ? { ...i, returns: [...(i.returns ?? []), newReturn] } : i,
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
  const updateReturn = (
    investmentId: string,
    returnId: string,
    updated: Partial<InvestmentContribution>,
  ) =>
    saveInvestments(
      investments.map((i) =>
        i.id === investmentId
          ? {
              ...i,
              returns: (i.returns ?? []).map((r) => (r.id === returnId ? { ...r, ...updated } : r)),
            }
          : i,
      ),
    );

  const addWealthCategory = (cat: Omit<WealthCategory, "id">) =>
    saveWealthCategories([...wealthCategories, { ...cat, id: uid("wc") }]);
  const updateWealthCategory = (id: string, updated: Partial<WealthCategory>) =>
    saveWealthCategories(wealthCategories.map((c) => (c.id === id ? { ...c, ...updated } : c)));
  const deleteWealthCategory = (id: string) =>
    saveWealthCategories(wealthCategories.filter((c) => c.id !== id));
  const addWealthItem = (item: Omit<WealthItem, "id" | "createdAt">) =>
    saveWealthItems([{ ...item, id: uid("wi"), createdAt: Date.now() }, ...wealthItems]);
  const updateWealthItem = (id: string, updated: Partial<WealthItem>) =>
    saveWealthItems(wealthItems.map((i) => (i.id === id ? { ...i, ...updated } : i)));
  const deleteWealthItem = (id: string) => saveWealthItems(wealthItems.filter((i) => i.id !== id));

  const addEMI = (emi: Omit<EMI, "id" | "createdAt">) =>
    saveEmis([{ ...emi, id: uid("emi"), createdAt: Date.now() }, ...emis]);
  const updateEMI = (id: string, updated: Partial<EMI>) =>
    saveEmis(emis.map((e) => (e.id === id ? { ...e, ...updated } : e)));
  const deleteEMI = (id: string) => saveEmis(emis.filter((e) => e.id !== id));

  const addPurchase = (p: Omit<Purchase, "id" | "createdAt">) =>
    savePurchases([{ ...p, id: uid("pur"), createdAt: Date.now() }, ...purchases]);
  const updatePurchase = (id: string, updated: Partial<Purchase>) =>
    savePurchases(purchases.map((p) => (p.id === id ? { ...p, ...updated } : p)));
  const deletePurchase = (id: string) => savePurchases(purchases.filter((p) => p.id !== id));

  const addExpense = (e: Omit<Expense, "id" | "createdAt">) =>
    saveExpenses([{ ...e, id: uid("exp"), createdAt: Date.now() }, ...expenses]);
  const updateExpense = (id: string, updated: Partial<Expense>) =>
    saveExpenses(expenses.map((e) => (e.id === id ? { ...e, ...updated } : e)));
  const deleteExpense = (id: string) => saveExpenses(expenses.filter((e) => e.id !== id));

  const addSettlement = (s: Omit<Settlement, "id" | "createdAt">) => {
    const newSettlement: Settlement = { ...s, id: uid("set"), createdAt: Date.now() };
    saveSettlements([newSettlement, ...settlements]);
    // Auto-mark fully settled when the cumulative settled amount reaches/exceeds the transaction amount
    const tx = transactions.find((t) => t.id === s.transactionId);
    if (tx) {
      const totalSettled =
        settlements
          .filter((st) => st.transactionId === s.transactionId)
          .reduce((sum, st) => sum + st.amount, 0) + s.amount;
      if (totalSettled >= tx.amount && !tx.isSettled) {
        saveTransactions(transactions.map((t) => (t.id === tx.id ? { ...t, isSettled: true } : t)));
      }
    }
  };
  const deleteSettlement = (id: string) => {
    const settlement = settlements.find((s) => s.id === id);
    saveSettlements(settlements.filter((s) => s.id !== id));
    // If removing this settlement brings the total below the transaction amount,
    // auto-unsettle the transaction (unless it's a lent record).
    if (settlement) {
      const tx = transactions.find((t) => t.id === settlement.transactionId);
      if (tx && tx.isSettled) {
        const remaining = settlements
          .filter((s) => s.id !== id && s.transactionId === settlement.transactionId)
          .reduce((sum, s) => sum + s.amount, 0);
        if (remaining < tx.amount) {
          saveTransactions(
            transactions.map((t) => (t.id === tx.id ? { ...t, isSettled: false } : t)),
          );
        }
      }
    }
  };
  const clearSettlementsForTransaction = (transactionId: string) => {
    saveSettlements(settlements.filter((s) => s.transactionId !== transactionId));
  };
  const getSettlements = (transactionId: string) =>
    settlements
      .filter((s) => s.transactionId === transactionId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const getSettledAmount = (transactionId: string) =>
    settlements
      .filter((s) => s.transactionId === transactionId)
      .reduce((sum, s) => sum + s.amount, 0);

  const resetToSampleData = () => {
    saveTransactions(INITIAL_TRANSACTIONS);
    saveCategories(INITIAL_CATEGORIES);
    saveInvestments(INITIAL_INVESTMENTS);
    saveWealthCategories(INITIAL_WEALTH_CATEGORIES);
    saveWealthItems(INITIAL_WEALTH_ITEMS);
    saveEmis(INITIAL_EMIS);
    savePurchases(INITIAL_PURCHASES);
    saveExpenses(INITIAL_EXPENSES);
    setMode("income");
  };
  const clearAllData = () => {
    saveTransactions([]);
    saveInvestments([]);
    saveWealthItems([]);
    saveEmis([]);
    savePurchases([]);
    saveExpenses([]);
    saveSettlements([]);
  };

  const exportDataJSON = () =>
    JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        app: "IncomeTracker Pro",
        version: 5,
        currency,
        monthlyIncomeGoal,
        categories,
        transactions,
        investments,
        wealthCategories,
        wealthItems,
        emis,
        purchases,
        expenses,
        settlements,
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
      if (result.wealthCategories) saveWealthCategories(result.wealthCategories);
      if (result.wealthItems) saveWealthItems(result.wealthItems);
      if (result.emis) saveEmis(result.emis);
      if (result.purchases) savePurchases(result.purchases);
      if (result.expenses) saveExpenses(result.expenses);
      if (result.settlements) saveSettlements(result.settlements);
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
        wealthCategories,
        wealthItems,
        emis,
        purchases,
        expenses,
        settlements,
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
        updateContribution,
        addReturn,
        deleteReturn,
        updateReturn,
        addWealthCategory,
        updateWealthCategory,
        deleteWealthCategory,
        addWealthItem,
        updateWealthItem,
        deleteWealthItem,
        addEMI,
        updateEMI,
        deleteEMI,
        addPurchase,
        updatePurchase,
        deletePurchase,
        addExpense,
        updateExpense,
        deleteExpense,
        addSettlement,
        deleteSettlement,
        clearSettlementsForTransaction,
        getSettlements,
        getSettledAmount,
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
        defaultFlowType,
        setDefaultFlowType,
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
