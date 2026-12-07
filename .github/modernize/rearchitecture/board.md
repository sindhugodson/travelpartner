## User Input

> Implement the user's full request in the workspace `C:\Users\sinth\Downloads\trip plan\TripNest-master` as an additive feature upgrade, not a framework migration or architectural replacement. User requirements: preserve React 18 JavaScript/JSX and existing Vite setup, Java 21/Spring Boot 3.2.5, PostgreSQL, Spring Data JPA/Hibernate, Flyway, Leaflet/React-Leaflet and current CSS/design; do not introduce TypeScript, MongoDB, another database, replacement frontend framework, hardcoded credentials, fake statistics/ratings/AI responses, or drop/erase existing data. Preserve existing authentication, UI, and working functionality. Do not connect to or query any hosted database, `login_system`, or MySQL. Do not run any Flyway migration against a live/local database; only add versioned migration files to source. Do not change unrelated frontend/UI.
>
> User asks staged implementation, with relevant frontend/backend tests after every stage: (1) audit project, (2) AI Travel Guide interface, (3) destination/place discovery, (4) real interactive map/routes, (5) AI itinerary generation and editing, (6) backend BigDecimal budget planner, (7) contextual AI chat, (8) integration/testing. They want authenticated, ownership-checked REST APIs; real OSM-compatible place/route data with configurable providers and policy-compliant request behavior; reliable cost data only, no fabricated estimates; save places/favourites; itinerary stops with real coordinates, duration, cost, order/day, edit/reorder, day regeneration without destroying other days; routes with distance/duration, map synchronization; clear no-AI-key messaging and no frontend API secrets; backend tests for important services/APIs. Final report should cover features, changed files, API and env requirements, test results, and remaining credentials/integrations.
>
> Direct audit already performed: root has no Git metadata. Backend source has 104 Java classes, only Flyway `V1__initial_schema.sql`, PostgreSQL datasource, Flyway enabled, Hibernate `ddl-auto=validate`; existing user/trip/itinerary/activity/expense entities and JWT ownership checks; `Activity` currently has no coordinates/duration/order; `Destination` has curated textual fields only; favorites currently cover destinations only; current budget API sums actual expenses only using BigDecimal. Existing `AiGuideService` calls a fixed Groq endpoint/model via server-side `GROQ_API_KEY`, returns 503 when key missing, and `/api/ai/guide` is authenticated by default; frontend `AiAssistant` sends client-provided context and fabricates a generic fallback when API fails. Existing `TripMap` is Leaflet/OSM but offsets fake activity coordinates around the city, with no route; existing destination screen lists/searches local DB and toggles destination favorites. Existing frontend routes include login/register/dashboard/profile/admin/trips/destinations/analytics. Packages already include React 18, Vite, Leaflet, React-Leaflet, Vitest. Baseline frontend tests: 2 files/2 tests passed. Baseline Maven tests: 22 run, 21 pass, 1 existing error because current environment Java 25/27 exceeds Byte Buddy 1.14.13 support (Java 22 ceiling); pom targets Java 21. Report this accurately and use Java 21 if installed, otherwise do not silently modify dependency versions to mask the baseline.
>
> Inspect all additional project-specific guidance and relevant source before editing. Search for endpoint contract scripts before backend implementation. Prefer an honestly working slice over mockups. Do not claim every requirement is complete unless implemented and tested. Keep migrations additive and backward-compatible. Run relevant tests after each named stage where feasible, and list blockers clearly. Implement now, not merely return a plan.

**Project started**: 2026-12-05T13:02:33Z

## Tasks

### Phase: Audit & Design 📌
- ✅ t1 [pm] Audit existing user-facing behaviors and define acceptance criteria (13:04:47Z→13:09:43Z, 4m 56s)
- ❌ t2 [architect] Audit architecture and define additive API contracts [findings: 5 HIGH] (13:04:57Z→13:09:11Z, 4m 14s)
- ✅ t2.1 [dba] Resolve high-severity additive data-model findings [deps: t2] (13:12:26Z→13:16:13Z, 3m 47s)
- ⏳ t2.2 [architect] Resolve high-severity architecture and API contract findings [deps: t2, t2.1]
- ✅ t3 [ux] Specify Travel Guide interactions using the existing design [deps: t1] (13:12:26Z→13:15:25Z, 2m 59s)
- ⏳ t4 [dba] Design additive persistence changes and safe Flyway strategy [deps: t2]
- ⏳ t5 [teamlead] Create staged implementation plan and test strategy [deps: t1, t2, t3, t4]

⏳ [Execute + Validate phases — pending deep planning completion]
