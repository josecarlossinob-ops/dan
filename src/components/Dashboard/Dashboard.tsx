import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../../api';
import type { Transaction } from '../../types';
import { ComparisonChart } from './ComparisonChart';
import { ExpenseModal } from './ExpenseModal';
import { IncomeModal } from './IncomeModal';
import { TransactionsList } from './TransactionsList';
import { NotificationCenter } from '../../services/NotificationService';

export function calculateBalance(transactions: Transaction[]) {
  const today = new Date();
  const applicableTransactions = transactions.filter((transaction) => {
    const transactionDate = new Date(transaction.date);
    if (transaction.is_parent) return false;
    if (transactionDate > today) return false;
    return transactionDate <= today;
  });
  const income = applicableTransactions.filter((transaction) => transaction.type === 'income').reduce((sum, transaction) => sum + transaction.amount, 0);
  const expense = applicableTransactions.filter((transaction) => transaction.type === 'expense').reduce((sum, transaction) => sum + transaction.amount, 0);
  return income - expense;
}

export function Dashboard() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [showIncomeModal, setShowIncomeModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [selectedIncomeMonth, setSelectedIncomeMonth] = useState(new Date().getMonth());
  const [selectedExpenseMonth, setSelectedExpenseMonth] = useState(new Date().getMonth());

  const loadTransactions = async () => {
    const data = await apiFetch<Transaction[]>('/api/transactions');
    setTransactions(data);
  };

  useEffect(() => {
    loadTransactions().catch(console.error);
  }, []);

  const currentYear = new Date().getFullYear();
  const balance = useMemo(() => calculateBalance(transactions), [transactions]);
  const currentMonthTransactions = transactions.filter((transaction) => {
    const date = new Date(transaction.date);
    const today = new Date();
    return !transaction.is_parent && date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
  });
  const monthIncome = currentMonthTransactions.filter((transaction) => transaction.type === 'income').reduce((sum, transaction) => sum + transaction.amount, 0);
  const monthExpense = currentMonthTransactions.filter((transaction) => transaction.type === 'expense').reduce((sum, transaction) => sum + transaction.amount, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button onClick={() => setShowIncomeModal(true)} className="rounded-2xl border border-green-300/50 bg-green-500/20 p-6 text-left backdrop-blur-md">
          <p className="text-sm font-bold text-green-700 dark:text-green-300">Receitas do mês</p>
          <p className="mt-2 text-3xl font-black text-green-700 dark:text-green-400">R$ {monthIncome.toFixed(2)}</p>
        </button>
        <button onClick={() => setShowExpenseModal(true)} className="rounded-2xl border border-red-300/50 bg-red-500/20 p-6 text-left backdrop-blur-md">
          <p className="text-sm font-bold text-red-700 dark:text-red-300">Despesas do mês</p>
          <p className="mt-2 text-3xl font-black text-red-700 dark:text-red-400">R$ {monthExpense.toFixed(2)}</p>
        </button>
        <div className="rounded-2xl border border-purple-300/50 bg-purple-500/20 p-6 backdrop-blur-md">
          <p className="text-sm font-bold text-purple-700 dark:text-purple-300">Saldo aplicável</p>
          <p className="mt-2 text-3xl font-black text-purple-700 dark:text-purple-400">R$ {balance.toFixed(2)}</p>
        </div>
      </div>
      <ComparisonChart transactions={transactions} />
      <section className="rounded-2xl border border-white/40 bg-white/20 p-6 backdrop-blur-md dark:border-slate-700/40 dark:bg-slate-800/20">
        <h3 className="mb-4 text-xl font-bold text-gray-900 dark:text-white">Últimas Transações</h3>
        <TransactionsList transactions={transactions} onTransactionsChanged={loadTransactions} />
      </section>
      <section className="rounded-2xl border border-white/40 bg-white/20 p-6 backdrop-blur-md dark:border-slate-700/40 dark:bg-slate-800/20">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white">Configurações de Salário</h3>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">Defina salário, recorrências e preferências financeiras.</p>
        <NotificationCenter />
      </section>
      {showIncomeModal && <IncomeModal currentYear={currentYear} selectedIncomeMonth={selectedIncomeMonth} setSelectedIncomeMonth={setSelectedIncomeMonth} setShowIncomeModal={setShowIncomeModal} transactions={transactions} />}
      {showExpenseModal && <ExpenseModal currentYear={currentYear} selectedExpenseMonth={selectedExpenseMonth} setSelectedExpenseMonth={setSelectedExpenseMonth} setShowExpenseModal={setShowExpenseModal} transactions={transactions} />}
    </div>
  );
}
