# TripNest Website QA Report

**Date:** 2026-12-07  
**Overall status:** **BLOCKED — full-stack functional QA could not proceed safely**

## Executive summary

- Discovered **20 route patterns**, **18 routes that render page content**, and **17 distinct page components**. The two remaining patterns (`/` and `*`) redirect to `/login`.
- Exercised all 20 route patterns. The four public form screens and the public shared-trip screen were opened; all 13 protected route patterns redirected unauthenticated visitors to `/login`.
- **Pages fully passed: 0; failed: 0; blocked/incomplete: 17.** Public-page client-side checks passed in part, but no page's full user workflow could be verified without a backend.
- The frontend test suite passed: **27 test files, 74 tests**. The production frontend build completed successfully.
- Backend startup was intentionally blocked: the effective `DB_URL` pointed to the prohibited `localhost:5432/login_system`. No connection was made to port 5432 and no migration was run.
- The Vite `/api` proxy targeted `localhost:8080`, where no backend was listening. API-dependent screens could not be tested.
- No Gemini request was sent. No credentials, API keys, or tokens were printed or included in this report.

## Safety and test environment

| Check | Result | Evidence |
|---|---|---|
| Effective backend database target | **FAIL / BLOCKER** | Process configuration resolved to `jdbc:postgresql://localhost:5432/login_system`; this target is explicitly prohibited. |
| Backend startup | **NOT TESTED** | Backend was not started because of the unsafe database target. |
| PostgreSQL port 5432 | **NOT ACCESSED** | No connection or query was made. |
| Isolated PostgreSQL on port 5436 | **NOT TESTED in this QA run** | The previous QA cluster was reported stopped and its credentials had previously failed authentication. It was not restarted or retried. |
| Frontend dev server | **PASS** | Vite served the frontend on `127.0.0.1:5173` with HTTP 200 during browser checks. It was stopped after testing. |
| Frontend API proxy | **FAIL / BLOCKER** | `/api` requests were proxied to `localhost:8080`; the connection was refused and the browser received HTTP 502 responses. |
| Gemini | **NOT TESTED** | No live request was made. |
| Database mutations / migrations | **NOT PERFORMED** | No database was accessed and no migration command was run in this QA phase. |

## Page and route inventory

`BLOCKED (guard PASS)` means the route's unauthenticated redirect was observed, but its authenticated page behavior was not tested. `BLOCKED (partial)` means limited client-side behavior was tested, but the complete workflow could not be exercised.

| Page / component | Route | Access | Status | Evidence / issue |
|---|---|---|---|---|
| Root redirect | `/` | Public | PASS (redirect only) | Redirected to `/login`; no page content to test. |
| Login | `/login` | Public | BLOCKED (partial) | Rendered. Empty-submit validation, password visibility, theme toggle, and links were checked. Authentication and token/session handling were not tested. |
| Registration | `/register` | Public | BLOCKED (partial) | Rendered. Empty-submit and short-username client validation were checked. Account creation, server validation, and Google sign-in were not tested. |
| Forgot password | `/forgot-password` | Public | BLOCKED (partial) | Rendered; empty-submit validation checked. Password-reset email workflow was not tested. |
| Reset password | `/reset-password` | Public | BLOCKED (partial) | Rendered; required/minimum-length and mismatched-password feedback checked. Valid reset/token handling was not tested. |
| Public shared trip | `/trips/share/:token` | Public | BLOCKED | Rendered the unavailable fallback after the share API call received HTTP 502 from the unavailable backend proxy. This does not establish whether the token is valid. |
| Dashboard | `/dashboard` | Protected | BLOCKED (guard PASS) | Unauthenticated redirect to login observed; dashboard data, statistics, charts, and actions not tested. |
| Profile | `/profile` | Protected | BLOCKED (guard PASS) | Unauthenticated redirect observed; profile and password-change workflows not tested. |
| Admin dashboard | `/admin` | Protected | BLOCKED (guard PASS) | Unauthenticated redirect observed; admin authorization and management actions not tested. |
| Trip list | `/trips` | Protected | BLOCKED (guard PASS) | Unauthenticated redirect observed; list, search, filters, and trip actions not tested. |
| Trip creation form | `/trips/new` | Protected | BLOCKED (guard PASS) | Unauthenticated redirect observed; form submission and validation not tested. |
| Trip details | `/trips/:id` | Protected | BLOCKED (guard PASS) | Unauthenticated redirect observed; detail, itinerary, map, expenses, sharing, and collaboration not tested. |
| Trip edit form | `/trips/:id/edit` | Protected | BLOCKED (guard PASS) | Unauthenticated redirect observed; editing and persistence not tested. |
| Destinations | `/destinations` | Protected | BLOCKED (guard PASS) | Unauthenticated redirect observed; listing, search, filters, and images not tested. |
| Destination details | `/destinations/:id` | Protected | BLOCKED (guard PASS) | Unauthenticated redirect observed; destination content and map interactions not tested. |
| AI travel guide | `/ai-guide` | Protected | BLOCKED (guard PASS) | Unauthenticated redirect observed; no Gemini request was made. |
| Place explorer | `/places` | Protected | BLOCKED (guard PASS) | Unauthenticated redirect observed; search, map, and nearby-place results not tested. |
| Saved places | `/saved-places` | Protected | BLOCKED (guard PASS) | Unauthenticated redirect observed; saved-place operations not tested. |
| Analytics dashboard | `/analytics` | Protected | BLOCKED (guard PASS) | Unauthenticated redirect observed; analytics and charts not tested. |
| Fallback redirect | `*` | Public | PASS (redirect only) | Unknown route redirected to `/login`; no page content to test. |

