export type TransactionType = 'income' | 'expense';
export type TransactionStatus = 'completed' | 'pending' | 'paid' | 'parcelado';

export interface Transaction {
  id: string;
  user_id?: string;
  description: string;
  amount: number;
  type: TransactionType;
  date: string;
  category: string;
  notes?: string;
  installments: number;
  installment_number: number;
  parent_transaction_id?: string;
  is_parent?: boolean;
  status: TransactionStatus;
  paid_at?: string;
}

export interface CalendarNote {
  id: string;
  dates: string[];
  annotation: string;
  created_at: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  amount?: number;
  read?: boolean;
  created_at?: string;
}

export interface User {
  id: string;
  email: string;
  name?: string;
}
