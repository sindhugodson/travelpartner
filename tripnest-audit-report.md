# TripNest Phase 0 — Project Audit

## Scope and evidence

This is a read-only audit. No application source, configuration, migration, or database record was changed. The only file created for this phase is this report.

Evidence is labeled as follows:

- **Runtime verified** — directly checked against a running local API or an external provider.
- **Test evidence** — results recorded in the existing [runtime-validation-report.md](runtime-validation-report.md); those suites were not rerun for this read-only phase.
- **Static finding** — derived from current source, configuration, or schema and not presented as a completed browser test.
- **Not verified** — requires an authorized browser account, provider credential, or additional runtime exercise.

## Executive summary

TripNest is a React 18/Vite JavaScript frontend and Java 21/Spring Boot 3.2.5 backend. The backend uses stateless JWT authentication, Spring Security, JPA/Hibernate, PostgreSQL, and additive Flyway migrations. OpenStreetMap/Nominatim provides place lookup, Leaflet renders maps, OSRM provides road routes, Open-Meteo provides weather, and Gemini provides AI responses. The frontend routes and API service modules largely align with the Spring controllers.

Core persistence has good existing test evidence: the prior validation report records 62 backend tests (including seven PostgreSQL integration tests), 29 frontend tests, and a successful production build. However, the current evidence does **not** establish complete end-to-end functionality: no authorized browser account was available, live Gemini was not called, and cross-device/restart verification remains outstanding.

Highest-priority findings:

1. **Destination discovery is limited to a ten-row catalogue.** The current catalogue has no Kerala entry. A live `GET /api/destinations/search?q=Kerala` returned zero results.
2. **The public shared-trip page does not load itinerary days.** It passes `tripId` to a timeline component that only accepts an `itineraries` array; it also requests a protected route endpoint as a public visitor.
3. **“Mark as Paid” is simulated only in browser memory.** It writes no settlement record and does not alter server-calculated balances.
4. **Weather failures can display fabricated values.** The widget substitutes fixed forecast data and can fall back to Hyderabad coordinates for an unrecognized destination.
5. **Trip deletion is unsafe for trips with dependent rows.** The service deletes only the trip row, while existing foreign keys for members, expenses, group messages, and documents do not cascade.
6. **AI-generated itinerary activities cannot appear as map stops or road routes.** The backend deliberately clears their coordinates, and the map requires coordinates to render them.

## Architecture and project inventory

### Backend

- Java 21, Spring Boot 3.2.5, Maven.
- Spring MVC REST controllers, service layer, Spring Data JPA repositories, Hibernate.
- PostgreSQL is the configured application database; Flyway migrations are enabled and `spring.jpa.hibernate.ddl-auto=validate`.
- JWT bearer authentication is stateless; passwords use BCrypt. User identity is taken from the authenticated principal for user-owned operations.
- Primary areas: authentication and password reset; users/profile/favorites; destination catalogue and recommendations; OpenStreetMap place search and saved places; AI guide, itineraries, and persisted conversations; trips, itineraries, activities, expenses, collaboration, documents, group chat, notifications, analytics, PDF export, and admin operations.
- Flyway schema history currently reaches V3. V1 creates core travel/user tables, V2 adds travel-guide metadata, and V3 adds PostgreSQL-backed AI conversations and messages. The H2 test migrations are kept separately under `src/test/resources/db/h2-migration`.

### Frontend

- React 18, JavaScript/JSX, Vite, React Router, Axios, Leaflet/React-Leaflet, and Chart.js.
- Vite proxies `/api` to `http://localhost:8080`.
- Routes include login, registration, forgot/reset password, dashboard, trips/list/new/detail/edit, destinations, AI guide, place explorer, saved places, analytics, profile, admin, and public shared trips.
- A persistent AI assistant and PWA install prompt are mounted at the application level.
- Authentication material is stored in browser `localStorage`; AI conversation history itself is fetched from the backend and is not intended to use local storage as its source of truth.

## Feature and workflow status

