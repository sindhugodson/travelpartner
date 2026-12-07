# t1 — User-Facing Behavior Audit and Acceptance Criteria

## Status

Product audit and acceptance baseline for the additive TripNest Travel Guide upgrade. This document defines observable behavior, not implementation design.

## Scope Baseline

- **Discovery method:** Reviewed the routed frontend screens, shared navigation, trip detail tabs and child flows, and corresponding visible user workflows. Used the supplied project audit and `project-profile.yaml` as project context.
- **Total existing user-facing flow families discovered:** 19.
- **Items in scope:** 19/19 existing flow families remain in scope for regression; the Travel Guide stages add capabilities without replacing existing flows.
- **Upgrade stages:** (1) audit, (2) AI Travel Guide interface, (3) destination/place discovery, (4) interactive map and routes, (5) AI itinerary generation and editing, (6) budget planner, (7) contextual AI chat, and (8) integration and regression testing.
- **Product constraints:** This is an additive upgrade. Preserve the existing React 18 JavaScript/JSX + Vite frontend, Java 21/Spring Boot 3.2.5 backend, PostgreSQL/JPA/Hibernate/Flyway data stack, Leaflet/React-Leaflet mapping, current visual design, authentication, and user data. Do not introduce TypeScript, another frontend framework or database, hardcoded credentials, destructive data changes, or unrelated UI changes.
- **External service boundaries:** Place and routing data must come from real, configurable OSM-compatible services used according to their published usage policies. AI-provider credentials remain server-side. If a data source is unavailable or not configured, report that honestly; do not substitute invented responses, ratings, costs, coordinates, weather, or statistics.

## Existing User-Facing Behavior Inventory

All entries below are existing behavior families to account for in regression. The listed source files are audit references, not a complete list of implementation files.

