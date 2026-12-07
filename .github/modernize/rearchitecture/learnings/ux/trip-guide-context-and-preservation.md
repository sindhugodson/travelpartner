# Trip Guide Context and Preservation

Keep the Travel Guide additive to existing TripNest trip tabs and make trip context and unsaved drafts explicit to users.

## What Happened

For TripNest t3, the existing app already had a global AI Guide launcher, a trip detail tab bar, destination favorites, a separate group chat launcher, and manual itinerary CRUD. A new standalone navigation path would duplicate current entry points and make trip context less obvious. This task specifies a trip-scoped Guide tab/workspace while retaining the floating assistant and existing screens.

## Takeaway

When extending a trip planner, keep global chat as an optional entry point, identify the active trip before sending context-sensitive prompts, visibly mark context changes, and preview generated itinerary content before saving. Require explicit confirmation for replacing only the selected day; never silently alter other days.

## History
- 2026-12-05 (TripNest/t3): initial
