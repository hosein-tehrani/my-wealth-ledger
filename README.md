# Fundbox

Personal asset and fund management PWA. Self-hostable: **Next.js + TypeScript +
Prisma + SQLite**. Records declared asset quantities and movements — no real money,
banks, brokers, or payment gateways.

> This app runs **locally / on your own server**. It is not executed by the Lovable
> preview runtime (which has no persistent filesystem for SQLite).

## Quick start

```bash
cd fundbox
cp .env.example .env          # set SESSION_SECRET and SERVIX_API_KEY
npm install
npm run setup                 # prisma migrate dev + seed (catalog + initial admin)
npm run dev                   # http://localhost:3000
```

First login uses `INITIAL_ADMIN_USERNAME` / `INITIAL_ADMIN_PASSWORD` from `.env`
(defaults `hossein` / `۱۲۳۴`). The account is flagged to change its password on
first login. The seed is idempotent: it never overwrites or duplicates users.

`npm run test` runs the domain tests. Run `npm run setup` first — the valuation
tests read through the price cache, which needs the database file to exist.

## Environment

| Variable                                            | Purpose                                                     |
| --------------------------------------------------- | ----------------------------------------------------------- |
| `DATABASE_URL`                                      | SQLite file, e.g. `file:./fundbox.db`                       |
| `SESSION_SECRET`                                    | keys the session-token hash (`openssl rand -hex 32`)        |
| `PRICE_PROVIDER`                                    | `servix` or `mock`                                          |
| `SERVIX_API_KEY`                                    | **server-only**; never exposed to the browser               |
| `SERVIX_BASE_URL`                                   | provider base URL                                           |
| `PRICE_CACHE_TTL_SECONDS`                           | cache lifetime (default 7200 = 2h) — single source of truth |
| `GOLD_18K_PROVIDER_CODE`                            | configurable provider symbol for 18K gold                   |
| `INITIAL_ADMIN_USERNAME` / `INITIAL_ADMIN_PASSWORD` | bootstrap admin                                             |

## What is implemented (phases 1–5)

- Design system, RTL Persian shell, light/dark themes, PWA manifest + service worker,
  install banner (Android prompt + iOS guide), offline indicator.
- Argon2id auth, HttpOnly 3-day sessions, login rate limiting, disabled-user block,
  idempotent admin bootstrap, profile/settings with password change.
- Personal boxes: Toman-only default, create/rename/recolor, deposit, withdraw with
  "همه", ordering, deletion rules, paginated financial + activity history.
- Pricing: `PriceProvider` abstraction, Servix adapter, SQLite snapshot cache with
  TTL, request de-duplication, `FRESH/STALE/UNAVAILABLE` handling.
- Dashboard: KPIs (total / available / invested), valuation currency selector,
  donut chart with Rial-based percentages, box cards, skeletons, empty states.

Funds, invitations, fund financial operations, and the admin console (phases 6–9)
have their complete schema, invariants, and repositories in place; their UI is the
next slice.

## Documentation

`agent.md` (read first), `design-system.md`, and `docs/` —
`architecture.md`, `database.md`, `business-rules.md`, `api.md`, `valuation.md`, `pwa.md`.

## Troubleshooting

* **`prisma migrate deploy` fails with "Schema engine error"** — the dev/build
  scripts automatically fall back to `node prisma/apply-migrations.mjs`, which
  applies the same migration SQL through Node's built-in SQLite driver. Delete
  leftover `prisma/fundbox.db-wal` / `prisma/fundbox.db-shm` files if the
  database file itself is missing.
