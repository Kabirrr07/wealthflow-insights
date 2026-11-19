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

export interface CurrencyConfig {
  symbol: string;
  code: string;
  locale: string;
}
