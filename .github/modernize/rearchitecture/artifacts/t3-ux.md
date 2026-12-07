# t3 — Travel Guide Interaction Specification

## Status

UX interaction specification for the additive TripNest Travel Guide upgrade. This defines what users see and do; it does not prescribe component or service implementation.

## Product and Design Baseline

- Extend the authenticated TripNest experience; do not replace the global navigation, existing trip detail tabs, destination catalog, or floating AI Guide.
- Reuse the current light/dark theme, green/blue accent, typography, cards, buttons, form controls, badges, alerts, and confirmation-dialog patterns (`tripnest-frontend/src/App.css`, `src/index.css`).
- Preserve the existing trip actions and tabs (overview, itinerary, map, timeline, budget, splits, members, documents). New trip-specific planning belongs with the selected trip rather than replacing those workflows.
- Existing entry points to retain: `Navbar` → Destinations / My Trips; `TripDetail` tabs; the globally available AI Guide launcher; destination cards, search, details, and favorites.
- Do not label information “live,” “GPS,” “verified,” or “AI-generated” unless its actual source/status warrants the claim. Show unavailable or unknown values honestly; never use a decorative marker, guessed price, or generic fallback answer as real data.

## Information Architecture

1. **Global AI Travel Guide:** Keep the existing floating Guide button and compact chat panel available on authenticated pages. Improve its context control and error/empty states without creating a competing global navigation item.
2. **Trip Guide workspace:** Add a clearly named **Travel Guide** entry within the existing trip-detail tab row. It is the trip-scoped home for place discovery, itinerary drafting, route/map review, and planned-vs-actual budget overview. Existing standalone Map, Itinerary, Timeline, and Budget & Expenses tabs remain in place and continue to work.
3. **Explore Destinations:** Preserve the existing curated destination catalog, search, detail modal, weather area, and destination favorites. Add an adjacent **Places** view or clearly separated section for provider-backed place search and saved places; do not merge the two data types or replace curated destination details.
4. **Context handoff:** A place selected from Explore can be saved or added to a chosen owned/authorized trip. A place selected within a trip starts with that trip’s destination and day context. Returning to a trip shows its saved place/stop state.

## Interaction Specification

### A. Travel Guide workspace (trip detail)

- The trip header remains visible with title, destination, dates, and existing owner actions. The new tab uses the current tab styling and horizontal-scroll behavior; it must not remove or hide existing tabs/actions.
- The workspace opens with the selected trip visibly identified (trip title and destination), plus compact section navigation or anchors for **Find places**, **Build itinerary**, **Map & route**, and **Budget**. Section navigation must not replace the existing trip-detail tabs.
- If the trip has no days, show an empty state and the existing Add Day action alongside a **Start a draft** action. Do not silently create or overwrite a day.
- If trip details or membership cannot be loaded, show the existing permission/not-found style of error state, with a way back to My Trips; do not render another trip’s data.

### B. Place discovery and saving

- Search is explicit: a labeled place/landmark input, optional category filter, and destination/area context. Submit on Enter or with a Search button; expose a clear/reset action. Show the searched area so users can tell which destination the results apply to.
- Results appear as compact cards in the current card grid/list visual style. Each card displays the provider-supplied place name and available address/category, and a concise provenance/attribution line. Show distance only when returned by the provider and meaningful from a known origin.
- A result can be **Save place** / **Remove saved place** and, when opened from a trip, **Add to trip**. Save state changes only after success; pending actions disable duplicate submissions. Failure leaves the previous state intact and explains that it was not saved.
- **Add to trip** opens a small inline selector or dialog: choose a trip (preselected when in trip context), choose a day if days exist, review the place name, then confirm. If no day exists, offer Add Day or cancel. Adding must not imply the place has already been saved unless saving actually succeeded.
- Selecting a result opens an accessible detail panel with available provider details, source attribution, map focus when coordinates exist, optional reliable cost/duration only when sourced, and the same save/add actions. Missing fields are omitted or labeled “Not provided,” never filled with estimates.
- Preserve existing curated destination browsing and destination favorites as a separate pathway; a curated destination favorite is not silently treated as a saved OSM place.

### C. Itinerary draft, review, edit, and regeneration

- The user starts generation from the selected trip and chooses **whole trip** or **one day**. Show the selected trip/date range and allow optional preference inputs (pace, interests, free text); make it clear that preferences guide suggestions rather than guarantee facts.
- Generation first presents a **draft preview**, grouped by day and stop order. Each stop shows its name, source-backed location/coordinates status, available duration/cost with source or “Unknown,” and any short generated description visibly labeled as a suggestion. Show a persistent note that the user should review the draft before saving.
- Draft controls: remove a proposed stop, adjust order/day, edit available fields, cancel, or **Save selected stops**. Saving is an explicit action; closing or navigating away from an unsaved draft prompts before discarding the draft only. It never silently edits existing saved activities.
- If saved content exists for the selected target day(s), state which day(s) would be replaced or merged before confirmation. Default to preserving existing stops: offer **Keep existing and add draft** and **Replace this day** where replacement is supported. A one-day regeneration must name the affected day and require confirmation when it contains saved stops. Other days remain untouched.
- Existing manual Add/Edit/Delete activity controls remain available. Added itinerary stop fields (coordinates, duration, cost source/status, day/order) appear in the existing edit workflow when present; unset values remain blank/unknown. Do not force users to enter a coordinate or invented cost just to save a text-only activity.
- After successful save/edit/reorder, show a brief success announcement and reflect the same day/order in the itinerary list, timeline, and map. On failure, retain the form/draft and report the failed action so the user can retry.

