import { useEffect, useState } from 'react';

export interface DeviceInfo {
  isAndroid: boolean;
  isIOS: boolean;
  isMobile: boolean;
  isDesktop: boolean;
  isStandalone: boolean;
  isChrome: boolean;
  isSafari: boolean;
  isFirefox: boolean;
  isFacebook: boolean;
}

export const useDevice = () => {
  const [device, setDevice] = useState<DeviceInfo>({
    isAndroid: false,
    isIOS: false,
    isMobile: false,
    isDesktop: true,
    isStandalone: false,
    isChrome: false,
    isSafari: false,
    isFirefox: false,
    isFacebook: false
  });

  useEffect(() => {
    const ua = navigator.userAgent;
    const standaloneNavigator = navigator as Navigator & { standalone?: boolean };
    const isAndroid = /Android/i.test(ua);
    const isIOS = /iPhone|iPad|iPod/i.test(ua);
    const isMobile = /Mobile|Android|iPhone|iPad|iPod/i.test(ua);
    const isStandalone = standaloneNavigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
    const isChrome = /Chrome|CriOS/i.test(ua) && !/Chromium/i.test(ua);
    const isSafari = /Safari/i.test(ua) && !/Chrome|CriOS/i.test(ua);
    const isFirefox = /Firefox|FxiOS/i.test(ua);
    const isFacebook = /FBAN|FBAV/i.test(ua);
    setDevice({ isAndroid, isIOS, isMobile, isDesktop: !isMobile, isStandalone, isChrome, isSafari, isFirefox, isFacebook });
  }, []);

  return device;
};
