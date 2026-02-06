
export enum TransactionType {
  INCOME = 'income',
  EXPENSE = 'expense'
}

export interface Transaction {
  id: string;
  date: string;
  amount: number;
  type: TransactionType;
  category: string;
  description: string;
}

export interface Employee {
  id: string;
  name: string;
  position: string;
  salaryType: 'monthly' | 'weekly' | 'daily';
  baseSalary: number;
  bonus: number;
  deductions: number;
  attendanceDays: number;
}

export interface Product {
  id: string;
  name: string;
  quantity: number;
  buyPrice: number;
  sellPrice: number;
  minQuantity: number;
}

export interface ZakatConfig {
  goldPrice: number;
  debtToDeduct: number;
  otherAssets: number;
}

export interface AIRecommendation {
  type: 'inventory' | 'finance' | 'staff' | 'warning';
  title: string;
  message: string;
  priority: 'high' | 'medium' | 'low';
}

export interface ForecastData {
  month: string;
  optimistic: number;
  realistic: number;
  pessimistic: number;
}
