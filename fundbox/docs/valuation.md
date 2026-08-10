# Valuation

## Conversion path

```
Asset A → Rial → Asset B
```

RIAL is the canonical valuation unit and is never quoted (price = 1).
`ValuationService` returns `{ convertedValue, sourcePriceTimestamp, valuationStatus }`
and is completely provider-independent.

## Price flow

```
browser → Fundbox backend → SQLite PriceSnapshot cache
                                ├── fresh   → return cached
                                └── stale   → PriceProvider → validate → save → return
```

Freshness uses `fetchedAt` against `PRICE_CACHE_TTL_SECONDS` (default 7200).
Concurrent refreshes for the same asset share one in-flight promise.

`businessTime` is the provider's market timestamp and drives the user-facing age
message; `fetchedAt` is our fetch time and drives cache expiry. They are never
conflated.

## Statuses

- `FRESH` — cached inside the TTL, or just refreshed.
- `STALE` — provider failed, last known snapshot shown with a visible warning.
- `UNAVAILABLE` — no snapshot exists; value reported as unavailable, never invented.

## Percentages

Portfolio percentages are computed from Rial values:
`assetValueRial / totalPortfolioValueRial`. The selected display currency changes
the displayed totals only, never the chart shape.
