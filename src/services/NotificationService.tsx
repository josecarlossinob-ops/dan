import { useEffect, useState } from 'react';
import { apiFetch } from '../api';
import type { AppNotification } from '../types';

export function NotificationCenter() {
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [pendingNotifications, setPendingNotifications] = useState<AppNotification[]>([]);

  useEffect(() => {
    requestNotificationPermission().catch(console.error);
    apiFetch<AppNotification[]>('/api/notifications').then(setPendingNotifications).catch(() => setPendingNotifications([]));
  }, []);

  async function requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
      const permission = await Notification.requestPermission();
      if (permission === 'granted' && 'serviceWorker' in navigator) {
        await navigator.serviceWorker.register('/service-worker.js');
        setNotificationsEnabled(true);
      }
    } else if ('Notification' in window && Notification.permission === 'granted') {
      setNotificationsEnabled(true);
    }
  }

  const toggleNotifications = async (enabled: boolean) => {
    setNotificationsEnabled(enabled);
    if (enabled) await requestNotificationPermission();
  };

  return (
    <div className="border-t border-white/20 dark:border-slate-700/20 pt-6 mt-6">
      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Centro de Notificações</h3>
      <div className="bg-white/20 dark:bg-slate-800/20 border border-white/40 dark:border-slate-700/40 rounded-2xl p-6 backdrop-blur-md">
        <div className="mb-6">
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={notificationsEnabled} onChange={(event) => toggleNotifications(event.target.checked)} className="w-5 h-5 rounded accent-purple-500" />
            <span className="text-sm font-medium text-gray-800 dark:text-gray-200">Receber notificações de despesas não pagas</span>
          </label>
        </div>
        {notificationsEnabled && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">Você receberá notificações automáticas no dia 6 de cada mês se houver despesas não pagas do mês anterior.</p>
            {pendingNotifications.length > 0 && (
              <div className="space-y-3 max-h-[300px] overflow-y-auto">
                <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">Alertas Pendentes:</p>
                {pendingNotifications.map((alert) => (
                  <div key={alert.id} className="bg-yellow-500/20 dark:bg-yellow-900/30 border border-yellow-300/50 dark:border-yellow-700/50 rounded-xl p-3">
                    <p className="text-sm font-bold text-yellow-800 dark:text-yellow-300">{alert.message}</p>
                    {alert.amount !== undefined && <p className="text-xs text-yellow-700 dark:text-yellow-400 mt-1">Valor: R$ {alert.amount.toFixed(2)}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function InAppNotifications({ notifications }: { notifications: AppNotification[] }) {
  return (
    <div className="fixed top-4 right-4 z-[9999] space-y-3 pointer-events-none">
      {notifications.map((notification) => (
        <div key={notification.id} className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-6 py-4 rounded-2xl shadow-2xl pointer-events-auto max-w-sm animate-in fade-in slide-in-from-right-4 duration-300">
          <p className="font-bold">{notification.title}</p>
          <p className="text-sm mt-1">{notification.message}</p>
        </div>
      ))}
    </div>
  );
}
