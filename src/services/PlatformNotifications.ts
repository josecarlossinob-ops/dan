export interface PlatformNotificationOptions {
  body: string;
  icon?: string;
  tag?: string;
  requireInteraction?: boolean;
}

const showCustomNotification = (title: string, options: PlatformNotificationOptions) => {
  window.dispatchEvent(new CustomEvent('financeflow:toast', { detail: { title, ...options } }));
};

export const sendPlatformNotification = async (title: string, options: PlatformNotificationOptions) => {
  const ua = navigator.userAgent;
  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true || window.matchMedia('(display-mode: standalone)').matches;

  if (isAndroid || (!isIOS && 'Notification' in window)) {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, {
        body: options.body,
        icon: options.icon || '/icons/icon.svg',
        badge: '/icons/badge.svg',
        tag: options.tag,
        requireInteraction: options.requireInteraction
      });
      return;
    }
  }

  if (isIOS && isStandalone && 'Notification' in window && Notification.permission === 'granted') {
    new Notification(title, options);
    return;
  }

  showCustomNotification(title, options);
};