| Area | Status | Evidence and limits |
|---|---|---|
| Backend build, automated tests | **PASS (test evidence)** | Existing report records 62 tests, zero failures/errors/skips, and `BUILD SUCCESS`. Not rerun during this audit. |
| PostgreSQL persistence | **PASS (test evidence)** | Existing report records successful integration against `tripnest_db`, Flyway V3, and trip/saved-place/conversation persistence tests. Read-only checks were used; no data was reset. |
| Frontend tests/build | **PASS (test evidence)** | Existing report records 29 frontend tests and a successful Vite production build. Not rerun during this audit. |
| Login/logout and protected pages | **PARTIAL** | Public routes, unauthenticated redirects, and invalid-login behavior were covered in prior QA. Successful authenticated browser workflows were not verified because no authorized safe account was available. |
| Dashboard and My Trips | **PARTIAL** | APIs and components exist; trip CRUD/ownership have PostgreSQL test evidence. Authenticated browser interactions were not tested in this phase. |
| New/edit trip planning | **PARTIAL** | Form is connected to trip APIs and accepts free-text destinations; itinerary generation uses Gemini. Live itinerary generation and authenticated browser workflows were not verified. |
| Destination search | **FAIL for Kerala / PARTIAL generally** | The live destination search endpoint returned zero Kerala matches. The catalogue currently contains ten entries and is not a general geographic destination search. |
| Thangachimadam lookup | **PASS for OSM lookup; FAIL/PARTIAL in planner integration** | A prior live `/api/places/search` request returned two OSM results with coordinates. The recommendation planner filters the destination catalogue instead of resolving arbitrary destinations through OSM. |
| Distance filtering | **PARTIAL** | Haversine distance calculations exist in destination recommendations and place search. The AI Guide supplies a start location and max-distance option. Place Explorer itself sends only a text query and exposes no radius/center filter, so its result cards do not receive distance values. |
| Leaflet map | **PARTIAL** | Source uses real OpenStreetMap tiles, selected OSM place coordinates, itinerary activity coordinates, and OSRM route responses. Real browser tile loading, marker selection, zoom/drag, and authenticated route rendering were not verified. |
| AI chatbot and conversation persistence | **PASS for persistence tests; NOT TESTED live with Gemini** | PostgreSQL conversation tables, owner-scoped APIs, chronological messages, retry handling, and security tests are documented in the prior report. Gemini is unavailable in the recorded environment; live answer quality, latency, and provider limits were not tested. |
| AI-generated itinerary | **PARTIAL** | Backend validates returned JSON, activity count, types, and chronological times before persistence. Live Gemini generation was not tested; generated location coordinates and costs are intentionally discarded. |
| Saved Places | **PASS (test evidence) / PARTIAL UI** | Backend create/list/delete and ownership tests are recorded. No authorized browser session was available for end-to-end UI testing. |
| Expenses and split calculation | **PARTIAL** | Expense APIs and balance/suggested-settlement calculation exist. The “Mark as Paid” action is not persisted and is misleading. |
| Analytics | **PARTIAL** | Analytics are calculated from trips and expenses; no authenticated browser verification was performed. Empty category data is drawn as a one-unit placeholder slice, not real spending. |
| Collaboration, group chat, documents, notifications | **PARTIAL** | Controllers and service integrations exist. Their authenticated end-to-end flows and file-storage behavior were not exercised in this phase. |
| Password reset email | **NOT TESTED** | UI and backend integration exist, but SMTP configuration defaults to blank and successful delivery was not evidenced. |
| Responsive layouts | **NOT TESTED** | No visual browser/responsive viewport pass was performed. Static layout risks are listed below. |

## Findings

### P1 — Kerala and arbitrary regions are missing from destination discovery

**Evidence:** The live endpoint `GET /api/destinations/search?q=Kerala` returned an empty list. The current PostgreSQL destination catalogue has ten records; none are Kerala. [DataInitializer.java](tripnest/src/main/java/com/tripnest/DataInitializer.java) seeds ten sample catalogue entries only when the table is empty, and [DestinationService.java](tripnest/src/main/java/com/tripnest/service/DestinationService.java) searches destination name and country. [Destinations.jsx](tripnest-frontend/src/components/Destinations.jsx) uses these catalogue endpoints.

The AI Guide's “Leave blank to discover destinations” wording does not invoke a broad geographic provider: [DestinationRecommendationService.java](tripnest/src/main/java/com/tripnest/service/DestinationRecommendationService.java) filters rows from the same catalogue. Therefore Kerala cannot appear until the catalogue/data integration supports it.

**Thangachimadam distinction:** OSM place search did resolve Thangachimadam to two results with coordinates in an earlier live request. That proves the place lookup path works; it does not mean the Travel Guide recommendation catalogue or trip destination field geocodes it. [TripForm.jsx](tripnest-frontend/src/components/TripForm.jsx) accepts arbitrary text but its suggestions come from the limited catalogue.

### P1 — Public shared-trip itinerary is not rendered

