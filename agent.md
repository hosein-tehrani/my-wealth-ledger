# IMPORTANT

**Read this file before modifying Fundbox.**

- Financial correctness has priority over UI convenience.
- Never bypass domain services.
- Never bypass database transactions.
- Never trust client-side financial calculations or permissions.

---

# Fundbox — agent guide

## Product philosophy

Fundbox is a **visual asset ledger** for one person and their shared funds. It records
_declared_ asset quantities and movements. It never touches real money, banks, brokers,
or payment gateways.

The single most important rule:

```
available = totalOwned - allocated
```

Investing into a fund **does not reduce ownership**. It moves quantity from
`AVAILABLE` to `INVESTED`. `totalOwned` is unchanged.

## Architecture

```
React UI (app/, components/)
   ↓  fetch /api/*  (lib/api-client.ts)
Route handlers (app/api/**)      ← orchestration only, no business logic
   ↓
Domain services (server/services) ← ALL business rules live here
   ↓
Repositories (server/repositories) ← the only place Prisma is called
   ↓
Prisma → SQLite
```

Price data enters through `server/providers/price-provider.ts` (interface).
`servix-price-provider.ts` is the only file that knows Servix exists.

## Folder structure

```
prisma/            schema.prisma, migrations, seed.ts
src/app/           routes: (auth), (dashboard), api
src/components/    ui primitives, assets, charts, navigation, profile, pwa
src/hooks/         client hooks
src/stores/        zustand VIEW state only
src/lib/           assets, quantity, formatting, api-client, utils
src/server/        config, errors, http, auth, db, providers, repositories, services, validation
tests/             domain tests (vitest)
docs/              architecture, database, business-rules, api, valuation, pwa
```

## Financial invariants (never violate)

1. **No overdraft.** A withdrawal or contribution may never exceed `available`.
   Enforced twice: in `TransactionService`, and by the guarded `UPDATE` in
   `PersonalBoxRepository.applyDelta` (`allocated <= totalOwned`, both `>= 0`).
2. **Fund share ownership.** A member may withdraw only their own `FundAllocation`.
3. **The owner has no financial privilege.** Owners manage funds; they never move
   another member's assets.
4. **Atomicity.** Every multi-step financial operation runs inside
   `transaction()` from `server/db/prisma.ts`. Partial transfers are impossible.
5. **Immutability.** `PersonalTransaction` / `FundTransaction` are append-only.
   Corrections are new transactions. There is deliberately no update/delete API.
6. **No floating point.** All quantities are `Decimal` (`lib/quantity.ts`).
   Precision: gold 4, FX 2, Rial/Toman 0. Truncate, never round up.

## Ownership & currency model

- Canonical Iranian currency is **RIAL**. Toman is display only (`1 Toman = 10 Rial`).
  There is never a separate Toman balance.
- A new user or new fund gets **exactly one** box: Toman. Nothing else is auto-created.
- Box `assetType`/`assetCode` are immutable after creation; only `name` and `color` change.
- A box is deletable only when `totalOwned = 0 AND allocated = 0`.
- Fund holdings live only in `FundAllocation` (fundBox + user). There is no
  anonymous fund-box balance.

## Price architecture

- Business code depends on `PriceProvider`, never on a concrete adapter.
- Flow: request → SQLite `PriceSnapshot` cache → if missing/stale → provider →
  validate → save snapshot → return.
- TTL comes from `PRICE_CACHE_TTL_SECONDS` via `server/config.ts`. One value, one place.
- `businessTime` (market time) is distinct from `fetchedAt` (our fetch time).
  Freshness is judged on `fetchedAt`; the user-facing age uses `businessTime`.
- Statuses: `FRESH | STALE | UNAVAILABLE`. Never fabricate a price. On failure,
  serve the last snapshot and mark it stale.
- Concurrent refreshes are de-duplicated per asset code inside `PriceService`.

## Security

- Argon2id password hashing. Plaintext is never stored, logged, or returned.
- Sessions: opaque random token in an **HttpOnly** cookie, 3-day lifetime.
  The database stores only a keyed hash. Never localStorage/sessionStorage.
- `SERVIX_API_KEY` is server-only. The browser talks only to Fundbox.
- Every mutation: `requireUser()` → Zod validation → service authorization.
- `middleware.ts` is UX routing only, **not** the security boundary.
- Roles are read from the database per request; client role claims are ignored.
- Login is rate-limited via `LoginAttempt`; disabled users cannot sign in.

## PWA & offline

Service worker: network-first navigations and API reads, cache-first hashed assets,
mutations never cached or queued. Offline disables every mutation control; cached
data is never authoritative.

## Forbidden shortcuts

- No Prisma calls from components or route handlers.
- No business logic in route handlers.
- No `number` arithmetic on quantities.
- No multi-step financial write outside `transaction()`.
- No provider-specific field names in domain models.
- No secrets in client bundles, logs, or API responses.
- No editing or deleting historical transactions.
- No seeding data from a page load or a request handler.

## Testing rules

`tests/` covers the invariants: the balance formula, precision/truncation,
Rial↔Toman conversion, cache TTL freshness, and provider-independent valuation
including the `UNAVAILABLE` path. Any change to a financial rule needs a test.

## Recent decisions (fund targets, contributions, history)

* Fund targets are optional and stored as `targetEnabled` + `targetAmount` +
  `targetAssetCode`. Progress is computed server-side through Rial and returned as
  `target` on `GET /api/funds/:id`; unavailable prices yield `null`, never `0`.
* `POST /api/funds/:id/contribute` accepts `assetCode` instead of `fundBoxId` and
  creates the missing fund box inside the same transaction.
* All money inputs use `formatNumericInput` / `cleanNumericValue`: grouped display,
  Persian digits accepted, clean decimal strings sent to the API.
* Client-side availability checks (available balance, own share, "all" button) are
  UX only — the services re-validate every invariant.
* The sole gold instrument is 18K gold per gram.
* Do not touch font wiring — typography is settled.
* Admin user creation/update is transactional. Never allow the final active
  administrator to be disabled or demoted; password resets and disabling revoke
  every active session for that account.
