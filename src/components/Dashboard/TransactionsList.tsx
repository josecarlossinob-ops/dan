import { useEffect, useState } from 'react';
import { apiFetch } from '../../api';
import type { Transaction } from '../../types';

interface TransactionsListProps {
  transactions: Transaction[];
  onTransactionsChanged: () => void;
}

export function TransactionsList({ transactions, onTransactionsChanged }: TransactionsListProps) {
  const [monthClosingModal, setMonthClosingModal] = useState(false);
  const [unpaidExpenses, setUnpaidExpenses] = useState<Transaction[]>([]);

  const loadUnpaidExpenses = async (month: Date) => {
    const data = await apiFetch<Transaction[]>(`/api/transactions/unpaid?month=${month.getMonth()}&year=${month.getFullYear()}`);
    setUnpaidExpenses(data);
  };

  useEffect(() => {
    const checkMonthEnding = async () => {
      const today = new Date();
      if (today.getDate() === 1) {
        const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        await loadUnpaidExpenses(lastMonth);
        setMonthClosingModal(true);
      }
    };
    checkMonthEnding().catch(console.error);
  }, []);

  const markAsPaid = async (transactionId: string) => {
    await apiFetch(`/api/transactions/${transactionId}/mark-paid`, { method: 'PUT' });
    await loadUnpaidExpenses(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1));
    onTransactionsChanged();
  };

  return (
    <div className="space-y-3">
      {transactions.filter((transaction) => !transaction.is_parent).slice(0, 8).map((transaction) => (
        <div key={transaction.id} className="bg-white/20 dark:bg-slate-800/20 border border-white/40 dark:border-slate-700/40 rounded-xl p-4 backdrop-blur-md flex items-center justify-between gap-4">
          <div>
            <h4 className="font-bold text-gray-900 dark:text-white">{transaction.installments > 1 ? '🧾 ' : ''}{transaction.description}</h4>
            <p className="text-sm text-gray-600 dark:text-gray-400">{new Date(transaction.date).toLocaleDateString('pt-BR')} · {transaction.category} · {transaction.status}</p>
          </div>
          <span className={`font-bold ${transaction.type === 'income' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
            {transaction.type === 'income' ? '+' : '-'} R$ {transaction.amount.toFixed(2)}
          </span>
        </div>
      ))}

      {monthClosingModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-2xl max-h-[80vh] overflow-hidden bg-white/20 dark:bg-slate-900/30 border border-white/30 rounded-3xl backdrop-blur-2xl p-8 glass-appear">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Finalizando Mês - Marque suas Despesas Pagas</h2>
            <div className="space-y-3 max-h-[60vh] overflow-y-auto">
              {unpaidExpenses.map((expense) => (
                <div key={expense.id} className="bg-white/10 dark:bg-slate-800/30 border border-red-300/50 dark:border-red-700/50 rounded-2xl p-4 flex items-center justify-between gap-4">
                  <div className="flex-1">
                    <h4 className="font-bold text-gray-900 dark:text-white">{expense.description}</h4>
                    <p className="text-sm text-gray-700 dark:text-gray-400 mt-1">R$ {expense.amount.toFixed(2)}</p>
                  </div>
                  <button onClick={() => markAsPaid(expense.id)} className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl font-bold hover:shadow-lg transition">Pago</button>
                </div>
              ))}
            </div>
            {unpaidExpenses.length === 0 && <p className="text-center text-gray-500 dark:text-gray-400 py-8">Parabéns! Todas as despesas do mês anterior foram pagas</p>}
            <button onClick={() => setMonthClosingModal(false)} className="mt-6 w-full px-6 py-3 bg-purple-500/30 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded-xl font-bold hover:bg-purple-500/40 transition">Finalizar</button>
          </div>
        </div>
      )}
    </div>
  );
}
