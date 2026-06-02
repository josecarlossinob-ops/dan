import type { Transaction } from '../../types';

interface IncomeModalProps {
  currentYear: number;
  selectedIncomeMonth: number;
  setSelectedIncomeMonth: (month: number) => void;
  setShowIncomeModal: (show: boolean) => void;
  transactions: Transaction[];
}

export function IncomeModal({ currentYear, selectedIncomeMonth, setSelectedIncomeMonth, setShowIncomeModal, transactions }: IncomeModalProps) {
  const incomeTransactionsOfMonth = transactions.filter((transaction) => {
    const date = new Date(transaction.date);
    return transaction.type === 'income' && !transaction.is_parent && date.getFullYear() === currentYear && date.getMonth() === selectedIncomeMonth;
  });
  const totalIncomeMonth = incomeTransactionsOfMonth.reduce((sum, transaction) => sum + transaction.amount, 0);

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-xl flex items-center justify-center z-50 p-4">
      <div className="w-full max-w-2xl max-h-[85vh] overflow-hidden bg-white/25 dark:bg-slate-900/25 border border-white/40 dark:border-white/20 rounded-3xl backdrop-blur-2xl shadow-2xl shadow-black/20 p-8 glass-appear">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-3xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 dark:from-green-400 dark:to-emerald-400 bg-clip-text text-transparent">
            Histórico de Receitas
          </h2>
          <button
            onClick={() => setShowIncomeModal(false)}
            className="p-3 hover:bg-white/20 dark:hover:bg-slate-800/50 rounded-full transition-all duration-200 text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
            aria-label="Fechar histórico de receitas"
          >
            <span className="text-2xl">✕</span>
          </button>
        </div>

        <div className="flex gap-3 mb-8 overflow-x-auto pb-2 scroll-smooth">
          {[...Array(12)].map((_, i) => {
            const monthDate = new Date(currentYear, i);
            const monthName = monthDate.toLocaleString('pt-BR', { month: 'short' });
            const isSelected = i === selectedIncomeMonth;
            return (
              <button
                key={i}
                onClick={() => setSelectedIncomeMonth(i)}
                className={`px-5 py-2 rounded-xl whitespace-nowrap backdrop-blur-md transition-all duration-200 font-semibold text-sm ${
                  isSelected
                    ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-lg shadow-green-500/30 border border-white/40'
                    : 'bg-white/15 dark:bg-slate-800/30 text-gray-700 dark:text-gray-300 border border-white/20 dark:border-white/10 hover:bg-white/25 dark:hover:bg-slate-800/40'
                }`}
              >
                {monthName.toUpperCase()}
              </button>
            );
          })}
        </div>

        <div className="space-y-3 max-h-[45vh] overflow-y-auto scroll-smooth pr-1">
          {incomeTransactionsOfMonth.length === 0 ? (
            <div className="text-center text-gray-500 dark:text-gray-400 py-12">
              <p className="text-lg font-medium">Nenhuma receita neste mês</p>
              <p className="text-sm mt-2">Comece adicionando uma nova receita</p>
            </div>
          ) : (
            incomeTransactionsOfMonth.map((transaction) => (
              <div
                key={transaction.id}
                className="bg-white/10 dark:bg-slate-800/20 border border-green-200/30 dark:border-green-700/30 rounded-2xl p-5 backdrop-blur-lg hover:bg-white/15 dark:hover:bg-slate-800/30 transition-all duration-200 hover:shadow-lg hover:shadow-green-500/10"
              >
                <div className="flex items-start justify-between mb-3 gap-4">
                  <div>
                    <h4 className="font-bold text-gray-900 dark:text-white text-base">{transaction.description}</h4>
                    <div className="flex gap-3 mt-2 flex-wrap">
                      <span className="text-xs text-gray-600 dark:text-gray-400">📅 {new Date(transaction.date).toLocaleDateString('pt-BR')}</span>
                      <span className="text-xs text-gray-600 dark:text-gray-400">🏷️ {transaction.category}</span>
                    </div>
                  </div>
                  <span className="text-xl font-bold text-green-600 dark:text-green-400 whitespace-nowrap">R$ {transaction.amount.toFixed(2)}</span>
                </div>
                {transaction.notes && (
                  <div className="mt-3 pt-3 border-t border-white/20 dark:border-slate-700/30">
                    <p className="text-sm text-gray-700 dark:text-gray-300 italic">💬 {transaction.notes}</p>
                  </div>
                )}
                {transaction.installments > 1 && (
                  <div className="mt-3 pt-3 border-t border-white/20 dark:border-slate-700/30">
                    <p className="text-xs font-semibold text-green-700 dark:text-green-400">🧾 Parcela {transaction.installment_number} de {transaction.installments}</p>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Valor da parcela: R$ {transaction.amount.toFixed(2)}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <div className="mt-6 pt-6 border-t border-white/20 dark:border-slate-700/30">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gradient-to-br from-green-500/20 to-emerald-500/10 dark:from-green-900/40 dark:to-emerald-900/20 border border-green-300/50 dark:border-green-700/40 rounded-2xl p-4 backdrop-blur-md">
              <p className="text-xs font-semibold text-green-700 dark:text-green-300">Total de Receitas</p>
              <p className="text-2xl font-bold text-green-700 dark:text-green-400 mt-2">R$ {totalIncomeMonth.toFixed(2)}</p>
            </div>
            <div className="bg-gradient-to-br from-blue-500/20 to-cyan-500/10 dark:from-blue-900/40 dark:to-cyan-900/20 border border-blue-300/50 dark:border-blue-700/40 rounded-2xl p-4 backdrop-blur-md">
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-300">Número de Receitas</p>
              <p className="text-2xl font-bold text-blue-700 dark:text-blue-400 mt-2">{incomeTransactionsOfMonth.length}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
