import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../../api';
import type { CalendarNote } from '../../types';

const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab'];

const toDateString = (date: Date) => {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getIsoWeek = (date: Date) => {
  const target = new Date(date.valueOf());
  const dayNumber = (date.getDay() + 6) % 7;
  target.setDate(target.getDate() - dayNumber + 3);
  const firstThursday = target.valueOf();
  target.setMonth(0, 1);
  if (target.getDay() !== 4) {
    target.setMonth(0, 1 + ((4 - target.getDay() + 7) % 7));
  }
  return 1 + Math.ceil((firstThursday - target.valueOf()) / 604800000);
};

export function MyCalendar() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [annotation, setAnnotation] = useState('');
  const [annotations, setAnnotations] = useState<CalendarNote[]>([]);

  const loadAnnotations = async () => {
    const data = await apiFetch<CalendarNote[]>('/api/calendar-notes');
    setAnnotations(data);
  };

  useEffect(() => {
    loadAnnotations().catch(console.error);
  }, []);

  const days = useMemo(() => {
    const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
    const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();
    return { daysInMonth, firstDayOfMonth };
  }, [currentDate]);

  const handleDayClick = (day: number) => {
    const clickedDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    const dateString = toDateString(clickedDate);
    setSelectedDates((previous) => (previous.includes(dateString) ? previous.filter((date) => date !== dateString) : [...previous, dateString]));
  };

  const handleSaveAnnotation = async () => {
    if (selectedDates.length === 0 || !annotation.trim()) {
      alert('Selecione pelo menos um dia e adicione uma anotação');
      return;
    }
    await apiFetch('/api/calendar-notes', {
      method: 'POST',
      body: JSON.stringify({ dates: selectedDates, annotation })
    });
    setAnnotation('');
    setSelectedDates([]);
    await loadAnnotations();
  };

  const deleteAnnotation = async (id: string) => {
    await apiFetch(`/api/calendar-notes/${id}`, { method: 'DELETE' });
    await loadAnnotations();
  };

  const today = new Date();
  const isToday = (day: number) => day === today.getDate() && currentDate.getMonth() === today.getMonth() && currentDate.getFullYear() === today.getFullYear();
  const isWeekend = (day: number) => {
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    return date.getDay() === 0 || date.getDay() === 6;
  };

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Meu Calendário</h2>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))} className="px-4 py-2 rounded-xl bg-white/30 dark:bg-slate-800/30 hover:bg-white/50 dark:hover:bg-slate-800/50 transition">← Anterior</button>
        <div className="flex gap-4 items-center">
          <select value={currentDate.getMonth()} onChange={(event) => setCurrentDate(new Date(currentDate.getFullYear(), Number(event.target.value), 1))} className="px-4 py-2 rounded-xl bg-white/30 dark:bg-slate-800/30 border border-white/40 dark:border-slate-700/40 text-gray-900 dark:text-white">
            {months.map((month, i) => <option key={i} value={i}>{month}</option>)}
          </select>
          <select value={currentDate.getFullYear()} onChange={(event) => setCurrentDate(new Date(Number(event.target.value), currentDate.getMonth(), 1))} className="px-4 py-2 rounded-xl bg-white/30 dark:bg-slate-800/30 border border-white/40 dark:border-slate-700/40 text-gray-900 dark:text-white">
            {[...Array(10)].map((_, i) => <option key={i} value={2026 + i}>{2026 + i}</option>)}
          </select>
        </div>
        <button onClick={() => setCurrentDate(new Date())} className="px-4 py-2 rounded-xl bg-white/30 dark:bg-slate-800/30 hover:bg-white/50 dark:hover:bg-slate-800/50 transition">Hoje</button>
        <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))} className="px-4 py-2 rounded-xl bg-white/30 dark:bg-slate-800/30 hover:bg-white/50 dark:hover:bg-slate-800/50 transition">Próximo →</button>
      </div>

      <div className="bg-white/20 dark:bg-slate-800/20 border border-white/40 dark:border-slate-700/40 rounded-2xl p-6 backdrop-blur-md overflow-x-auto">
        <div className="grid grid-cols-[4rem_repeat(7,minmax(3rem,1fr))] gap-2 mb-4 min-w-[520px]">
          <div className="text-center font-bold text-purple-700 dark:text-purple-300 py-2">ISO</div>
          {weekDays.map((day) => <div key={day} className="text-center font-bold text-gray-700 dark:text-gray-300 py-2">{day}</div>)}
        </div>
        <div className="grid grid-cols-[4rem_repeat(7,minmax(3rem,1fr))] gap-2 min-w-[520px]">
          {[...Array(Math.ceil((days.firstDayOfMonth + days.daysInMonth) / 7))].map((_, weekIndex) => (
            <div key={`week-${weekIndex}`} className="contents">
              <div className="aspect-square rounded-lg bg-purple-500/10 text-purple-700 dark:text-purple-300 flex items-center justify-center font-bold">{getIsoWeek(new Date(currentDate.getFullYear(), currentDate.getMonth(), weekIndex * 7 + 1))}</div>
              {[...Array(7)].map((__, dayIndex) => {
                const day = weekIndex * 7 + dayIndex - days.firstDayOfMonth + 1;
                if (day < 1 || day > days.daysInMonth) return <div key={`${weekIndex}-${dayIndex}`} className="aspect-square" />;
                const dateString = toDateString(new Date(currentDate.getFullYear(), currentDate.getMonth(), day));
                const hasNote = annotations.some((note) => note.dates.includes(dateString));
                const isSelected = selectedDates.includes(dateString);
                return (
                  <button key={day} onClick={() => handleDayClick(day)} className={`relative aspect-square rounded-lg font-bold transition-all ${
                    isToday(day)
                      ? 'bg-gradient-to-br from-purple-500 to-pink-500 text-white scale-110 shadow-lg'
                      : isSelected
                        ? 'bg-blue-500/50 dark:bg-blue-900/50 text-white border-2 border-blue-400'
                        : isWeekend(day)
                          ? 'bg-gray-500/20 dark:bg-gray-800/20 text-gray-700 dark:text-gray-400 hover:bg-gray-500/30'
                          : 'bg-white/20 dark:bg-slate-800/30 text-gray-900 dark:text-white hover:bg-white/30 dark:hover:bg-slate-800/40'
                  }`}>
                    {day}
                    {hasNote && <span className="absolute bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-yellow-400" />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white/20 dark:bg-slate-800/20 border border-white/40 dark:border-slate-700/40 rounded-2xl p-6 backdrop-blur-md">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Anotações</h3>
        {selectedDates.length > 0 && (
          <div className="mb-4 p-4 rounded-xl bg-blue-500/20 dark:bg-blue-900/30 border border-blue-300/50">
            <p className="text-sm font-medium text-blue-700 dark:text-blue-300">{selectedDates.length} dia(s) selecionado(s):</p>
            <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">{selectedDates.map((date) => new Date(date).toLocaleDateString('pt-BR')).join(', ')}</p>
          </div>
        )}
        <textarea value={annotation} onChange={(event) => setAnnotation(event.target.value)} placeholder="Digite sua anotação para os dias selecionados..." className="w-full h-32 px-4 py-3 rounded-xl bg-white/30 dark:bg-slate-800/30 border border-white/40 dark:border-slate-700/40 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none" />
        <button onClick={handleSaveAnnotation} className="mt-4 w-full px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl font-bold hover:shadow-lg transition-all">Salvar Anotação</button>
      </div>

      <div className="space-y-3">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">Minhas Anotações</h3>
        {annotations.map((note) => (
          <div key={note.id} className="bg-white/20 dark:bg-slate-800/20 border border-white/40 dark:border-slate-700/40 rounded-xl p-4 backdrop-blur-md">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{note.dates.map((date) => new Date(date).toLocaleDateString('pt-BR')).join(', ')}</p>
                <p className="text-gray-900 dark:text-white mt-2">{note.annotation}</p>
              </div>
              <button onClick={() => deleteAnnotation(note.id)} className="p-2 hover:bg-red-500/30 rounded-lg text-red-500 transition" aria-label="Excluir anotação">✕</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
