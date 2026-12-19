import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar.tsx';
import { PersistentPlayer } from '../player/PersistentPlayer.tsx';

export function AppShell() {
  return (
    <div className="min-h-screen bg-transparent text-slate-100">
      <Navbar />
      <main className="pb-28">
        <Outlet />
      </main>
      <PersistentPlayer />
    </div>
  );
}