### D. Map and route interactions

- Keep the existing Leaflet map tab, pan/zoom, destination search/reset, and marker details. The Travel Guide workspace can link into that tab with the selected stop focused.
- Each stop marker uses its saved/provider-backed coordinates and carries a stable stop identity. Selecting a marker highlights that stop in the itinerary/timeline; selecting a stop in the list focuses and highlights the corresponding marker. Use a visible selected state and accessible textual state, not color alone.
- The base destination is shown only when its coordinates have been resolved from an approved source. If destination coordinates or a stop’s coordinates are absent, show the map plus a specific “Location unavailable” list/state; do not plot a guessed city, offset, or marker at a fabricated position.
- A route action is available when at least two routeable stops are selected. Identify the selected stops/order before requesting. Display the returned path on the map and its provider-returned distance/duration with provider attribution. Mark estimates as estimates when the routing provider does so.
- If routing is not configured, fails, or cannot route the selected stops, keep stops and map usable and state “Route unavailable” with a retry action. Do not show a straight-line path, placeholder duration, or success toast.
- Provide a readable stop list and route summary beside or below the map for users who cannot use the visual map. Keep tile/provider attribution visible and legible.

### E. Planned budget and actual expenses

- Within Travel Guide and the existing Budget & Expenses tab, present distinct **Planned itinerary costs** and **Actual expenses** sections; retain the current expense ledger and its existing add/edit/filter/delete actions.
- Planned totals include only saved costs with a reliable source and a known amount. Show currency, source/availability, and which stop contributes each value. Unknown/unverified costs are labeled “Unknown / not included” and excluded from totals.
- Show trip budget, planned total, actual total, and remaining amount only when the values needed for that calculation are known. State the calculation basis so “remaining” cannot be mistaken for actual cash or a guaranteed forecast. Keep exact two-decimal currency display.
- If no reliable cost exists, show an explanatory empty state instead of `₹0` as an implied estimate. If currency/source is absent, label it unavailable rather than infer a conversion.

### F. Contextual AI chat

- Keep the current floating Guide launcher, existing compact chat-panel treatment, quick prompts, message history in the open session, and close/minimize behavior. The launcher must not obscure submit controls, map controls, or the separate Group Chat launcher on trip pages; offset/stack the launchers and panels with a consistent gap.
- The panel header names the Guide and includes an explicit context control: **No trip selected** or the active trip title/destination. On a trip-detail route, preselect that trip; elsewhere, let the user choose one of their accessible trips. Do not silently attach every trip or switch context without user-visible feedback.
- When context changes, show a visible divider/label before subsequent messages. Only subsequent requests use the newly selected trip; older messages remain visibly associated with their original context. This prevents a user from mistaking one trip’s answer for another’s.
- Quick prompts remain optional shortcuts. They must not promise live weather, verified attraction facts, or guaranteed budget analysis unless the underlying source provides it; label generated suggestions as guidance rather than authoritative data.
- Submit sends the prompt once, disables repeat submission while pending, displays an announced “Thinking” state, and returns focus to the input. Empty prompts do nothing. Enter submits; multiline input, if used, submits with the explicit button or the documented keyboard modifier.
- On a successful response, render the response and any suggestions with clear source/availability language. On missing AI configuration, timeout, provider error, or rate limit, show a distinct inline unavailable/error message with **Retry** where appropriate. Never substitute a generic travel answer and present it as a response. Retry must resubmit the same prompt and context once, with duplicate submission prevented.
- The clear-chat action must be labeled clearly and remove only visible conversation content; it must not delete trip data, saved places, or itineraries. If persistent chat history is later introduced, obtain confirmation before deleting persisted history.

## States and Feedback

| State | Required presentation |
|---|---|
| Initial / no query | Short instruction and example search or prompt; no invented result cards. |
| Loading | Inline spinner/status with action-specific wording; retain existing content where safe; disable duplicate action. |
| No results | “No places found” with query/area and an edit-search action. |
| Provider unavailable | Explain which capability is unavailable and whether retry is possible; do not display stale/sample values as current. |
| Missing coordinates | Keep the stop in its textual list; map state says location unavailable. |
| Missing cost/duration | Display “Unknown” or “Not provided”; exclude unknown cost from totals. |
| Unsaved draft | Distinguish draft from saved itinerary; require explicit save and warn before discarding. |
| Permission failure | Explain access denial without exposing private data; provide safe navigation back. |
| Save failure | Preserve the user’s selection/form and provide a concise retry path; never show success. |
| Successful save | Confirm the specific saved item/action and refresh the linked list/map/budget view. |

