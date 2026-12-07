# Currency and Legacy Planning Data

Preserve unknown currency, location, and sequence values on old travel records instead of inferring them during additive schema upgrades.

## What Happened
For TripNest task t2.1, the existing trip, expense, and activity amounts are decimal values, but currency, activity coordinates, duration, and day-local order are not stored. The old activity schema therefore cannot support reliable route or mixed-currency budget aggregation without explicit new metadata. Existing costs cannot safely be retroactively labeled with a source or currency.

## Takeaway
- Add new coordinates, order, duration, currency, and provenance as nullable for legacy data; use checks that accept the legacy-null state.
- Keep actual expense totals separate from planned activity costs until a reliable reconciliation key exists.
- Require new priced records to carry explicit ISO currency and source; never default missing cost to zero or infer currency from locale/destination.
- For reorderable day-local position, consider a deferred unique constraint on `(itinerary_id, position)` so atomic permutations don't collide midway.

## History
- 2026-12-05 (TripNest/t2.1): initial
