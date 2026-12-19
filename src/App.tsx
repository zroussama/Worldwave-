import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell.tsx';
import { DiscoverPage } from './pages/DiscoverPage.tsx';
import { ExplorePage } from './pages/ExplorePage.tsx';
import { CountriesPage } from './pages/CountriesPage.tsx';
import { CountryDetailPage } from './pages/CountryDetailPage.tsx';
import { FavoritesPage } from './pages/FavoritesPage.tsx';
import { HistoryPage } from './pages/HistoryPage.tsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<DiscoverPage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/countries" element={<CountriesPage />} />
          <Route path="/countries/:code" element={<CountryDetailPage />} />
          <Route path="/favorites" element={<FavoritesPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
