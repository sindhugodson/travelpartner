## [t1] Audited current user workflows and set additive-upgrade acceptance criteria
- Codebase/domain discoveries: The existing product spans authentication, trip planning, itinerary, map, expenses, collaboration, documents, destinations, analytics, profile, admin, sharing, notifications, theme, and PWA flows; map/weather/AI and settlement UI each have a visible truthfulness risk.
- Wrong assumptions and corrections: Treating visible “Live GPS,” weather fallback, AI error message, or “Mark as Paid” confirmation as verified live/persisted functionality would overstate current behavior; mark these as risks and require honest unavailable/persisted states.
- Techniques/patterns worth reusing: Trace screen/route inventory to user outcomes, then map each legacy behavior family to explicit regression expectations and every requested new stage to separately testable acceptance criteria.
- Learnings consumed: [none]