### Navigation and interactive inventory

Source inspection found authenticated navigation for dashboard, trips, destinations, AI guide, place exploration, saved places, analytics, profile, notifications, role-gated admin, logout, theme selection, and a mobile navigation menu. Dashboard and trip screens also expose feature-specific actions. No separate footer navigation was found in the inspected app structure.

Feature areas present in source but **not functionally tested** because authenticated backend access was unavailable:

- Trip creation, editing, details, itinerary/activity ordering, sharing, and PDF export.
- Expenses, splits, budgets, trip members/invitations, group chat, and document upload/download.
- Destination details, saved places, favorites, place search, map/route display, and weather.
- AI guide, conversation history, floating assistant, and contextual follow-ups.
- Profile updates, password change, notifications, analytics, and admin user/role management.
- PWA installation prompt and authenticated responsive navigation.

## Functional and responsive checks performed

### Public UI checks

- Login, registration, forgot-password, reset-password, and shared-trip routes rendered.
- Empty required fields were rejected on the four public forms.
- Password visibility and theme toggles worked and were restored after the checks.
- Login/register/forgot-password navigation links worked.
- Short registration username validation and reset-password mismatch feedback appeared.
- These checks cover client-side interactions only; they do not prove successful authentication, registration, email delivery, or password reset.

### Responsive checks

The login screen was checked at **1440×900**, **1366×768**, **768×1024**, and **390×844**. Its card and visible controls remained within the viewport with no horizontal overflow. Other screens and responsive navigation were not tested because authenticated routes and the backend were unavailable.

### Browser and network observations

- Login screen: no browser console errors observed.
- Shared-trip screen: the API request failed through the Vite proxy with HTTP 502/Axios error; the page displayed its unavailable-state fallback.
- Vite logged connection refusals for 10 unique API request paths across trip, destination, analytics, notification, user/profile, saved-place/favorites, and AI-conversation resources. None produced a successful backend response.
- No React rendering exception was observed on the tested public screens. The missing backend prevented meaningful review of API-dependent loading, success, and error states elsewhere.
- No missing image was observed on the tested login screen. Image loading on other screens was not verified.
- A screenshot of the shared-trip unavailable state was captured during the browser session; no reusable image file was available to embed in this report.

## API endpoint inventory

Source inspection found **71 controller method mappings** across the following backend resources. These are an inventory, **not successful API tests**. No endpoint received a response from a running backend during this QA run.

