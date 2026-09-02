# Architecture

```
React UI  →  /api route handlers  →  services  →  repositories  →  Prisma  →  SQLite
```

- **Route handlers** (`src/app/api/**`): auth check, Zod parse, same-origin check,
  call one service, return `{ ok, data }`. No business logic.
- **Services** (`src/server/services`): all business rules. `AuthService`,
  `UserService`, `AssetBoxService`, `TransactionService`, `PriceService`,
  `ValuationService`, `PortfolioService`, `FundService`, and `FundLifecycleService`.
- **Repositories** (`src/server/repositories`): the only Prisma callers.
- **Providers** (`src/server/providers`): `PriceProvider` interface plus the Servix
  and mock adapters. Only adapters know provider specifics.
- **Errors**: services throw `AppError` with a Persian `userMessage`; `handle()` in
  `src/server/http.ts` maps it to a status code and hides internals.
- **Transactions**: `transaction()` in `src/server/db/prisma.ts` wraps every
  multi-step financial write.
