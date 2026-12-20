import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  getGenreBySlug,
  getGuideBySlug,
  resolveCountryParam,
} from '../data/seoCatalog.ts';

interface BreadcrumbItem {
  name: string;
  path: string;
}

interface PageSeoOptions {
  title: string;
  description: string;
  canonicalPath?: string;
  noindex?: boolean;
  breadcrumbs?: BreadcrumbItem[];
}

const DEFAULT_SEO: PageSeoOptions = {
  title: 'WorldWave — 3D World Radio Globe & Live Stations',
  description:
    'Explore live global radio stations on an interactive 3D Earth and dotted radio globe. Discover music, news, and local voices worldwide with WorldWave.',
};

const ROUTE_SEO: Record<string, PageSeoOptions> = {
  '/': DEFAULT_SEO,
  '/explore': {
    title: 'Interactive 3D Radio Globe — WorldWave',
    description:
      'Rotate an interactive 3D Earth and dotted wireframe globe to discover live world radio stations, real station coordinates, and country directories.',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: '3D Radio Globe', path: '/explore' },
    ],
  },
  '/countries': {
    title: 'Radio Stations by Country & Continent — WorldWave',
    description:
      'Browse international live radio stations organized by continent and country across Africa, Europe, Asia, the Americas, and Oceania.',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Countries', path: '/countries' },
    ],
  },
  '/genres': {
    title: 'Live Radio Stations by Genre — WorldWave',
    description:
      'Discover live jazz, classical, electronic, news, rock, and world music radio stations streaming worldwide on WorldWave.',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Genres', path: '/genres' },
    ],
  },
  '/guides': {
    title: 'Global Radio Guides & Engineering — WorldWave',
    description:
      'Read practical guides on listening to international radio, exploring radio culture across countries, and how a 3D radio globe works.',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Guides', path: '/guides' },
    ],
  },
  '/favorites': {
    title: 'Saved Favorite Stations — WorldWave',
    description:
      'Access your saved favorite global radio stations instantly with live streaming and similar station suggestions.',
    noindex: true,
  },
  '/history': {
    title: 'Listening History — WorldWave',
    description:
      'Return to recently played live radio broadcasts in your private local listening history.',
    noindex: true,
  },
};

const DYNAMIC_LD_ID = 'ww-route-jsonld';

function isDevPreviewHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.startsWith('ais-dev-') ||
    host.startsWith('ais-pre-')
  );
}

function upsertMeta(selector: string, attrs: Record<string, string>, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v);
    }
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function getSiteOrigin(): string {
  const configured = (import.meta.env.VITE_SITE_URL as string | undefined)
    ?.trim()
    .replace(/\/+$/, '');
  if (configured) return configured;
  if (typeof window !== 'undefined' && !isDevPreviewHost()) {
    return window.location.origin;
  }
  return 'https://worldwavefm.netlify.app';
}

function upsertBreadcrumbs(origin: string, items?: BreadcrumbItem[]): void {
  const existing = document.getElementById(DYNAMIC_LD_ID);
  if (!items || items.length === 0) {
    existing?.remove();
    return;
  }

  const payload = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${origin}${item.path}`,
    })),
  };

  let script = existing as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = DYNAMIC_LD_ID;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(payload);
}

export function applyPageSeo(options: PageSeoOptions): void {
  if (typeof document === 'undefined') return;
  const origin = getSiteOrigin();
  const canonicalPath = options.canonicalPath ?? window.location.pathname;
  const canonicalUrl = `${origin}${canonicalPath}`;
  const shouldNoindex = Boolean(options.noindex) || isDevPreviewHost();

  document.title = options.title;
  upsertCanonical(canonicalUrl);
  upsertMeta(
    'meta[name="robots"]',
    { name: 'robots' },
    shouldNoindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1',
  );
  upsertMeta('meta[name="description"]', { name: 'description' }, options.description);
  upsertMeta('meta[property="og:url"]', { property: 'og:url' }, canonicalUrl);
  upsertMeta('meta[property="og:title"]', { property: 'og:title' }, options.title);
  upsertMeta('meta[property="og:description"]', { property: 'og:description' }, options.description);
  upsertMeta('meta[property="og:image"]', { property: 'og:image' }, `${origin}/worldwave-og.jpg`);
  upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title' }, options.title);
  upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description' }, options.description);
  upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image' }, `${origin}/worldwave-og.jpg`);
  upsertBreadcrumbs(origin, options.breadcrumbs);
}

/**
 * Synchronizes document metadata, robots indexing guard, canonical URL,
 * and BreadcrumbList JSON-LD dynamically on every route transition.
 */
export function useDocumentSeo(): void {
  const { pathname } = useLocation();

  useEffect(() => {
    const cleanPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';
    const staticSeo = ROUTE_SEO[cleanPath];
    if (staticSeo) {
      applyPageSeo({ ...staticSeo, canonicalPath: cleanPath });
      return;
    }

    if (cleanPath.startsWith('/countries/')) {
      const rawParam = cleanPath.replace('/countries/', '').split('/')[0] ?? '';
      const { isoCode, featured } = resolveCountryParam(rawParam);
      if (featured) {
        applyPageSeo({
          title: `Radio Stations in ${featured.name} — Live WorldWave`,
          description: featured.intro,
          canonicalPath: `/countries/${featured.slug}`,
          breadcrumbs: [
            { name: 'Home', path: '/' },
            { name: 'Countries', path: '/countries' },
            { name: featured.name, path: `/countries/${featured.slug}` },
          ],
        });
        return;
      }
      applyPageSeo({
        title: `${isoCode} Live Radio Stations — WorldWave`,
        description: `Listen to live online radio stations broadcasting from ${isoCode} on WorldWave with instant streaming and favorites.`,
        canonicalPath: `/countries/${isoCode}`,
        breadcrumbs: [
          { name: 'Home', path: '/' },
          { name: 'Countries', path: '/countries' },
          { name: isoCode, path: `/countries/${isoCode}` },
        ],
      });
      return;
    }

    if (cleanPath.startsWith('/genres/')) {
      const slug = cleanPath.replace('/genres/', '').split('/')[0] ?? '';
      const genre = getGenreBySlug(slug);
      if (genre) {
        applyPageSeo({
          title: `${genre.headline} — WorldWave`,
          description: genre.description,
          canonicalPath: `/genres/${genre.slug}`,
          breadcrumbs: [
            { name: 'Home', path: '/' },
            { name: 'Genres', path: '/genres' },
            { name: genre.name, path: `/genres/${genre.slug}` },
          ],
        });
        return;
      }
    }

    if (cleanPath.startsWith('/guides/')) {
      const slug = cleanPath.replace('/guides/', '').split('/')[0] ?? '';
      const article = getGuideBySlug(slug);
      if (article) {
        applyPageSeo({
          title: `${article.title} — WorldWave`,
          description: article.summary,
          canonicalPath: `/guides/${article.slug}`,
          breadcrumbs: [
            { name: 'Home', path: '/' },
            { name: 'Guides', path: '/guides' },
            { name: article.title, path: `/guides/${article.slug}` },
          ],
        });
        return;
      }
    }

    // Unknown paths render the 404 page and must not be indexed
    applyPageSeo({
      title: 'Page Not Found — WorldWave',
      description: 'The requested page could not be found on WorldWave.',
      canonicalPath: cleanPath,
      noindex: true,
    });
  }, [pathname]);
}
