## 2026-12-05T13:15:25Z — ux / t3
The UX needs visible trip-scoped context and distinguishable AI-unavailable errors, plus place attribution, coordinate availability, route provenance/status, and cost/duration source or unknown states. See `.github/modernize/rearchitecture/artifacts/t3-ux.md`; API shapes remain for architecture/backend ownership.

## 2026-12-05T13:16:13Z — dba / t2.1
t2.1 defines nullable activity coordinates, duration, position, and cost provenance, plus place-favorite and currency fields. Preserve new values when legacy activity PUT payloads omit them.
