import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar.tsx';
import { SiteFooter } from './SiteFooter.tsx';
import { PersistentPlayer } from '../player/PersistentPlayer.tsx';
import { AndroidDownloadBanner } from '../android/AndroidDownloadBanner.tsx';
import { useDocumentSeo } from '../../hooks/useDocumentSeo.ts';

export function AppShell() {
  useDocumentSeo();

  return (
    <div className="min-h-screen bg-transparent text-[#171B26]">
      <Navbar />
      <main className="ww-page-enter pb-52 sm:pb-44">
        <Outlet />
        <SiteFooter />
      </main>
      <AndroidDownloadBanner />
      <PersistentPlayer />
    </div>
  );
}
