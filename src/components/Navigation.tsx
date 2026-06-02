import { useDevice } from '../hooks/useDevice';

interface NavigationProps {
  page: 'dashboard' | 'calendar';
  setPage: (page: 'dashboard' | 'calendar') => void;
}

export function Navigation({ page, setPage }: NavigationProps) {
  const device = useDevice();
  const items = [
    { id: 'dashboard' as const, label: 'Dashboard', icon: '📊' },
    { id: 'calendar' as const, label: 'Calendário', icon: '📅' }
  ];

  if (device.isMobile) {
    return (
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-t border-white/20 dark:border-slate-700/20">
        <div className={`flex justify-around p-3 ${device.isAndroid ? 'pb-6' : 'pb-3'}`}>
          {items.map((item) => (
            <button key={item.id} onClick={() => setPage(item.id)} className={`rounded-xl px-4 py-2 font-bold ${page === item.id ? 'bg-purple-500 text-white' : 'text-gray-700 dark:text-gray-300'}`}>{item.icon} {item.label}</button>
          ))}
        </div>
      </nav>
    );
  }

  return (
    <aside className="w-64 border-r border-white/20 dark:border-slate-700/20 p-6 hidden md:block">
      <div className="space-y-3">
        {items.map((item) => (
          <button key={item.id} onClick={() => setPage(item.id)} className={`w-full rounded-xl px-4 py-3 text-left font-bold ${page === item.id ? 'bg-purple-500 text-white' : 'bg-white/20 text-gray-700 dark:text-gray-300'}`}>{item.icon} {item.label}</button>
        ))}
      </div>
    </aside>
  );
}
