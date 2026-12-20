import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell.tsx';
import { DiscoverPage } from './pages/DiscoverPage.tsx';
import { ExplorePage } from './pages/ExplorePage.tsx';
import { CountriesPage } from './pages/CountriesPage.tsx';
import { CountryDetailPage } from './pages/CountryDetailPage.tsx';
import { GenresPage } from './pages/GenresPage.tsx';
import { GuidesPage } from './pages/GuidesPage.tsx';
import { FavoritesPage } from './pages/FavoritesPage.tsx';
import { HistoryPage } from './pages/HistoryPage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<DiscoverPage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/countries" element={<CountriesPage />} />
          <Route path="/countries/:code" element={<CountryDetailPage />} />
          <Route path="/genres" element={<GenresPage />} />
          <Route path="/genres/:slug" element={<GenresPage />} />
          <Route path="/guides" element={<GuidesPage />} />
          <Route path="/guides/:slug" element={<GuidesPage />} />
          <Route path="/favorites" element={<FavoritesPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