Use the existing light/dark theme tokens and alert patterns. Status must be expressed in text/icon plus color, never color alone.

## Responsive and Accessibility Requirements

- Desktop: retain the compact floating Guide panel; the trip workspace uses a clear two-column layout for place results/details or stop list/map where space permits. Keep form actions visible without covering the map.
- Tablet/mobile: collapse columns into a single readable flow; controls wrap without horizontal page overflow. The map remains usable at a touch-friendly height; the textual stop/route summary follows it. Floating Guide opens near full viewport width/height with safe margins and does not overlap another launcher or critical controls.
- Every input has a persistent visible label (placeholder is supplemental); each button has an action-specific accessible name. Icon-only close, favorite, reset, and map controls have accessible labels and state (`aria-pressed`/expanded as applicable).
- All operations are keyboard-accessible with visible focus. Search/results, tabs, dialogs, and context selection follow logical focus order. Opening a dialog/panel moves focus to its heading or first meaningful control; closing returns focus to the invoking control. Escape closes a non-destructive panel/dialog; unsaved drafts receive the discard guard.
- Use semantic headings and live regions for loading, save success, errors, and AI responses without repeatedly announcing the entire message history. Respect reduced-motion preferences and do not rely on animation to communicate state.
- Keep text and controls legible in both themes and at 200% zoom. Map information must have a non-map text alternative; touch targets should be at least 44×44 CSS pixels where practical.

## Acceptance Scenarios for Frontend Verification

1. **Guide availability:** Given an authenticated user, when they open the Guide from Dashboard and from a trip page, then the panel opens with “No trip selected” or that trip’s context respectively, without changing existing navigation.
2. **Trip context isolation:** Given two trips the user can access, when they switch context and send a prompt, then the new context is visibly identified and the request is scoped to the selected trip only.
3. **AI unavailable:** Given no server AI key or a provider failure, when the user asks a question, then an unavailable/error state and retry are shown and no fallback answer is presented as generated output.
4. **Place discovery:** Given provider-backed search results, when the user searches, saves/removes, and adds a result to a trip/day, then the result’s source attribution remains visible and the saved state is confirmed only after success.
5. **Honest place states:** Given no result, no coordinates, or provider failure, when the user searches or opens the map, then the UI shows the corresponding empty/unavailable state and no fake marker or place appears.
6. **Draft safety:** Given existing activities on several days, when the user previews, edits, cancels, saves, or regenerates one day, then no content changes before explicit save/replace confirmation and non-target days remain unchanged.
7. **Map synchronization:** Given stops with distinct valid coordinates, when a stop is selected in either list or map, then the same stop is highlighted in both; unavailable route data is not replaced with a fabricated line/duration.
8. **Budget fidelity:** Given sourced and unknown stop costs plus actual expenses, when the user views budget, then planned and actual amounts are separated, unknown costs are excluded, and totals display to two decimal places.
9. **Legacy parity:** Given an existing user, when they use curated destinations/favorites, existing itinerary CRUD, map search/reset, timeline, budget/expense ledger, group chat, profile, and logout, then those workflows remain reachable and usable.
10. **Accessibility/responsive:** Given keyboard-only, screen-reader, dark-theme, and narrow-screen use, when the user performs the core search, save, draft, map, and chat flows, then focus, announced status, text alternative, contrast, and controls remain usable without overlap or horizontal page scrolling.

## Upstream Artifacts Consumed

- `.github/modernize/rearchitecture/artifacts/t1-pm.md` — acceptance baseline, existing-flow inventory, user scenarios, requirements, data-fidelity constraints.

## Evidence Mapping

- `t1-pm.md#Existing User-Facing Behavior Inventory` rows 4, 7–12, 15, 17–19 → navigation, trip tabs, map, budget, chat, destination, and regression interaction requirements above.
- `t1-pm.md#REQ-003–REQ-005` and `#User Story 6` → Guide panel, visible trip context, error states, no fake AI output, and no client credential exposure.
- `t1-pm.md#REQ-006–REQ-012` and `#User Story 2–3` → place discovery, favorites, real-coordinate markers, route/map synchronization, attribution, and honest unavailable states.
- `t1-pm.md#REQ-013–REQ-018` and `#User Story 4–5` → review-before-save draft, day-scoped regeneration, editing, provenance-aware costs, planned/actual separation, and cent-precision display.
- `t1-pm.md#REQ-019–REQ-024` and `#User Story 7–8` → trip-context isolation, access-denial experience, additive/stack-preserving UI, and regression/test evidence.

## Test Results

- Command: Not applicable — this UX task produces a documentation-only interaction specification; no source code was changed.
- Passed: 0 executable tests run.
- Failed: 0.
- Verification: Cross-checked the specification against the t1 acceptance artifact and current `App.jsx`, `Navbar.jsx`, `AiAssistant.jsx`, `TripDetail.jsx`, `TripMap.jsx`, `Destinations.jsx`, `ItineraryDay.jsx`, and shared theme/tab styles. Frontend/backend runtime tests belong to implementation stages.
