<div align="center">

<a href="https://worldwavefm.netlify.app" target="_blank" rel="noopener noreferrer">
  <img src="./docs/snapshots/worldwave-hero-og.jpg" alt="WorldWave — One planet. Thousands of voices." width="100%" />
</a>

# WORLD WAVE

### **Spin the planet. Tune into any city. Live in under a second.**

**One planet. Thousands of voices.** — A luxury, ad-free global radio streaming platform powered by an interactive **3D Earth**, **Dotted Wireframe Globe**, real-time **HLS audio**, **scalable multi-layer caching**, and a native **Capacitor Android app**.

<p align="center">
  <a href="https://worldwavefm.netlify.app">
    <img alt="Live Demo" src="https://img.shields.io/badge/LIVE_DEMO-worldwavefm.netlify.app-2563EB?style=for-the-badge&logo=netlify&logoColor=white" />
  </a>
  <a href="https://github.com/zroussama/Worldwave-">
    <img alt="GitHub Repo" src="https://img.shields.io/badge/SOURCE-GitHub-171B26?style=for-the-badge&logo=github&logoColor=white" />
  </a>
  <a href="./ANDROID_BUILD.md">
    <img alt="Android App" src="https://img.shields.io/badge/ANDROID-Capacitor_7-171B26?style=for-the-badge&logo=android&logoColor=3DDC84" />
  </a>
  <a href="https://ohzed.netlify.app">
    <img alt="Portfolio" src="https://img.shields.io/badge/AUTHOR-Oussama_Zribi-06B6D4?style=for-the-badge" />
  </a>
</p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-171B26?style=flat-square&logo=react&logoColor=61DAFB" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-7.x-171B26?style=flat-square&logo=typescript&logoColor=3178C6" />
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-WebGL-171B26?style=flat-square&logo=threedotjs&logoColor=white" />
  <img alt="D3.js" src="https://img.shields.io/badge/D3.js-Geo-171B26?style=flat-square&logo=d3dotjs&logoColor=F9A03C" />
  <img alt="Tailwind CSS v4" src="https://img.shields.io/badge/Tailwind-v4-171B26?style=flat-square&logo=tailwindcss&logoColor=06B6D4" />
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-Express-171B26?style=flat-square&logo=nodedotjs&logoColor=339933" />
  <img alt="SEO Ready" src="https://img.shields.io/badge/SEO-JSON--LD_%2B_Sitemap-10B981?style=flat-square" />
</p>

<p align="center">
  <a href="#-the-opportunity">Why WorldWave</a> •
  <a href="#-visual-showcase">Showcase</a> •
  <a href="#-features">Features</a> •
  <a href="#-scalable-system-design">System Design</a> •
  <a href="#-seo--organic-growth-strategy">SEO Strategy</a> •
  <a href="#-commercial-roadmap">Roadmap</a> •
  <a href="#-get-started">Get Started</a>
</p>

</div>

---

## Why WorldWave?

Most online radio apps haven't evolved in a decade: cluttered ad banners, broken stream links, and endless scrolling lists with zero sense of place.

**What if discovering live radio felt as effortless as spinning Google Earth — and as refined as Apple Music?**

**WorldWave** turns thousands of real broadcasts across 200+ countries into a single tactile, luxury white-glass experience:

- **Zero friction:** Open the app, click any country on the globe, hear a city live in seconds.
- **Built for daily retention:** Persistent bottom player, full-screen listening mode, always-visible volume slider, **Similar & Suggested** discovery drawer, Favorites, and History.
- **Built to scale economically:** Audio streams connect directly from broadcasters to listeners while our API layer sits behind a **5-layer caching pipeline** — serving huge traffic spikes without exploding infrastructure bills.
- **Web + Mobile from one codebase:** Runs live on the web and ships as a native **Capacitor 7 Android app** (`com.worldwave.radio`).

