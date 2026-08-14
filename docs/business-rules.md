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

## Funds

Roles are `OWNER` and `MEMBER`. Contributions are same-asset only. Missing fund
boxes are created automatically using the member's personal box color. Leaving,
removal, ownership transfer, and destruction all return every member share to
personal boxes first, inside one transaction, and preserve financial history.
Closed funds are permanently read-only.

## Fund targets

A target is optional. When set it stores `targetAmount` plus `targetAssetCode`
(Toman, 18K gold per gram, or a supported currency). Progress is computed by
valuing every fund box in Rial and converting the sum into the target unit, so a
mixed-asset fund still shows one comparable percentage. A missing price makes
progress unavailable rather than wrong.

## Contribution guardrails

The UI validates before submitting: amount greater than zero, not more than the
personal box's `available` for contributions, not more than the member's own
share for withdrawals, plus an "all" shortcut that fills that exact limit. When a
personal box has no available balance the sheet explains it instead of offering a
disabled form. The backend re-validates everything and stays the source of truth.

## Assets

Only 18K gold (per gram) is tracked; 24K gold was removed from the catalog and
from every selector. One box per asset unit per user: the "add box" sheet only
offers assets the user does not already own a box for.
