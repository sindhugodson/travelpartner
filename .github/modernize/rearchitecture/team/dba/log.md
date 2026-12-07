## [t2.1] Resolved additive persistence findings
- Codebase/domain discoveries: `Activity.cost` and `Trip.budget`/`Expense.amount` already exist as PostgreSQL numeric decimals, but no currency metadata exists; legacy activities have no stored coordinates, duration, or explicit day order. V1 is the only migration and existing favorite destinations are stored separately.
- Wrong assumptions and corrections: do not infer currency from destination or coordinates/order from start time; these guesses can make legacy records appear verified and break accurate totals.
- Debugging dead-ends and what actually worked: context.md, decisions.md, and a prior DBA log were absent; board, task dependency artifact, DBA inbox, project profile, and relevant source files supplied the needed context.
- Techniques/patterns worth reusing: keep legacy nullable data nullable; use deferred day-local position uniqueness for safe atomic reorder; keep actual expenses distinct from planned stop costs and don't add an expense link without reconciliation semantics.
- Learnings consumed: [architect/additive-travel-provider-contracts]
