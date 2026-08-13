# Business rules

## Core formula

```
available = totalOwned - allocated
```

Investing moves quantity from AVAILABLE to INVESTED. `totalOwned` never changes.

```
before: total 20g, allocated 0g, available 20g
invest 7g
after:  total 20g, allocated 7g, available 13g
```

## Invariants

1. No overdraft — withdrawals and contributions are capped at `available`.
2. Fund members withdraw only their own `FundAllocation`.
3. The fund owner has management power, never financial power over others.
4. Every multi-step financial operation is one atomic database transaction.
5. Financial history is immutable; corrections are new transactions.
6. Quantities are Decimal. Precision: gold 4, FX 2, Rial/Toman 0. Truncate down.

## Boxes

- New user / new fund: exactly one box, Toman. Nothing else is auto-created.
- `assetType` and `assetCode` are immutable; `name` and `color` are editable.
- Deletable only when `totalOwned = 0 AND allocated = 0`.
- Toman keeps sort position 0; other boxes are reorderable.

## Currency

Canonical unit is RIAL. `1 Toman = 10 Rial`. The profile denomination controls
display and input only; the dashboard valuation selector is a separate viewing
preference and changes no stored quantity.

## Funds (rules ready, UI next)

Roles are `OWNER` and `MEMBER`. Contributions are same-asset only. Missing fund
boxes are created automatically using the member's personal box color. Leaving,
removal, ownership transfer, and destruction all return every member share to
personal boxes first, inside one transaction, and preserve financial history.
Closed funds are permanently read-only.
