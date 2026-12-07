# Additive Travel Provider Contracts

For travel features added to an existing app, keep provider I/O behind backend interfaces and preserve existing resource APIs while defining provenance and ownership rules explicitly.

## What Happened
For TripNest task t2, inspection showed existing JWT-protected trip routes and a provider-backed AI endpoint, but no saved-place coordinates, activity coordinates/order/duration, route service, or explicit currency association. Current map markers are synthetic offsets. Public OSM-related services have usage constraints, and the app's old activity update payload would need a compatibility guard when new fields are added.

## Takeaway
- Use server-authorized trip/day identifiers and load persisted coordinates server-side for routes; do not trust browser-supplied owners or coordinates for saved stops.
- Separate provider references/provenance from app IDs; nullable cost means unknown, never zero or an AI estimate.
- Keep actual expenses and planned stop costs distinct until currency and double-count reconciliation are modeled.
- Preserve old full-update behavior for newly introduced optional properties, or provide a dedicated PATCH route.
- Make place/routing/tile providers replaceable, follow the selected provider's current terms, and surface provider outage rather than returning synthetic data.

## History
- 2026-12-05 (TripNest/t2): initial