| # | Existing user-facing behavior | Audit evidence | Parity expectation |
|---|---|---|---|
| 1 | Sign in with credentials; optionally sign in with Google when configured; show authentication errors and route signed-in users to the dashboard. | `tripnest-frontend/src/components/Login.jsx`, `src/App.jsx` | Sign-in, configured Google sign-in, failure messages, and protected-route behavior remain usable. |
| 2 | Register an account with username, email, password, and optional name/phone; show validation/server errors and success confirmation. | `src/components/Register.jsx` | Existing registration remains available and does not lose account data. |
| 3 | Request a password reset by email and submit a reset token with matching new-password fields; report invalid/expired tokens. | `src/components/ForgotPassword.jsx`, `src/components/ResetPassword.jsx` | Reset flows and their error/success states remain accessible. |
| 4 | Use global navigation, profile dropdown, role-specific Admin link, theme toggle, and logout. | `src/components/Navbar.jsx`, `src/App.jsx` | Existing links, role visibility, theme behavior, and logout are not displaced by new controls. |
| 5 | View notifications and unread count; mark one/all as read; accept or decline group invitations. | `src/components/NotificationBell.jsx` | Notifications and invitation actions remain available and visibly report failures. |
| 6 | View dashboard trip counts, recent trips, empty state, and quick links to trip planning, trip list, destinations, and analytics. | `src/components/Dashboard.jsx` | Counts remain data-backed; existing dashboard actions still navigate correctly. |
| 7 | Browse trips, search by title/destination, filter by status, open a trip, and owner-edit/delete trips with confirmation. | `src/components/TripList.jsx` | Search/filter and owner-only trip actions remain functional. |
| 8 | Create/edit trip title, destination, dates, budget, traveler count, status, and description; validate date order and display errors. | `src/components/TripForm.jsx` | Existing fields, validation, cancellation, and save navigation remain intact. |
| 9 | View trip overview, status, dates, duration, traveler count, optional budget, and destination weather; share a read-only public link and export a PDF. | `src/components/TripDetail.jsx`, `src/components/PublicTripView.jsx` | Existing trip summary, read-only sharing, PDF export, and invalid-link behavior remain supported. |
| 10 | Add/delete itinerary days and add/edit/delete typed activities with notes, times, location, and optional cost. | `src/components/TripDetail.jsx`, `src/components/ItineraryDay.jsx` | Existing itinerary CRUD and confirmation/error states remain usable; generated content must not silently overwrite it. |
| 11 | View a day-by-day timeline and a Leaflet map with destination search/reset and selectable markers. | `src/components/TripTimeline.jsx`, `src/components/TripMap.jsx` | Timeline and map remain available; their location/route information must become truthful under this upgrade (REQ-010–REQ-012). |
| 12 | View trip budget/actual-expense summary; create, edit, filter, and delete categorized expenses. | `src/components/BudgetOverview.jsx`, `src/components/ExpenseForm.jsx`, `src/components/ExpenseList.jsx` | Actual-expense ledger and summaries remain available and are not conflated with unverified planned costs. |
| 13 | View group expense balances and suggested settlements; mark a settlement as paid. | `src/components/ExpenseSplits.jsx` | Preserve accurate split information; do not represent a settlement as persisted/paid unless its state is actually recorded. The current UI-only settlement confirmation is a known parity-risk, not a data-backed settlement record. |
| 14 | Invite collaborators by username/email, see member status, accept/decline invitations, and remove members as trip owner. | `src/components/TripMembers.jsx`, `src/components/NotificationBell.jsx` | Existing owner/member distinctions and invitation failure cases remain clear. |
| 15 | Open trip group chat, read/send messages, use quick prompts, refresh, and close the chat. | `src/components/GroupChat.jsx`, `src/components/TripDetail.jsx` | Existing trip chat stays separate from AI chat and remains usable for authorized trip members. |
| 16 | Upload categorized ticket/booking/identity/photo documents, view/download them, and delete one's own upload. | `src/components/DocumentManager.jsx` | Existing supported formats, ownership behavior, and upload/view/download errors remain understandable. |
| 17 | Browse and search curated destinations, inspect destination details/weather/attractions, and save or remove destination favorites. | `src/components/Destinations.jsx` | Existing destination catalog and favorites remain available alongside real place discovery. |
| 18 | Edit profile details, avatar, bio and travel preferences; view saved destination favorites; change password. | `src/components/Profile.jsx` | Profile, preferences, favorites, and password change remain intact. |
| 19 | View personal travel/financial analytics; admins view platform metrics, search users, assign roles, and receive an access-denied state when unauthorized; users may dismiss/install the PWA prompt. | `src/components/AnalyticsDashboard.jsx`, `src/components/AdminDashboard.jsx`, `src/components/InstallPwaPrompt.jsx` | Existing analytics, admin protections/actions, and install/dismiss behavior are not removed or represented by invented numbers. |

### Audit Notes and Known Fidelity Risks

- `TripMap` currently plots itinerary activities using small offsets around the destination instead of activity coordinates, falls back to Hyderabad when it cannot resolve a destination, and labels the map “Live GPS.” New map behavior must not treat these as verified coordinates or live GPS.
- `WeatherWidget` currently substitutes fixed sample weather values when its live request fails. Do not reuse those values as current/forecast data; an unavailable provider must produce a clear unavailable state.
- The AI guide currently has a generic failure response path. A provider failure or missing key must not be presented as an AI-generated answer.
- The expense-split “Mark as Paid” interaction currently adds a local confirmation message without recording settlement state. Do not report a real settlement unless it is persisted.
- These are observed overlap risks for the requested upgrade, not a request to redesign unrelated screens.

## User Scenarios & Testing

### User Story 1 — Preserve account access and existing trip work (Priority: P1)

As an existing TripNest user, I can continue signing in, using my account, finding my trips, and using current trip workflows after the upgrade, so new travel tools do not break or erase work I already have.

**Why this priority:** Authentication, saved trips, and existing trip workflows are the foundation for every new capability.

**Independent test:** Sign in as a regular user and an administrator, exercise protected/public routes, edit and reopen a trip, and verify existing data remains unchanged except for deliberate edits.

