# API

All responses: `{ ok: true, data }` or `{ ok: false, error: { code, message } }`.
`message` is Persian and safe to display. Mutations require an authenticated session
cookie and pass a same-origin check.

## Auth

```
POST   /api/auth/login          { identifier, password }
POST   /api/auth/logout
GET    /api/auth/me
```

## Personal assets

```
GET    /api/assets/catalog
GET    /api/assets/boxes
POST   /api/assets/boxes                  { assetCode, name, color }
PATCH  /api/assets/boxes/:id              { name?, color? }
DELETE /api/assets/boxes/:id
POST   /api/assets/boxes/:id/deposit      { amount, note? }
POST   /api/assets/boxes/:id/withdraw     { amount, note? }
POST   /api/assets/boxes/reorder          { orderedIds }
GET    /api/assets/history?page&pageSize&assetCode&type&from&to
GET    /api/assets/activities?page
```

## Dashboard & prices

```
GET    /api/dashboard?currency=IRR|USD|EUR|GOLD_18K|...
GET    /api/prices?codes=USD,EUR
GET    /api/prices/:assetCode
```

## Profile

```
GET    /api/profile
PATCH  /api/profile
POST   /api/profile/password    { currentPassword, newPassword }
```

Amounts are decimal strings in the asset's own unit. Toman input is converted to
Rial client-side before submission; the server always stores Rial.

## Funds

```
GET    /api/funds
POST   /api/funds                        { name, description?, color, targetAmount?, targetAssetCode? }
GET    /api/funds/:id
POST   /api/funds/:id/boxes              { assetCode, name?, color? }
POST   /api/funds/:id/members            { identifier }
POST   /api/funds/:id/contribute         { fundBoxId? | assetCode, amount }
POST   /api/funds/:id/withdraw           { fundBoxId, amount }
GET    /api/funds/:id/completion-preview
POST   /api/funds/:id/complete           { note?, boxes: [{ fundBoxId, consumed, distribution, shares? }] }
POST   /api/funds/:id/cancel             { note? }
```

Notes:

* `targetAmount` is optional; sending an empty string creates a fund with no
  target. `targetAssetCode` defaults to `IRR` when a target amount is present.
* `GET /api/funds/:id` returns `target: { targetAmount, targetAssetCode,
  currentValue, percent, unavailable } | null`. Every fund box total is
  converted to Rial and then to the target unit. If a price is unavailable,
  `currentValue`/`percent` are `null` — never a fake `0`.
* `contribute` accepts either an existing `fundBoxId` or an `assetCode`. With an
  `assetCode` the fund box is created inside the same transaction, so members can
  contribute an asset the fund does not track yet.
* Amounts may arrive with thousand separators or Persian digits; they are
  normalized server-side before validation.

## Admin user management

All routes below require an active database-backed `ADMIN` session.

```
GET    /api/admin/users?q=term
POST   /api/admin/users                  { username, password, firstName?, lastName?, email?, phone?, role, mustChangePassword }
PATCH  /api/admin/users/:id              { username?, firstName?, lastName?, email?, phone?, role?, status?, password? }
GET    /api/admin/users/:id/assets?currency=IRR|USD|EUR|GOLD_18K
```

Creating a user, creating their default Toman Box, and recording the admin
activity are atomic. Disabling an account or resetting its password revokes all
active sessions in the same transaction. The final active administrator cannot
be disabled or demoted.

Invitation endpoints are reserved for a later feature phase.
