## [t2] Audited TripNest and specified additive travel-guide APIs
- Codebase/domain discoveries: one Spring Boot REST service and React SPA, existing JWT plus service-level trip ownership checks, AI key stays on backend, and current map pins are offsets rather than stored coordinates.
- Non-obvious compatibility rules: legacy Activity PUT payloads must not clear added schedule/geospatial data; planned and actual spend cannot safely be combined because no currency marker or Activity-to-Expense relationship exists.
- Provider policy: public Nominatim is capped at one request/second per application and disallows autocomplete; OSM tile policy requires attribution/cache correctness and prohibits bulk prefetch. Provider choice and route data need to be switchable.
- Learnings consumed: [(none)]