**Acceptance Scenarios:**

1. **Given** a valid existing account and saved trip, **When** the user signs in and opens Dashboard and My Trips, **Then** they can see their real trip data and open the saved trip.
2. **Given** an unauthenticated visitor, **When** they open a protected screen, **Then** they are directed to sign in; **when** they open a valid public share link, **Then** they can view only its read-only shared trip content.
3. **Given** the existing frontend routes and user data, **When** the additive feature stages are complete, **Then** the 19 inventory families remain accounted for and destructive migration/data loss has not occurred.

### User Story 2 — Discover and save real places (Priority: P1)

As a traveler, I can search for places near a chosen destination, inspect real results, save favorites, and add selected places to my trip.

**Why this priority:** Place discovery supplies the trustworthy locations used by maps and itineraries.

**Independent test:** Search a known place and an unknown query, inspect provider attribution, save/remove a result, and add a real result to an owned trip.

**Acceptance Scenarios:**

1. **Given** a destination and a supported place provider, **When** the user submits a search, **Then** the displayed place names and coordinates come from the provider, include appropriate attribution, and can be selected for that trip.
2. **Given** a selected place, **When** the user saves or unsaves it, **Then** the change persists for that authenticated account and is reflected when the user returns.
3. **Given** an empty result or unavailable provider, **When** a search completes, **Then** the user sees an honest empty/error state and no invented place, rating, coordinate, or cost.

### User Story 3 — See real trip locations and routes (Priority: P1)

As a traveler, I can inspect my trip locations and route on the map, and selecting a place on the map or in the itinerary keeps the two views aligned.

**Why this priority:** The map must represent actual places/routes rather than decorative positions.

**Independent test:** Use two known itinerary stops with distinct coordinates, select each in list/map, and verify the corresponding marker and provider route; test unavailable routing.

**Acceptance Scenarios:**

1. **Given** itinerary stops with valid provider-backed coordinates, **When** the user opens the map, **Then** each marker matches its stop's actual coordinates and no fabricated offset or default city marker is presented as the stop.
2. **Given** at least two routeable stops, **When** the user requests a route, **Then** the displayed path, distance, and duration are returned by the configured routing provider and are identified as route estimates where applicable.
3. **Given** a stop is selected in either the itinerary or map, **When** the selection changes, **Then** the corresponding stop is visibly selected in the other view.
4. **Given** missing coordinates or routing-provider failure, **When** the map is viewed, **Then** the location/route is labeled unavailable and is not replaced with fictional precision.

### User Story 4 — Generate and edit a day plan safely (Priority: P1)

As a traveler, I can ask for an itinerary for my trip, review and edit the stops, order, day, duration, and reliable costs, and regenerate one day without losing other plans.

**Why this priority:** A useful itinerary must be actionable, editable, and safe for existing work.

**Independent test:** Generate a multi-day itinerary, manually edit a stop, reorder stops, regenerate one selected day, and compare the other days and saved activity data before/after.

**Acceptance Scenarios:**

1. **Given** an owned trip with destination and dates, **When** the user requests a draft itinerary, **Then** suggestions are grouped by day and include real place coordinates when available; the user reviews the draft before it is saved.
2. **Given** an itinerary stop, **When** the user edits its details or order/day and saves, **Then** the updated stop remains visible in the correct day and timeline after reload.
3. **Given** a trip with multiple days and existing user edits, **When** the user regenerates only one selected day, **Then** only that day's content is changed, with a clear confirmation before replacing that day's existing content; all other days remain byte-for-byte equivalent in user-visible values.
4. **Given** a place has no reliable cost or duration source, **When** it appears in a plan, **Then** the missing value is marked unknown/not provided rather than fabricated.

### User Story 5 — Plan and compare trip budgets (Priority: P1)

As a traveler, I can see planned costs separately from actual recorded expenses and understand the remaining budget without arithmetic drift.

**Why this priority:** Budget decisions rely on trustworthy financial totals, not rounded or invented estimates.

