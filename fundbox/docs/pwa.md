# PWA

## Pieces

- `public/manifest.webmanifest` — standalone, RTL, `fa-IR`, 192/512 icons.
- `public/sw.js` — network-first navigations and API reads, cache-first hashed
  assets, `/offline` fallback. Mutations are never cached or queued.
- `src/components/pwa/service-worker-registrar.tsx` — registers only in production,
  never inside an iframe, and unregisters when disabled or `?sw=off`.
- `src/components/pwa/install-banner.tsx` — real `beforeinstallprompt` on Android
  and Chrome; a manual Share → Add to Home Screen guide on iOS Safari. Hidden when
  already running standalone.
- `src/components/pwa/offline-banner.tsx` — persistent, `aria-live` offline notice.

## Offline policy

Allowed offline: app shell, last dashboard read, last known prices, cached read-only
fund data — each shown with its own timestamp.

Blocked offline: deposits, withdrawals, contributions, fund withdrawals, fund
creation, invitations and responses, profile edits, password changes. Every mutation
control is disabled with an explanation. Cached data is never authoritative.

## Dismissal

"دیگر نشان نده" writes `pwa-install-dismissed=true` to `localStorage`. That is a UI
preference. Authentication never uses `localStorage` or `sessionStorage`.