| Resource | Mapped endpoints |
|---|---|
| Authentication (`/api/auth`) | `POST /signin`, `POST /signup`, `POST /forgot-password`, `POST /reset-password`, `POST /oauth2/google` |
| Destinations (`/api/destinations`) | `GET /`, `GET /search`, `GET /{id}` |
| Trips (`/api/trips`) | `POST /`, `GET /`, `GET /stats`, `GET /{id}`, `PUT /{id}`, `DELETE /{id}`, `POST /{id}/share-token`, `GET /share/{shareToken}` |
| Itineraries (`/api/trips/{tripId}/itineraries`) | `POST /`, `GET /`, `PUT /{id}`, `DELETE /{id}`, `POST /{itineraryId}/generate` |
| Activities (`/api/itineraries/{itineraryId}/activities`) | `POST /`, `GET /`, `PUT /{id}`, `DELETE /{id}`, `PUT /reorder` |
| Budget planner (`/api/trips/{tripId}/budget/planner`) | `GET /` |
| Expenses (`/api/trips/{tripId}/expenses`) | `GET /`, `GET /summary`, `GET /splits`, `POST /`, `PUT /{id}`, `DELETE /{id}` |
| Saved places (`/api/user/saved-places`) | `GET /`, `POST /`, `DELETE /{id}` |
| User (`/api/user`) | `GET /profile`, `PUT /profile`, `POST /favorites/{destinationId}`, `GET /favorites`, `PUT /change-password` |
| Place search (`/api/places`) | `GET /search` |
| Analytics (`/api/analytics`) | `GET /user` |
| AI guide (`/api/ai/guide`) | `POST /`, `POST /recommendations` |
| AI conversations (`/api/ai/conversations`) | `GET /`, `POST /`, `GET /{conversationId}`, `POST /{conversationId}/messages`, `DELETE /{conversationId}` |
| Trip members (`/api/trips/{tripId}/members`) | `GET /`, `POST /invite`, `PUT /{id}/accept`, `PUT /{id}/decline`, `DELETE /{id}` |
| Group chat (`/api/trips/{tripId}/messages`) | `GET /`, `POST /` |
| Documents (`/api/trips/{tripId}/documents`) | `GET /`, `POST /upload`, `DELETE /{id}`, `GET /{id}/download`, `GET /{id}/view` |
| PDF export (`/api/trips`) | `GET /{id}/export/pdf` |
| Trip route (`/api/trips/{tripId}/route`) | `GET /` |
| Notifications (`/api/notifications`) | `GET /`, `GET /unread-count`, `PUT /{id}/read`, `PUT /read-all` |
| Admin (`/api/admin`) | `GET /overview`, `GET /users`, `PUT /users/{userId}/role` |

**Successfully tested API endpoints: 0.** The 10 proxy failures are environmental connection failures, not verified controller responses. Missing-auth behavior, invalid inputs/IDs, authorization, server errors, and successful API flows remain untested.

## Automated checks

| Check | Result |
|---|---|
| Frontend automated tests (`npm test`) | **PASS** — 27 test files, 74 tests |
| Frontend production build (`npm run build`) | **PASS** — Vite production build completed |
| Backend tests | **NOT TESTED in this QA run** — the current database target is unsafe; backend test paths can invoke Flyway and were not run. |
| Docker Compose runtime validation | **NOT TESTED** — Docker/Podman was unavailable in the environment. |
| Live backend/API/browser end-to-end tests | **BLOCKED** — backend was not started. |

## Issues and blockers

### B1 — Critical blocker: unsafe effective database target

- **Area:** Backend startup / environment configuration
- **Detection:** Pre-start inspection of the effective process environment.
- **Expected:** Backend targets only a verified disposable QA database.
- **Observed:** `DB_URL` resolves to `jdbc:postgresql://localhost:5432/login_system`.
- **Impact:** Starting the backend could connect to a protected database; startup was stopped before any connection.
- **Recommendation:** Do not start it until a process-scoped `DB_URL` points to a verified disposable instance and its credentials are securely validated locally. Do not fall back to port 5432.

### B2 — High blocker: API proxy has no backend

- **Area:** All API-dependent pages and workflows
- **Reproduction:** Open the public shared-trip route or make an API-backed request while the Vite dev server is running and backend port 8080 is unavailable.
- **Expected:** The API returns application data or an application-level error response.
- **Observed:** Proxy connection refusal and HTTP 502; shared-trip screen shows its unavailable fallback.
- **Impact:** Authentication, data workflows, and protected page functionality could not be verified.
- **Recommendation:** After B1 is safely resolved, run the backend against the disposable database and repeat the blocked tests.

No source-code bug was confirmed in this QA phase. No application source files were changed.

## Final status and next steps

The project is **not fully validated**. The frontend's unit tests and production build pass, and limited public-form interactions behaved as expected. All authenticated workflows, server-backed API behavior, maps/data integrations, and AI chat remain blocked or untested.

To continue safely:

1. Provide/verify the disposable QA database credential locally without sharing it in chat, and ensure the backend process is explicitly configured for that isolated database only.
2. Confirm backend readiness and API proxy connectivity without touching PostgreSQL port 5432.
3. Resume authenticated browser/API testing; obtain approval before any additional live Gemini requests.