**Independent test:** Add known decimal costs, update/delete one cost and an actual expense, and compare displayed totals/categories/remaining values with an independently calculated expected result.

**Acceptance Scenarios:**

1. **Given** valid trip budget, planned stop costs, and actual expenses, **When** the user views the budget, **Then** the UI labels planned and actual amounts separately and shows totals/remaining amount using exact cent-precision arithmetic.
2. **Given** a stop's cost has a reliable source, **When** it is added or edited, **Then** its amount and source/availability status are visible in the plan and counted exactly once in the planned total.
3. **Given** a cost is unavailable or unverified, **When** budget totals are displayed, **Then** it is excluded from numeric totals and visibly marked unavailable; no fabricated default is silently counted.
4. **Given** actual expenses are created, edited, or removed through the existing expense workflow, **When** the user returns to the summary, **Then** actual totals and category breakdown reflect those ledger changes and the existing expense list remains functional.

### User Story 6 — Use the AI Travel Guide and contextual chat (Priority: P1)

As an authenticated traveler, I can ask the guide about a selected trip and receive responses based on that trip's relevant data, or get a clear explanation if AI is unavailable.

**Why this priority:** AI supports discovery and planning but must not misrepresent failures or disclose another user's information.

**Independent test:** Ask a question with one selected trip, verify the answer context matches that trip, switch trips, and repeat with the AI key missing and with provider errors.

**Acceptance Scenarios:**

1. **Given** an authenticated user and selected trip, **When** they ask about that trip, **Then** the guide uses only data the user is authorized to see for that trip and responds in the existing TripNest visual language.
2. **Given** no server-side AI key or a failed AI provider, **When** the user sends a prompt, **Then** the UI says the AI feature is unavailable and offers a retry/next step; it does not invent an answer or imply the request succeeded.
3. **Given** any browser session, **When** AI is used, **Then** no provider secret is exposed to the client.
4. **Given** two accounts with different private trips, **When** each asks about the active trip, **Then** no answer or context reveals the other account's private trip data.

### User Story 7 — Keep collaboration, sharing, and account controls reliable (Priority: P1)

As a trip owner or accepted collaborator, I can continue using current collaboration, documents, notifications, and account controls while new trip tools respect my permissions.

**Why this priority:** New capabilities are attached to user-owned trips and must not weaken current access boundaries.

**Independent test:** Exercise owner and accepted collaborator paths, an unrelated signed-in user, and an unauthenticated request across read/write operations; verify invite and document behavior remains.

**Acceptance Scenarios:**

1. **Given** an owner or authorized accepted collaborator, **When** they use an allowed trip feature, **Then** the operation succeeds and the result is scoped to that trip.
2. **Given** an unauthenticated user or a user without trip access, **When** they attempt a protected read/write, **Then** access is denied and no private trip data is returned or changed.
3. **Given** an existing share token, **When** an unauthenticated visitor opens it, **Then** only the intended read-only shared trip view is available; an invalid/expired token displays the existing clear error state.
4. **Given** a notification, invitation, chat message, or document request fails, **When** the user acts, **Then** the UI reports failure without displaying a false success state.

### User Story 8 — Complete the staged upgrade with verifiable evidence (Priority: P1)

As a product owner, I can determine which stages work and which integrations remain unavailable from recorded test evidence.

**Why this priority:** The user explicitly requires relevant frontend and backend tests throughout staged delivery and an honest final report.

**Independent test:** Review a stage-by-stage report showing commands/results, uncovered integration dependencies, and accurate baseline/environment blockers.

**Acceptance Scenarios:**

1. **Given** a completed implementation stage, **When** its stage is reported, **Then** its relevant frontend and backend tests have been run and pass, or actual failures/blockers are recorded with affected behavior.
2. **Given** the application is built without a provider credential, **When** the relevant flow is exercised, **Then** the recorded result matches the user-visible unavailable state and does not claim a live integration works.
3. **Given** a final sign-off, **When** requirements are reviewed, **Then** each in-scope requirement is marked implemented and verified, explicitly blocked, or deferred; no unverified requirement is reported complete.

