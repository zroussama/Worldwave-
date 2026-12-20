import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface RouteSeoMeta {
  title: string;
  description: string;
}

const DEFAULT_SEO: RouteSeoMeta = {
  title: 'WorldWave — Live Global Radio & Interactive 3D Earth',
  description:
    'Stream live radio stations from 200+ countries on an interactive 3D Earth and dotted globe. Free global radio player on web and Android with WorldWave.',
};

const ROUTE_SEO: Record<string, RouteSeoMeta> = {
  '/': DEFAULT_SEO,
  '/explore': {
    title: 'Explore 3D Earth Radio — WorldWave',
    description:
      'Rotate an interactive 3D Earth and dotted globe to discover live radio broadcasts, proportional station markers, and country directories in real time.',
  },
  '/countries': {
    title: 'Radio Stations by Country & Continent — WorldWave',
    description:
      'Browse live radio stations organized by continent and country. Jump into local music, news, talk, and culture broadcasts worldwide.',
  },
  '/favorites': {
    title: 'Saved Favorite Stations — WorldWave',
    description:
      'Access your saved favorite global radio stations instantly with one-click live streaming, volume control, and similar station recommendations.',
  },
  '/history': {
    title: 'Listening History — WorldWave',
    description:
      'Return to recently played live radio broadcasts from around the world in your private local listening history.',
  },
};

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

/**
 * Synchronizes document title, meta description, OpenGraph/Twitter tags,
 * and canonical URL dynamically per client-side route.
 */
export function useDocumentSeo(): void {
  const { pathname } = useLocation();

  useEffect(() => {
    const configuredSiteUrl = (import.meta.env.VITE_SITE_URL as string | undefined)?.trim().replace(/\/+$/, '');
    const origin = configuredSiteUrl || window.location.origin;
    const canonicalUrl = `${origin}${pathname}`;

    let meta = ROUTE_SEO[pathname];
    if (!meta && pathname.startsWith('/countries/')) {
      const code = pathname.replace('/countries/', '').split('/')[0]?.toUpperCase();
      meta = {
        title: `${code || 'Country'} Live Radio Stations — WorldWave`,
        description: `Listen to live online radio stations broadcasting from ${code || 'this country'} on WorldWave with instant HLS streaming and favorites.`,
      };
    }

    const resolved = meta ?? DEFAULT_SEO;
    document.title = resolved.title;

    upsertCanonical(canonicalUrl);
    upsertMeta('meta[name="description"]', { name: 'description' }, resolved.description);
    upsertMeta('meta[property="og:url"]', { property: 'og:url' }, canonicalUrl);
    upsertMeta('meta[property="og:title"]', { property: 'og:title' }, resolved.title);
    upsertMeta('meta[property="og:description"]', { property: 'og:description' }, resolved.description);
    upsertMeta('meta[property="og:image"]', { property: 'og:image' }, `${origin}/worldwave-og.jpg`);
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title' }, resolved.title);
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description' }, resolved.description);
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image' }, `${origin}/worldwave-og.jpg`);
  }, [pathname]);
}
