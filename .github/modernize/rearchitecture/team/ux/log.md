## [t3] Specified additive Travel Guide interactions
- The current app already has a global AI Guide launcher, trip-detail tabs, destination catalog/favorites, Leaflet map, itinerary CRUD, and a separate trip group chat; new Guide UX should extend those entry points rather than replace them.
- Context safety needs a visible selected-trip control and visible context boundary on messages; do not quietly submit all trips or leave context changes implicit.
- Preserve existing saved activities until an explicit draft save/replacement choice; unknown place coordinates, prices, and provider states should remain visibly unknown/unavailable.
- No source changes or runtime tests were in UX scope; t1 acceptance scenarios and existing screen patterns were used as the design evidence.
- Learnings consumed: [pm/observable-data-fidelity]