## Requirements

### Functional Requirements

- **REQ-001:** Existing authentication and route behavior MUST remain available, including sign-in, registration, configured Google sign-in, password recovery/reset, protected routes, public shared-trip viewing, and logout.
- **REQ-002:** All 19 existing user-facing behavior families in the inventory MUST remain accounted for in regression; new navigation or widgets MUST NOT remove or obscure existing working trip, profile, collaboration, admin, or analytics workflows.
- **REQ-003:** The authenticated Travel Guide MUST provide a usable prompt/response interface consistent with the current visual design and display loading, empty, and error states.
- **REQ-004:** Missing AI credentials, provider errors, limits, or timeouts MUST be presented as unavailability; no generic, guessed, or fabricated response may be represented as AI output.
- **REQ-005:** AI-provider credentials MUST NOT be included in browser-delivered configuration, source code, or client requests.
- **REQ-006:** Place discovery MUST search a configurable, policy-compliant OSM-compatible source on explicit user action, display provider attribution, and return source-backed place data rather than locally invented search matches.
- **REQ-007:** A user MUST be able to save and remove discovered places/favorites, and the saved state MUST survive reload and be scoped to that authenticated user; existing destination favorites MUST continue to work.
- **REQ-008:** A user MUST be able to add a selected discovered place to a trip they are authorized to edit.
- **REQ-009:** Map markers MUST use source-backed destination/stop coordinates. If coordinates cannot be resolved, the affected location MUST be reported as unavailable; it MUST NOT be moved to a guessed city or artificial offset.
- **REQ-010:** A route MUST be requested from a configured real routing provider and show its returned path, distance, and duration with provider attribution/availability; no route values may be fabricated.
- **REQ-011:** Selecting a stop from the itinerary/timeline or map MUST identify the same stop in the other view; day and stop ordering shown on both views MUST match saved user-visible order.
- **REQ-012:** Existing map affordances (destination view, location search/reset, zoom/pan, and marker details) MUST remain usable; “Live GPS” or equivalent claims MUST only appear when actual GPS data is in use.
- **REQ-013:** Itinerary generation MUST produce a reviewable draft for the selected trip/day and use real place results and coordinates where available; generated content MUST NOT be saved over existing user data without explicit confirmation.
- **REQ-014:** Users MUST be able to edit stop details, duration, reliable cost, day assignment, and order; after save/reload the itinerary and timeline MUST show the persisted values.
- **REQ-015:** Regenerating a day MUST be scoped to that day only. Existing content in the selected day requires explicit replacement confirmation; content and edits on all other days MUST remain unchanged.
- **REQ-016:** Cost and duration values MUST be labeled with their source/availability. Unknown or unverified values MUST remain unknown and MUST NOT be treated as numeric estimates.
- **REQ-017:** Budget summaries MUST distinguish planned itinerary cost from actual ledger expenses, reflect trip budget, show exact two-decimal currency arithmetic, and avoid double counting.
- **REQ-018:** Existing expense creation/edit/filter/delete and actual-expense summaries MUST continue to update from actual recorded expense data. A paid/settled state MUST NOT be claimed unless it is recorded and retrievable.
- **REQ-019:** Contextual AI responses MUST be based only on the active trip and other trip information the current user is authorized to access; changing the active trip MUST change the context accordingly.
- **REQ-020:** All trip-specific protected read/write operations MUST enforce authentication and trip authorization. Public share access MUST remain read-only and limited to the intended shared content.
- **REQ-021:** Place, route, AI, and weather provider failure or missing configuration MUST produce a clear no-data/unavailable experience; sample/fallback data MUST NOT be presented as live results.
- **REQ-022:** Database changes MUST be additive and backward-compatible; existing user/trip/itinerary/expense/favorite data MUST be preserved. No destructive data reset or migration run against a live/local database is in scope.
- **REQ-023:** The existing React 18 JavaScript/JSX and Vite frontend, Java 21/Spring Boot 3.2.5 backend, PostgreSQL/JPA/Hibernate/Flyway stack, Leaflet/React-Leaflet map, and current CSS/design MUST be retained. No TypeScript, replacement framework, or alternate database is in scope.
- **REQ-024:** Relevant frontend and backend tests MUST be run after each implementation stage where feasible, with a final integration/regression pass. The final report MUST list changed files, API/environment requirements, commands and test results, and remaining credentials/integrations or blockers.

