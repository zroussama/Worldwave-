import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar.tsx';
import { PersistentPlayer } from '../player/PersistentPlayer.tsx';

export function AppShell() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <main className="pb-24">
        <Outlet />
      </main>
      <PersistentPlayer />
    </div>
  );
}
