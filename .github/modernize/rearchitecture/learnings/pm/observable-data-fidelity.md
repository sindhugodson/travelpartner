# Observable Data Fidelity

TripNest contains user-facing fallbacks and confirmations that can look authoritative without being live or persisted data.

## What Happened

During TripNest task t1, the visible map placed activity markers using offsets rather than activity coordinates, the weather widget fell back to sample values, the AI guide showed a generic failure response, and group settlement confirmation was local-only. These observations came from reviewing the current frontend screens.

## Takeaway

For product acceptance, distinguish source-backed values and persisted state from placeholders, cached state, or local-only UI. When a provider or persistence action is unavailable, require a clear unavailable/error state instead of claiming success or displaying invented data.

## History
- 2026-12-05 (TripNest/t1): initial
