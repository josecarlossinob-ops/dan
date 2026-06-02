import { useState } from 'react';
import { LoginPage } from './components/Auth/LoginPage';
import { MyCalendar } from './components/Calendar/MyCalendar';
import { Dashboard } from './components/Dashboard/Dashboard';
import { Layout } from './components/Layout';
import { Navigation } from './components/Navigation';
import type { User } from './types';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [page, setPage] = useState<'dashboard' | 'calendar'>('dashboard');

  if (!user) return <LoginPage setUser={setUser} setPage={setPage} />;

  return (
    <Layout>
      <div className="mx-auto flex max-w-7xl gap-6 px-4">
        <Navigation page={page} setPage={setPage} />
        <div className="flex-1 py-4">{page === 'calendar' ? <MyCalendar /> : <Dashboard />}</div>
      </div>
    </Layout>
  );
}
