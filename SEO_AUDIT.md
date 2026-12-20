# WorldWave — Technical SEO Audit & Organic Growth Strategy

**Brand:** WorldWave — *One planet. Thousands of voices.*
**Positioning:** Global Radio Discovery through 3D Geospatial Exploration (`3D Radio` · `World Radio` · `Radio Globe`)
**Production URL:** https://worldwavefm.netlify.app/
**Repository:** https://github.com/zroussama/Worldwave-

> **Honesty Principle:** No ranking position is guaranteed. Search volumes, keyword difficulty scores, Core Web Vitals field measurements, and Google Search Console analytics are **not** fabricated here — verify them directly in Google Search Console, PageSpeed Insights, and legitimate keyword tools after deployment.

---

## Phase 1 — Actual Codebase Audit Report

| Area | Previous Implementation | Detected Issue | SEO Impact | Fix Applied | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| `index.html` `<meta name="keywords">` | Included static meta keywords tag | Google ignores meta keywords; clutters head | None / outdated practice | Removed `<meta name="keywords">` | Done |
| `index.html` Canonical & OG URLs | Relative `/worldwave-og.jpg`; missing static `<link rel="canonical">` | Crawlers/scrapers without JS may fail to resolve absolute preview image or canonical | Medium | Added static `canonical`, `og:url`, and absolute `https://worldwavefm.netlify.app/worldwave-og.jpg` | Done |
| `index.html` JSON-LD | `WebApplication` + `WebSite` without `Organization` or `@id` links | Weak entity graph linking brand to founder/GitHub/LinkedIn | Medium | Added truthful `@graph` with `Organization`, `WebSite` (`SearchAction`), and `WebApplication` (zero fake ratings/counts) | Done |
| `src/hooks/useDocumentSeo.ts` | Always emitted indexable defaults even on dev previews; no breadcrumbs | Dev/staging hosts (`localhost`, `ais-dev-*`) risk duplicate indexing; missing `BreadcrumbList` schema | High | Added automatic `noindex, nofollow` on dev/preview hosts, dynamic `BreadcrumbList` JSON-LD, and `noindex` on Favorites/History/404 | Done |
| `src/App.tsx` Routing | `<Route path="*" element={<Navigate to="/" replace />} />` | Soft-404 redirect confuses search crawlers | High | Added dedicated `NotFoundPage` returning `noindex` metadata | Done |
| Country URLs | Only ISO codes (`/countries/TN`) | Poor human/search readability for queries like *radio stations in Tunisia* | High | Added slug resolver supporting `/countries/tunisia`, `/countries/france`, `/countries/germany`, `/countries/japan`, `/countries/united-states`, `/countries/united-kingdom`, plus neighboring countries (ISO fallback preserved) | Done |
| Genre Discovery URLs | Search-query-only filtering (`/?q=jazz`) | No dedicated indexable hub for music discovery queries | High | Added `/genres` hub + `/genres/jazz`, `/classical`, `/electronic`, `/news`, `/rock`, `/world-music` using real Radio-Browser tags | Done |
| Editorial Content | No guides/editorial architecture | Low topical authority & limited internal linking paths | Medium–High | Added `/guides` + 4 original, genuinely useful guides with internal links to Globe, Countries, and Genres | Done |
| `public/sitemap.xml` | Only 5 URLs (included private `/favorites` and `/history`) | Wasted crawl budget on user-local pages; omitted countries/genres/guides | Medium | Replaced with 22 real indexable URLs (core pages, 11 featured country slugs, 6 genre hubs, 4 guides); removed Favorites/History | Done |
| Footer & Issue Reporting | No site-wide footer or error report flow | Missing trust signals, founder attribution, and user feedback loop | Medium | Added `SiteFooter` with **Oussama Zribi** credit, LinkedIn/GitHub/Portfolio links, internal SEO links, and **Report Error / Signal Issue** modal wired to `POST /api/report` | Done |
| SPA Rendering (CSR) | Client-rendered Vite React SPA | Non-JS crawlers see empty `<div id="root">` until JS runs | High | Static `<head>` metadata works immediately; full SSR/prerendering for top landing pages remains a recommended next milestone (see Phase 3) | Partial |

---

## Phase 2 — Keyword-to-Page Mapping (Anti-Cannibalization)

