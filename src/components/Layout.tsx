import type { ReactNode } from 'react';
import { useDevice } from '../hooks/useDevice';

export function Layout({ children }: { children: ReactNode }) {
  const device = useDevice();
  return (
    <div className={`min-h-screen ${device.isIOS ? 'pb-[env(safe-area-inset-bottom)]' : ''} ${device.isStandalone && device.isIOS ? 'pt-[env(safe-area-inset-top)]' : ''}`}>
      <div className="flex min-h-screen flex-col">
        <header className={`${device.isStandalone ? 'pt-[env(safe-area-inset-top)]' : ''} ${device.isIOS ? 'pb-2' : ''}`}>
          <div className="mx-auto max-w-7xl px-4 py-4">
            <h1 className="text-2xl font-black bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">FinanceFlow</h1>
          </div>
        </header>
        <main className="flex-1 pb-24 md:pb-8">{children}</main>
        <footer className={`${device.isAndroid || device.isMobile ? 'pb-[env(safe-area-inset-bottom)]' : ''}`} />
      </div>
    </div>
  );
}