[PublicTripView.jsx](tripnest-frontend/src/components/PublicTripView.jsx) renders `<TripTimeline tripId={trip.id} />`. [TripTimeline.jsx](tripnest-frontend/src/components/TripTimeline.jsx) accepts only `itineraries` (defaulting to an empty array) and performs no fetch, so a public shared trip always shows “No Itinerary Days Added Yet,” even if days exist.

The public share endpoint is permitted by [WebSecurityConfig.java](tripnest/src/main/java/com/tripnest/security/WebSecurityConfig.java), but the map also requests the authenticated `/api/trips/{id}/route` endpoint. An unauthenticated viewer therefore cannot receive road-route data and may see “Road routes are unavailable.” The share API currently returns trip summary information, not an itinerary payload.

### P1 — “Mark as Paid” does not settle a debt

[ExpenseSplits.jsx](tripnest-frontend/src/components/ExpenseSplits.jsx) waits 1.2 seconds, appends a local string, and shows it as a recent settlement. It does not call a backend endpoint. The current server-side balance is still computed from expense records, and there is no settlement persistence route in the frontend service/controller contract. The display disappears on reload and the suggested debt remains outstanding.

### P1 — Trip deletion can fail when related data exists

[TripService.java](tripnest/src/main/java/com/tripnest/service/TripService.java) deletes the trip row directly. [Trip.java](tripnest/src/main/java/com/tripnest/entity/Trip.java) cascades only its itinerary collection. V1 foreign keys for `trip_members`, `expenses`, `group_messages`, and `travel_documents` reference `trips` without `ON DELETE CASCADE` in [V1__initial_schema.sql](tripnest/src/main/resources/db/migration/V1__initial_schema.sql). A trip with those related rows is therefore expected to fail deletion with a PostgreSQL foreign-key violation. The existing recorded CRUD test is not evidence that deletion works with dependent data; that case was not run during this audit.

### P1 — Weather widget can present fabricated conditions as current weather

[WeatherWidget.jsx](tripnest-frontend/src/components/WeatherWidget.jsx) first calls Open-Meteo, but on a forecast error it substitutes fixed temperature, humidity, wind, and four-day forecast values. When geocoding does not identify a destination, its final fallback uses Hyderabad coordinates while retaining the requested destination label. This can make unsupported or failed weather look like a real destination forecast. By contrast, the AI Guide weather helper returns `null` on failure rather than inserting synthetic weather context.

### P2 — AI itinerary activities do not appear on the map or produce routes

[AiItineraryService.java](tripnest/src/main/java/com/tripnest/service/AiItineraryService.java) validates and persists generated activities but explicitly clears latitude, longitude, and costs. [TripMap.jsx](tripnest-frontend/src/components/TripMap.jsx) only renders activity markers and road routes from activities with valid coordinates. The UI accurately notes that coordinates must be added, but itinerary generation alone cannot populate a mapped route.

### P2 — Catalogue data is too sparse for several advertised filters and details

The seeded catalogue omits reliable destination image, cost, and typical-duration metadata. The recommendation service explicitly warns that budget filtering only excludes known over-budget destinations and that duration cannot be used to rank destinations when duration values are missing. Thus a user-provided budget is not a complete budget filter for unknown-cost rows, and cards may have no image.

### P2 — Place Explorer does not use distance filtering

The backend place search accepts optional coordinates and radius and computes distances, but [PlaceExplorer.jsx](tripnest-frontend/src/components/PlaceExplorer.jsx) calls `searchPlaces({ q })` only. It has no radius or center control; therefore the distance calculation is not applied in that page. The AI Guide's separate destination distance filter does geocode the starting location and compare real coordinates.

### P2 — AI conversation deletion exists in the API client but not in the chat UI

[aiGuide.service.js](tripnest-frontend/src/services/aiGuide.service.js) exposes `deleteConversation`, and the backend has an owner-scoped deletion endpoint, but [AiAssistant.jsx](tripnest-frontend/src/components/AiAssistant.jsx) has no delete action. Users can create, switch, and continue conversations but cannot remove one through the visible chatbot UI.

### P2 — JWT is stored in localStorage

[auth.service.js](tripnest-frontend/src/services/auth.service.js) stores the JWT-bearing auth response in `localStorage`. This is the current authentication design and is not a demonstrated exploit, but it increases token exposure if an XSS vulnerability is introduced. Backend authorization remains principal-based; this observation does not imply a cross-user conversation/data access issue.

### P3 — Some loading/error paths and narrow layouts need a browser pass

