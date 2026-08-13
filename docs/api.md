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

Fund and admin endpoints (`/api/funds/*`, `/api/invitations/*`, `/api/admin/*`)
follow the same envelope and arrive with phases 6–9.