> **[Launch the Live Demo → https://worldwavefm.netlify.app](https://worldwavefm.netlify.app)**

---

## Visual Showcase

| Interactive 3D Earth & Country Directory | Full-Screen Player, Similar Panel & Android |
| :---: | :---: |
| <img src="./docs/snapshots/worldwave-explore-globe.jpg" alt="WorldWave 3D Earth Explorer showcase" width="100%" /> | <img src="./docs/snapshots/worldwave-player-android.jpg" alt="WorldWave Listening Player and Android companion showcase" width="100%" /> |
| *Floating white-glass globe explorer with country hover card, zoom-proportional pins, and rich station cards.* | *Animated live waveform, precision volume slider, Similar & Suggested stations drawer, and Android companion experience.* |

> *Curated visual showcase snapshots reflecting WorldWave's luxury white-glassmorphism design identity.*

---

## Features

Five cohesive experiences engineered around speed, clarity, and global discovery:

| Experience | What Users Get |
| :--- | :--- |
| **Discover** | Trending live broadcasts, instant debounced search, genre/tag & language filters, and quick country jump chips |
| **Explore** | Dual interactive **3D Earth (Three.js / R3F)** + **Dotted Wireframe Globe (D3 / TopoJSON)** with proportional zoom markers, pulse rings, country hover cards, and searchable station card grid |
| **Countries** | Complete international directory grouped by continent with crisp SVG flags and station counts |
| **Favorites** | Instant local library of saved stations with one-click live playback |
| **History** | Private listening log so users never lose a great discovery |

### Crafted Details That Convert Casual Visitors Into Daily Listeners

- **Persistent Player Across Routes** — Audio never drops when navigating between Discover, Explore, and Countries.
- **Always-Visible Volume Control** — Precision range slider with live blue fill on desktop/tablet + compact popover on phones.
- **Similar & Suggested Stations Drawer** — One-click genre + country matching keeps listening sessions alive longer.
- **Smart Artwork Fallback Engine** — Validates station logos with graceful white-glass SVG flag + wave artwork so the grid *never* looks broken.
- **Android Companion & Floating CTA** — Luxury white-glass download banner positioned safely above the player, strictly HTTPS-gated (never shows a fake download link).
- **Luxury White Glassmorphism** — Pure `#FFFFFF` canvas, `#E8EDF3` hairlines, diffused shadows, electric `#2563EB` accents, `Inter` typography, and `prefers-reduced-motion` support.

---

## Scalable System Design

WorldWave is architected specifically to **scale reads globally while keeping streaming bandwidth near zero on your own servers**.

### High-Level Production Architecture

```mermaid
flowchart LR
    subgraph Users["Global Listeners (Web · PWA · Android)"]
        Browser["React 19 SPA<br/>(Netlify / Vercel CDN)"]
        Android["Capacitor 7 Android App<br/>(com.worldwave.radio)"]
    end

    subgraph Edge["Edge Layer (CDN)"]
        CDN["Immutable Static Assets (1y)<br/>HTML / Sitemap SWR Headers"]
    end

    subgraph Core["Stateless API Tier (Horizontal Auto-Scale)"]
        API["Node.js + Express REST Proxy<br/>Zod Validation · Helmet · CORS"]
        Sess["Privacy Session Cache<br/>SHA-256(ephemeral salt + IP)"]
        Relay["SSRF-Hardened Stream Relay<br/>(Fallback for HTTP-only stations)"]
    end

    subgraph Upstream["External Broadcast Ecosystem"]
        RB["Radio-Browser Mirror Pool<br/>Dynamic Server Discovery"]
        Broadcasters["Independent Radio Servers<br/>MP3 · AAC · HLS (.m3u8)"]
    end

    Browser --> CDN
    Browser -->|Metadata & Search| API
    Android -->|HTTPS API| API
    API --> Sess
    API --> RB
    Browser -.->|Direct Audio Offload ~90%+| Broadcasters
    Android -.->|Direct Audio Offload| Broadcasters
    Browser -->|Mixed-Content Fallback| Relay --> Broadcasters
```

### Why This Architecture Scales Cleanly

1. **Decoupled Control Plane vs. Media Plane:**
   Station discovery (JSON metadata) is separated from audio delivery (long-lived audio streams). Over **90%+ of audio traffic streams directly from broadcasters to clients**, keeping server egress tiny even during viral spikes.
2. **Stateless, Horizontally Scalable API:**
   No heavy DB lock contention on read paths. Multiple API instances can run behind a load balancer or edge platform; Redis can drop in later for shared session state without touching frontend code.
3. **5-Layer Caching Pipeline:**
   Repeated country/genre/trending queries are absorbed before ever touching upstream mirrors.
4. **Mirror Pool Resilience:**
   Dynamic discovery via documented Radio-Browser DNS/API methods automatically routes around slow or offline directory nodes.
5. **Graceful Degradation:**
   Broken station icons fall back to branded glass cards; stalled mobile streams auto-reconnect with exponential backoff; HTTP-only streams fall back once to the SSRF-hardened HTTPS relay.

### 5-Layer Caching Pipeline

```mermaid
flowchart TD
    Req["Station / Country / Globe Request"] --> L1{"L1: In-Memory Map LRU<br/>(max 200 · ~0ms)"}
    L1 -->|Hit| Done["Instant UI Render"]
    L1 -->|Miss| L2{"L2: localStorage TTL<br/>(max 28 · 900KB guard)"}
    L2 -->|Hit| Warm["Hydrate L1 & Render"]
    L2 -->|Miss| L5["L3: In-Flight Request Dedupe<br/>(Coalesces parallel mounts)"]
    L5 --> Edge{"L4: CDN / HTTP Cache-Control<br/>public, stale-while-revalidate"}
    Edge -->|Hit| Done
    Edge -->|Miss| Srv["Express Proxy + Hashed-IP Session Cache<br/>(30m TTL · 500 bounded LRU)"]
    Srv --> RB["Radio-Browser Mirror Pool"]
    RB --> Fill["Warm L4 → L3 → L2 → L1"]
```

| Layer | Mechanism | TTL / Cap | Scalability Impact |
| :--- | :--- | :--- | :--- |
| **L1 Memory LRU** | JS `Map` | 200 entries · 3–30m | Zero-latency route switching & filter changes |
| **L2 Persistent Browser** | `localStorage` (`ww_cache_v1_*`) | 28 entries · 900KB cap | Instant hydration on return visits |
| **L3 Request Dedupe** | In-flight `Promise` map | Request lifetime | Eliminates thundering-herd duplicate calls |
| **L4 Edge / HTTP** | `vercel.json` / `netlify.toml` + Express | Assets `1y immutable` · API `60–180s SWR` | Sub-50ms edge hits & top Core Web Vitals |
| **L5 Session Cache** | Salted SHA-256 hashed IP | 500 entries · 30m TTL | Remembers recent countries/queries with zero raw IP storage |

### Cross-Platform Delivery (Web + Native Android)

```mermaid
flowchart LR
    Code["Single React + TS Codebase"] --> Build["vite build → dist/"]
    Build --> Web["Netlify / Vercel Production<br/>(Live: worldwavefm.netlify.app)"]
    Build --> Cap["npx cap sync android<br/>Capacitor 7 · com.worldwave.radio"]
    Cap --> Native["Native Polish<br/>White Status Bar · Splash · Adaptive Icon · Back Button"]
    Native --> Release["Android Studio / Gradle<br/>Debug APK · Signed Release APK · Play Store AAB"]
    Release --> HTTPS["HTTPS APK Hosting<br/>Set VITE_ANDROID_APK_URL"]
    HTTPS -.-> Banner["Website White-Glass CTA<br/>Activates Live Download Button"]
```

---

## SEO & Organic Growth Strategy

WorldWave is engineered to capture high-intent global search traffic (*"live online radio"*, *"3D world radio map"*, *"radio stations in France / Tunisia / Japan"*) and turn social shares into organic installs.

```mermaid
flowchart LR
    Search["Google / Bing Crawlers<br/>robots.txt + sitemap.xml"] --> Meta["Technical SEO Foundation<br/>JSON-LD · Canonicals · Fast CWV"]
    Social["X · Discord · Slack · LinkedIn<br/>OpenGraph + Twitter Large Card"] --> Land["WorldWave Landing &<br/>Country Pages (/countries/:code)"]
    Meta --> Land
    Land --> Play["Instant Live Play<br/>(High Dwell Time + Return Visits)"]
    Play --> Retain["Favorites · History ·<br/>Similar Drawer · Android CTA"]
```

### What Is Already Live in This Repo

| Pillar | Implementation | Growth Impact |
| :--- | :--- | :--- |
| **Rich Search Snippets** | Schema.org **JSON-LD** `@graph` (`WebApplication` + `WebSite` `SearchAction`) in `index.html` | Eligible for app rich results & sitelinks search box |
| **Dynamic Route Metadata** | `src/hooks/useDocumentSeo.ts` updates `<title>`, description, `og:url`, and `<link rel="canonical">` on every route | Eliminates duplicate-title penalties across SPA routes |
| **Social Share Conversion** | Custom `public/worldwave-og.jpg` hero banner (`summary_large_image` + OpenGraph tags) | High-CTR branded previews on X, Slack, Discord, WhatsApp & LinkedIn |
| **Crawlability** | `public/robots.txt` (allows pages, blocks `/api/`) + `public/sitemap.xml` | Fast discovery of Discover, Explore, Countries, Favorites, and History |
| **Core Web Vitals Speed** | `1y immutable` static asset headers in both `vercel.json` and `netlify.toml` + Vite bundling | Stronger mobile LCP/INP ranking signals |
| **Dual-Host Ready** | Pre-configured `netlify.toml` (live on `worldwavefm.netlify.app`) **and** `vercel.json` | Zero lock-in; instant custom-domain migration |

### High-ROI Next SEO Levers (Growth Playbook)

1. **Programmatic Country & Genre Pages:** Pre-render / SSR top 100+ country routes (`/countries/fr`, `/countries/tn`, `/countries/jp`, `/countries/us`) and genre hubs (`/genres/jazz`, `/genres/lo-fi`) to capture thousands of long-tail searches.
2. **Submit Sitemap & Verify Search Console:** Register `https://worldwavefm.netlify.app/sitemap.xml` (or your custom domain) in Google Search Console & Bing Webmaster Tools.
3. **Structured Radio Station Schema:** Add `RadioStation` / `BroadcastService` JSON-LD on individual country/station detail pages.
4. **Backlink & Directory Launch:** Ship to Product Hunt, AlternativeTo, Hacker News (Show HN), and indie radio communities using the branded OG preview card.

---

## Security & Reliability

- **SSRF-Hardened Stream Relay:** Server-side proxy validates target protocols and rejects private/internal network targets before relaying HTTP-only radio streams.
- **Privacy-First Connection Caching:** Session cache hashes client IPs with an ephemeral per-process SHA-256 salt — **raw IP addresses are never stored, logged, or exposed**.
- **Strict Input Validation & Headers:** Zod v4 schema validation on API endpoints, Helmet security headers, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, and `Permissions-Policy`.
- **Android Audio Resilience:** Media Session API for lock-screen/notification/Bluetooth controls plus automatic reconnect with exponential backoff on Wi-Fi ↔ 4G/5G handoffs.
- **Honest Release Distribution:** The Android download CTA stays safely gated until a real HTTPS signed APK is configured via `VITE_ANDROID_APK_URL`.

---

## Design System Tokens

| Token | Value | Usage |
| :--- | :--- | :--- |
| Canvas | `#FFFFFF` | Pure white luxury primary background |
| Pearl Surface | `#F8FAFC` | Inputs, secondary grouped panels, volume track pill |
| Hairline Border | `#E8EDF3` | Subtle translucent glass borders |
| Primary Ink | `#171B26` | Headings, station names, high-contrast labels |
| Muted Ink | `#8490A0` | Metadata, locations, secondary captions |
| Electric Blue | `#2563EB` | Primary CTAs, active play controls, volume fill, globe pins |
| Cyan / Violet | `#06B6D4` / `#7C3AED` | Subtle live waveform & ambient full-screen halo |

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router 7, Lucide Icons |
| **3D & Geospatial** | Three.js, React Three Fiber, Drei, D3.js, TopoJSON, World Atlas, Flag Icons |
| **Audio & Streaming** | HTML5 Audio, HLS.js, Media Session API, Express Relay Fallback |
| **Backend** | Node.js 20+, Express, TypeScript, Zod v4, Helmet, CORS |
| **Mobile** | Capacitor 7 (`@capacitor/android`, `status-bar`, `splash-screen`, `app`) |
| **Hosting & SEO** | Netlify (`netlify.toml`), Vercel (`vercel.json`), JSON-LD, OpenGraph, XML Sitemap |
| **Directory Data** | [Radio-Browser API](https://docs.radio-browser.info/) (community-maintained global directory) |

---

## Commercial Roadmap

- [x] Luxury white-glassmorphism design system, custom logo & favicon
- [x] React 19 + TypeScript + Vite full-stack foundation
- [x] Radio-Browser API discovery, proxy, validation & multi-layer caching
- [x] Dual interactive globes (**3D Earth** + **Dotted Wireframe Globe**) with zoom-proportional pins
- [x] Persistent audio player, full-screen mode, volume slider & Similar stations drawer
- [x] Favorites, listening history & privacy-safe hashed-IP session cache
- [x] Capacitor 7 Android Studio project, adaptive icon, splash screen & signing template
- [x] Technical SEO foundation (JSON-LD, dynamic canonicals, OG card, `robots.txt`, `sitemap.xml`)
- [ ] Programmatic SSR/SSG country & genre landing pages for organic search scale
- [ ] Cloud account sync (favorites & listening history across web and Android)
- [ ] Google Play Store release (AAB) + Android Auto / CarPlay roadmap
- [ ] Optional monetization: **WorldWave Pro** (cloud sync, lossless stream alerts, custom themes) & broadcaster sponsorships
- [ ] Automated end-to-end & API contract test suite

---

## Get Started

### Prerequisites

- **Node.js 20+** (22 LTS recommended)
- **npm** & **Git**
- *(Optional for Android APK/AAB builds)* JDK 17+ & Android Studio

### Quick Install & Run

```bash
# Clone the repository
git clone https://github.com/zroussama/Worldwave-.git
cd Worldwave-

# Install dependencies
npm install

# Run full-stack dev server (Express API + Vite on port 3000)
npm run dev

# Type-check & production build
npm run lint
npm run build
```

### Android Build Commands

```bash
# Build web bundle and sync into Capacitor Android project
npm run cap:sync

# Open the native Android Studio project
npm run android:open
```

See **[`ANDROID_BUILD.md`](./ANDROID_BUILD.md)** for full instructions on generating Debug APKs, Signed Release APKs, Google Play AAB bundles, and activating the live HTTPS download CTA.

### Environment Variables

Copy `.env.example` to `.env` (never commit real secrets):

| Variable | Purpose |
| :--- | :--- |
| `PORT` | Express server port (default `3000`) |
| `VITE_SITE_URL` | Canonical production URL for SEO tags (e.g. `https://worldwavefm.netlify.app`) |
| `VITE_API_BASE_URL` | Full HTTPS URL to your `/api` backend (required for Android or split deploys) |
| `VITE_ANDROID_APK_URL` | Verified HTTPS URL to signed release APK (activates live download button) |
| `VITE_ANDROID_APK_VERSION` | Displayed APK version string (default `1.0.0`) |
| `VITE_ANDROID_APK_SHA256` | Optional SHA-256 verification checksum displayed in modal |

### One-Click Deployment Notes

- **Netlify (Live):** Pre-configured via [`netlify.toml`](./netlify.toml) with SPA fallback, immutable asset caching, and security headers.
- **Vercel:** Pre-configured via [`vercel.json`](./vercel.json) with clean URLs, SPA rewrites, immutable CDN caching, and security headers.
- After connecting a custom domain, set `VITE_SITE_URL`, update the base URL in `public/robots.txt` and `public/sitemap.xml`, and submit the sitemap in Google Search Console.

---

## Data Source Attribution

WorldWave uses the community-maintained **[Radio-Browser](https://www.radio-browser.info/)** directory for station metadata and streaming endpoints:

- Documentation: [docs.radio-browser.info](https://docs.radio-browser.info/)
- Source repository: [github.com/segler-alex/RadioBrowser](https://github.com/segler-alex/RadioBrowser)

*Note: Station discovery and audio streaming are separate systems. Audio is delivered directly by independent broadcasters worldwide.*

---

## About the Developer

**Oussama Zribi**
*Software Engineer · Full-Stack Development · Software Architecture*

I design and engineer software products that combine scalable system architecture, clean interfaces, and real-world utility. **WorldWave** demonstrates end-to-end execution across 3D WebGL visualization, real-time audio streaming, multi-layer caching, technical SEO, and cross-platform mobile delivery.

- 🌐 **Live Demo:** [worldwavefm.netlify.app](https://worldwavefm.netlify.app)
- 💼 **Portfolio:** [ohzed.netlify.app](https://ohzed.netlify.app)
- 🐙 **GitHub:** [github.com/zroussama](https://github.com/zroussama)
- 🔗 **LinkedIn:** [linkedin.com/in/zroussama](https://linkedin.com/in/zroussama)

---

<div align="center">

### Ready to explore the planet by sound?

<p align="center">
  <a href="https://worldwavefm.netlify.app">
    <img alt="Open WorldWave Live" src="https://img.shields.io/badge/▶_OPEN_WORLDWAVE_LIVE-2563EB?style=for-the-badge" />
  </a>
  <a href="https://github.com/zroussama/Worldwave-">
    <img alt="Star on GitHub" src="https://img.shields.io/badge/⭐_STAR_ON_GITHUB-171B26?style=for-the-badge" />
  </a>
</p>

**WORLD WAVE** — *One planet. Thousands of voices.*

*If you find this project inspiring, give it a ⭐ on GitHub or share it with a fellow music explorer.*

</div>