- `DocumentManager` and `TripMembers` have initial fetch paths that clear loading state in `finally` but do not consistently render a caught load error; network failures can leave a blank section or an unhandled rejection.
- `AnalyticsDashboard.jsx` uses a chart grid minimum width of 420px, and the shared-trip view uses a 400px minimum grid column. These may overflow on narrow phones. This is a static risk, not a verified visual failure.
- The analytics donut substitutes `[1]` when there are no expenses. The label says “No Expenses Recorded,” but its underlying numeric slice is a placeholder rather than a real amount.

## API and integration review

- Core frontend service calls for auth, trips, itineraries, activities, destinations, places, saved places, expenses, conversations, notifications, profile, and analytics have corresponding backend controllers in the inspected route map. No general missing-route pattern was found in the regular authenticated pages.
- Destination search is correctly connected but its data source is the small curated catalogue, explaining the Kerala result.
- Place search is connected to a live OSM/Nominatim backend; the frontend's query-only use omits optional distance inputs.
- Trip itinerary generation is connected to the existing Gemini backend and persists validated activities; it does not generate verified coordinates.
- Conversation APIs are connected to PostgreSQL; browser local storage is not the conversation-history source.
- Public shared-trip UI/API data shapes are incomplete for displaying the itinerary, as detailed above.
- The group expense settlement action has no persistence endpoint and is not an API integration.

## Configuration and database safety

- [application.properties](tripnest/src/main/resources/application.properties) defaults to PostgreSQL database `tripnest_db` on port `5433`; `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` override these values. The recorded PostgreSQL test run used process-scoped settings for the existing `tripnest_db` on port `5432`. Confirm the intended local port before launching without those overrides.
- Flyway is enabled, `baseline-on-migrate=false`, and Hibernate uses `ddl-auto=validate`. PostgreSQL remains the production database; H2 is test-scoped only.
- Gemini configuration is backend-side. `GEMINI_API_KEY` is not present in the recorded validation environment; the configured model default is `gemini-4-neon`. `AiGuideService` reports an unconfigured provider instead of returning a fabricated successful AI answer.
- SMTP settings are optional and blank by default.
- Database checks performed for this audit were read-only. No table was dropped, reset, or modified, and no credentials or API keys were read or printed.

## Test and runtime evidence

### Directly checked during this audit

- Local destination search for Kerala: **0 results**.
- Prior live OSM query for Thangachimadam: **2 results with real coordinates**.
- No authenticated UI action, map tile interaction, Gemini request, or responsive screenshot was performed in this phase.

### Previously recorded in `runtime-validation-report.md` (not rerun here)

- Maven clean test with PostgreSQL integration enabled: **62 tests; zero failures, errors, or skips; BUILD SUCCESS**.
- PostgreSQL persistence: connected to `tripnest_db`; Flyway V3; recorded integration tests cover trip CRUD/ownership, saved-place CRUD/ownership, and AI conversation persistence/security.
- Frontend tests: **29 passed**.
- Frontend production build: **passed**.
- Browser/API QA: public route rendering, protected redirects, invalid login, CORS through the Vite proxy, destination API search, and OSM place search were recorded.
- No safe authorized browser account was available. Successful authenticated workflows, live Gemini, cross-device chat, and application-process-restart persistence were explicitly **not tested**.

## Recommended implementation order

1. Fix shared-trip data loading and public-safe itinerary/route access; add a browser/API test for an actual shared trip with days.
2. Replace the simulated settlement button with a persisted settlement model/API, or clearly remove/disable the action until persistence is implemented.
3. Correct trip deletion lifecycle handling, preserving the existing records/migration policy and adding PostgreSQL coverage for trips with members, expenses, messages, and documents.
4. Replace synthetic weather fallback with an explicit unavailable state and ensure unknown destinations are not labeled with another city's coordinates.
5. Add and maintain destination catalogue coverage (including Kerala) or implement a real destination-discovery source; define how arbitrary place results integrate with trip/recommendation flows.
6. Decide how verified coordinates will be attached to generated itinerary activities so map markers and routes can be produced without inventing locations.
7. Add radius/center controls to Place Explorer if distance filtering is part of the promised UI; add conversation deletion to the chatbot UI if supported.
8. Run authorized authenticated browser workflows and a responsive pass; configure Gemini locally for live provider/error/quality checks without exposing the key.

## Overall status

**NEEDS SIGN-OFF.** Core automated tests and PostgreSQL persistence have strong recorded evidence, and several APIs are real integrations. The audit also found user-visible broken or misleading behavior in shared itineraries, settlements, weather fallback, destination coverage, and trip deletion with related records. Authenticated end-to-end behavior, live Gemini quality, and responsive browser behavior remain unverified. No source changes were made; implementation should begin only after approval of this Phase 0 report.
