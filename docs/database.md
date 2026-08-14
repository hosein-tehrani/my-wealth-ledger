# Database

SQLite via Prisma. `PRAGMA foreign_keys = ON` and WAL are set on connect.
All timestamps are stored in UTC; Jalali rendering is presentation only.

## Tables

`User`, `UserPreference`, `Session`, `LoginAttempt`, `AssetCatalog`, `PriceSnapshot`,
`PersonalBox`, `PersonalTransaction`, `AuditLog`, `Fund`, `FundMember`, `FundBox`,
`FundAllocation`, `FundTransaction`, `FundActivity`, `FundInvitation`.

## Key constraints

- `User.usernameNorm` / `emailNorm` / `phoneNorm` — unique normalized identifiers.
- `Session.tokenHash` — unique; stores a keyed hash, never the raw token.
- `PersonalBox(userId, assetCode)` — one box per asset per user.
- `FundBox(fundId, assetCode)` — one box per asset per fund.
- `FundAllocation(fundBoxId, userId)` — per-member share; the only fund balance.
- Indexes on `createdAt`, `userId`, `fundId`, and `assetCode` for bounded queries.

## Balances

`PersonalBox.totalOwned` and `allocated` are `Decimal`. They are mutated only by
`PersonalBoxRepository.applyDelta`, a single guarded `UPDATE` that refuses any write
where `totalOwned < 0`, `allocated < 0`, or `allocated > totalOwned`. `available` is
always derived, never stored.

## Applying migrations without the Prisma schema engine

`npm run dev` and `npm run build` first try `prisma migrate deploy`. On hosts
where Prisma's schema engine binary cannot start, they fall back to
`node prisma/apply-migrations.mjs`, which applies the same
`prisma/migrations/*/migration.sql` files with Node's built-in SQLite driver and
records them in `_prisma_migrations`. It is idempotent and safe to re-run.

If SQLite reports a startup error, delete stale `prisma/fundbox.db-wal` and
`prisma/fundbox.db-shm` files left behind by an interrupted process.
