import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Transaction } from '../../types';

interface ComparisonChartProps {
  transactions: Transaction[];
}

export function ComparisonChart({ transactions }: ComparisonChartProps) {
  const [showChart, setShowChart] = useState(true);

  const chartData = useMemo(() => {
    const data = [];
    const today = new Date();
    for (let i = 5; i >= 0; i--) {
      const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const month = date.toLocaleString('pt-BR', { month: 'short' });
      const monthTransactions = transactions.filter((transaction) => {
        const transactionDate = new Date(transaction.date);
        return !transaction.is_parent && transactionDate.getMonth() === date.getMonth() && transactionDate.getFullYear() === date.getFullYear() && transactionDate <= today;
      });
      data.push({
        month: month.toUpperCase(),
        income: monthTransactions.filter((transaction) => transaction.type === 'income').reduce((sum, transaction) => sum + transaction.amount, 0),
        expense: monthTransactions.filter((transaction) => transaction.type === 'expense').reduce((sum, transaction) => sum + transaction.amount, 0)
      });
    }
    return data;
  }, [transactions]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white">Comparativo dos Últimos 6 Meses</h3>
        <button
          onClick={() => setShowChart(!showChart)}
          className={`px-4 py-2 rounded-xl font-semibold transition-all ${
            showChart
              ? 'bg-purple-500/20 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 hover:bg-purple-500/30'
              : 'bg-gray-500/20 dark:bg-gray-900/30 text-gray-700 dark:text-gray-400 hover:bg-gray-500/30'
          }`}
        >
          {showChart ? 'Ocultar' : 'Mostrar'}
        </button>
      </div>

      {showChart && (
        <div className="bg-white/30 dark:bg-slate-800/30 border border-white/40 dark:border-slate-700/40 rounded-2xl p-6 backdrop-blur-md">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis dataKey="month" stroke="rgb(107,114,128)" />
              <YAxis stroke="rgb(107,114,128)" />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  border: '1px solid rgba(255,255,255,0.3)',
                  borderRadius: '8px',
                  backdropFilter: 'blur(10px)'
                }}
              />
              <Legend />
              <Bar dataKey="income" fill="#10b981" name="Receitas" radius={[8, 8, 0, 0]} />
              <Bar dataKey="expense" fill="#ef4444" name="Despesas" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
