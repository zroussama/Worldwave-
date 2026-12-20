# WorldWave Backend API Reference

Express + TypeScript REST API (`server.ts` + `server/routes/api.ts`) powering both the **WorldWave Web App** and the **Capacitor Android App** (`com.worldwave.radio`).

- **Base URL (local):** `http://localhost:3000/api`
- **Production:** Deploy `server.ts` (`npm start`) on any Node.js host (Render, Fly.io, Railway, Cloud Run) and set `VITE_API_BASE_URL="https://your-api-host/api"` in your Netlify/Vercel and Capacitor Android builds.

---

## Core & App Management Endpoints

| Method | Endpoint | Purpose | Cache Header |
| :--- | :--- | :--- | :--- |
| `GET` | `/api` | Self-documenting API index & endpoint catalog | `public, max-age=300` |
| `GET` | `/api/health` | Health check, Radio-Browser mirror count, cache & session stats | none |
| `GET` | `/api/meta` | Public platform stats (country count, uptime, Android APK status) | `public, max-age=300, swr=600` |
| `GET` | `/api/app/version` | Android app version & HTTPS APK release check (auto-activates web download CTA) | `public, max-age=120, swr=300` |
| `GET` | `/api/session/cache` | Retrieve privacy-safe hashed-IP recent countries & queries | `private, max-age=60` |
| `POST` | `/api/session/cache` | Record `{ lastCountryCode?, recentQuery? }` (Zod-validated) | none |

### `GET /api/app/version` Example Response

```json
{
  "platform": "android",
  "appName": "WorldWave",
  "packageId": "com.worldwave.radio",
  "versionName": "1.0.0",
  "versionCode": 1,
  "minAndroidVersion": "Android 8.0+",
  "apkReady": false,
  "apkDownloadUrl": null,
  "apkSha256": null,
  "updatedAt": "2026-12-20T06:24:00.000Z"
}
```

Set `ANDROID_APK_URL="https://..."` (plus optional `ANDROID_APK_VERSION`, `ANDROID_APK_VERSION_CODE`, `ANDROID_APK_SHA256`) on the backend server to activate `apkReady: true` dynamically without rebuilding the frontend.

---

## Radio Directory & Streaming Endpoints

| Method | Endpoint | Query / Body | Cache Header |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/countries` | — | `public, max-age=300, swr=600` |
| `GET` | `/api/languages` | `?limit=80` (1–200) | `public, max-age=300, swr=600` |
| `GET` | `/api/tags` | `?limit=60` (1–150) | `public, max-age=300, swr=600` |
| `GET` | `/api/stations/trending` | `?limit=24` (1–60) | `public, max-age=120, swr=300` |
| `GET` | `/api/stations/geo` | `?limit=3500` (100–6000) | `public, max-age=180, swr=600` |
| `GET` | `/api/stations/search` | `?name=&country=&countrycode=&language=&tag=&order=&reverse=&offset=&limit=&hidebroken=&has_geo_info=` | `public, max-age=60, swr=180` |
| `GET` | `/api/stations/:uuid` | UUID path param | none |
| `POST` | `/api/stations/:uuid/click` | UUID path param (click analytics forwarded to Radio-Browser) | none |
| `GET` | `/api/stream/proxy` | `?url=http://...` (SSRF-hardened relay for HTTP-only streams) | streamed |

---

## Issue Reporting Endpoints

| Method | Endpoint | Payload / Response |
| :--- | :--- | :--- |
| `POST` | `/api/report` | `{ category: 'stream'\|'station_info'\|'bug'\|'suggestion', message, pagePath?, stationName?, stationUuid? }` → `201 { ok, reportId, createdAt }` |
| `GET` | `/api/reports/summary` | Anonymous aggregate counts by category (`total`, `maxRetained`, `byCategory`, `latestAt`) — zero PII or raw IPs |

---

## Security & Privacy Highlights

- **Input validation:** Every query parameter and JSON body is validated with **Zod v4**.
- **Privacy-safe sessions:** Client IPs are hashed with an ephemeral per-process SHA-256 salt — raw IP addresses are never stored, logged, or returned.
- **SSRF protection:** `/api/stream/proxy` rejects private/internal hosts and non-HTTP(S) schemes before relaying audio.
- **Hardened HTTP:** Uses `helmet` headers and explicit CORS methods (`GET`, `POST`, `OPTIONS`).
