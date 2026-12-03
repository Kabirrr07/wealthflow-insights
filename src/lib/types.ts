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
  flowType: TransactionType;
  counterparty?: string | undefined;
  paymentMethod?: string | undefined;
  tags?: string[] | undefined;
  isSettled?: boolean | undefined;
  dueDate?: string | undefined;
  createdAt: number;
}

export interface Settlement {
  id: string;
  transactionId: string;
  amount: number;
  date: string; // YYYY-MM-DD
  note?: string | undefined;
  createdAt: number;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  mode: Mode | "both";
  iconName?: string;
  budgetMonthly?: number;
}

export interface Person {
  id: string;
  name: string;
  color: string;
}

export interface InvestmentContribution {
  id: string;
  amount: number;
  date: string;
  note?: string | undefined;
  createdAt: number;
}

export interface Investment {
  id: string;
  name: string;
  type: string;
  initialValue: number;
  currentValue: number;
  contributions: InvestmentContribution[];
  returns?: InvestmentContribution[];
  color: string;
  createdAt: number;
}

export interface WealthCategory {
  id: string;
  name: string;
  color: string;
  iconName?: string;
}

export interface WealthItem {
  id: string;
  name: string;
  categoryId: string;
  amount: number;
  note?: string | undefined;
  color: string;
  createdAt: number;
}

export interface EMI {
  id: string;
  name: string;
  totalAmount: number; // total principal to repay
  monthlyAmount: number; // recurring monthly EMI
  interestRate: number; // annual interest rate %
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  category?: string | undefined;
  note?: string | undefined;
  color: string;
  createdAt: number;
  paidCount?: number | undefined; // manual override: number of EMIs already paid (auto-increments monthly)
}

export interface Purchase {
  id: string;
  name: string;
  amount: number;
  date: string; // YYYY-MM-DD
  category?: string | undefined;
  note?: string | undefined;
  color: string;
  createdAt: number;
}

export interface Expense {
  id: string;
  name: string;
  amount: number;
  date: string; // YYYY-MM-DD
  category?: string | undefined;
  note?: string | undefined;
  color: string;
  createdAt: number;
}

export interface CurrencyConfig {
  symbol: string;
  code: string;
  locale: string;
}