### Key Entities

- **Trip:** User-owned travel plan with destination, date range, status, traveler count, and budget.
- **Itinerary day:** A dated/numbered part of a trip containing ordered activities/stops.
- **Stop/place:** A discovered or planned location with its name, source-backed coordinates, and optional sourced duration/cost.
- **Route:** Provider-returned path between ordered stops with distance and travel duration.
- **Planned cost:** A sourced, optional cost associated with a stop/itinerary plan.
- **Actual expense:** A recorded monetary transaction, categorized and dated, used by existing expense summaries.
- **Favorite place:** A saved place belonging to an authenticated user.
- **AI conversation context:** The current prompt and only the active trip information the user is authorized to use.
- **Trip collaborator/share link:** An authorized trip member or a read-only public view scoped to its issued share link.

## Success Criteria

### Measurable Outcomes

- **SC-001:** 100% of the 19 inventoried existing behavior families are accounted for in regression results; any regression is reported as a failure rather than waived.
- **SC-002:** In place-search acceptance tests, every displayed result has provider-backed identity/coordinates and attribution; invalid/unavailable queries produce zero fabricated results.
- **SC-003:** In map acceptance tests, every itinerary stop with coordinates is plotted at those coordinates; no itinerary stop is plotted from an offset or default city fallback.
- **SC-004:** Regenerating one day in a multi-day test trip changes only that day's explicitly confirmed content; all other days retain their prior values.
- **SC-005:** Budget acceptance cases with decimal values match independently calculated planned/actual totals to the cent, with unavailable costs excluded.
- **SC-006:** Missing AI key and AI-provider failure tests yield an explicit unavailable state and zero fabricated AI answers; no provider secret appears in client assets or requests.
- **SC-007:** Authorization tests deny every unauthenticated or unauthorized protected operation and leave private data unchanged.
- **SC-008:** Every delivered stage has recorded relevant frontend/backend test evidence; unresolved provider credentials or test-environment failures are explicitly listed in the final report.

## Assumptions

- The existing signed-in account remains the user identity for saved places and trip-specific tools.
- Only owners and collaborators authorized under the existing trip-sharing rules may use private trip data; public share links remain read-only.
- AI output is a proposal, not trusted factual data. A place/cost/route claim is not considered verified merely because AI generated it.
- If a cost provider cannot supply reliable values, cost remains unknown. No user-specified currency change is assumed; existing UI currently displays rupees.
- Current styles and screens are retained; new controls are integrated into existing screens rather than unrelated redesign.

## Upstream Artifacts Consumed

- None — no dependency artifacts were provided. `project-profile.yaml` and the read-only board were consulted for project/task context.

## Evidence Mapping

- No dependency artifact contract/row was supplied. Existing behavior evidence is mapped in the **Existing User-Facing Behavior Inventory** table to the acceptance requirements and scenarios above.

## Test Results

- **This task:** Documentation-only product audit; no source files were changed and no tests were run by this PM task.
- **Baseline results supplied with the assignment (not rerun here):** Frontend: 2 files / 2 tests passed. Maven: 22 tests run, 21 passed, 1 existing error under the supplied Java 25/27 environment because Byte Buddy 1.14.13 supports through Java 22; the project target remains Java 21.
- **Verification performed:** Reviewed the app route table and user-facing screens/components listed above; checked required project context paths. `context.md`, `decisions.md`, PM log/inbox, and topology/fanout artifact were absent; `board.md` was read without modification.