| Cluster | Target Search Intent | Assigned Canonical URL | Primary H1 / Focus |
| :--- | :--- | :--- | :--- |
| **A — 3D Radio** | 3D radio, interactive 3D radio, radio globe, interactive radio map | `/explore` | Interactive 3D Radio Globe |
| **B — World Radio** | World radio, global radio, live international radio worldwide | `/` | WorldWave — 3D World Radio Globe & Live Stations |
| **C — Country Radio** | Radio stations by country (hub) | `/countries` | Countries by Continent |
| **C — Country Radio** | Radio stations in Tunisia / France / Germany / Japan / US / UK | `/countries/:slug` | Radio Stations in {Country} |
| **D — Music & Content** | Live jazz, classical, electronic, news, rock, world music radio | `/genres/:slug` | Live {Genre} Radio Stations Worldwide |
| **E — Editorial Authority** | How to listen to radio worldwide, how a 3D radio globe works, radio culture | `/guides/:slug` | Original guide article title |

*Search volume and keyword difficulty scores are intentionally omitted until verified with Google Search Console or Ahrefs/Semrush.*

---

## Phase 3 — Next Technical Milestones (Honest Scope)

- **Static Prerendering / SSR:** Because this repo runs Vite CSR on Netlify/Vercel, prerendering `/`, `/explore`, `/countries`, the 11 featured country pages, 6 genre hubs, and 4 guides at build time (e.g., via `vite-ssg` or Playwright prerender step) is the highest-impact remaining technical SEO upgrade.
- **Dynamic Server-Generated Country List Check:** Verify no empty country pages get submitted in `sitemap.xml` after each Radio-Browser update.
- **Real Core Web Vitals Measurement:** Run Lighthouse / PageSpeed Insights on `https://worldwavefm.netlify.app/` on both Mobile and Desktop to capture real LCP, INP, and CLS values (targets: LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1).
- **Persistent Report Storage:** `POST /api/report` currently stores up to 200 reports in process memory (and provides a direct GitHub Issue link fallback). Connect a database or webhook (e.g. Slack/Discord/Resend) when scaling production triage.

---

## Phase 9 — Google Search Console Setup Checklist *(Not Connected Yet)*

Google Search Console is **not** connected from this workspace. Complete these manual steps on your production domain:

1. Open [Google Search Console](https://search.google.com/search-console) → **Add Property** → select `https://worldwavefm.netlify.app/` (or your custom domain).
2. Verify ownership via **DNS TXT record** (best for custom domains) or **HTML meta tag** placed in `index.html`.
3. Submit sitemap: `https://worldwavefm.netlify.app/sitemap.xml`.
4. Use **URL Inspection** on `/`, `/explore`, `/countries/tunisia`, `/countries/france`, and `/genres/jazz` to confirm rendered HTML, canonicals, and zero `noindex` errors.
5. Track monthly: **Impressions**, **Clicks**, **CTR**, **Average Position**, **Indexed Pages**, and **Country-level landing page queries**.

---

## Phase 10 — Legitimate Launch & Digital PR Kit

### Product Hunt Tagline
> **WorldWave — Spin a 3D Earth to stream live radio from 200+ countries.**

### Hacker News (`Show HN`)
> **Title:** `Show HN: WorldWave – Live world radio on an interactive 3D Earth (React, Three.js, Capacitor)`
> **Body:** Built a lightweight global radio explorer that separates metadata discovery (5-layer caching + Radio-Browser mirror pool) from direct broadcaster audio streams, paired with a Three.js 3D Earth and D3 dotted globe. Includes HLS playback, Media Session lock-screen controls, and a Capacitor Android wrapper. Live demo: https://worldwavefm.netlify.app/ — Source: https://github.com/zroussama/Worldwave-

### LinkedIn Post Template
> Most online radio apps still feel like cluttered spreadsheets from 2010. So I built **WorldWave** — *One planet. Thousands of voices.*
>
> Spin a 3D Earth or dotted wireframe globe, click any country (from Tunisia to France to Japan), and stream real live radio in seconds.
>
> Tech stack: React 19, TypeScript, Three.js / R3F, D3.js, Express proxy, HLS.js, 5-layer caching & Capacitor 7 Android.
>
> Live demo: https://worldwavefm.netlify.app/
> GitHub: https://github.com/zroussama/Worldwave-
>
> Feedback & bug reports welcome (use the new Report Issue button in the footer)!

---

## 90-Day Organic Growth Plan

- **Days 1–15 (Technical Foundation):** Verify Search Console, submit `sitemap.xml`, run PageSpeed Insights on mobile, confirm zero crawl errors.
- **Days 16–30 (Search Architecture):** Add build-time prerendering for top country/genre pages, monitor indexing of `/countries/*` and `/genres/*`.
- **Days 31–60 (Content & Authority):** Publish Product Hunt / LinkedIn / GitHub launches, gather genuine community feedback via the Report button, share country pages in relevant communities (following rules).
- **Days 61–90 (Optimization):** Inspect Search Console queries with high impressions and low CTR, sharpen titles/descriptions, strengthen internal links to highest-converting countries and genres.
