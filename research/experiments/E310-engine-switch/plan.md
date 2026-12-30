# E310 · Impact of changing the default engine

2026-12-30. Development compatibility audit requested after the [three-game
check](../../../docs/benchmarks/2026-12-30-engine-retirement/README.md).
No new collection, fitting, production change or test access. Reuse E309's
current local main workflow. No isolated research checkout or research branch
is available. Keep the shared checkout on main. Freeze this plan and code
before evaluation. Repeat from a separate committed export.

## Question

How often would the same game receive materially different numbers if the
extension default changed from 18 Lite depth 16 to 19 Lite 20k? Does the
difference persist when comparing the same method? The three-game pilot
suggests large peer shifts, smaller Moves only shifts, and modest accuracy
shifts. Do not extrapolate its direction or prevalence.

## Population and method

Use all [D004](../../datasets/D004-rating-prefix/README.md) development
games through E282's guarded train loader, verifying protocols, hashes,
selection, sides, roles, recorded ratings and decision counts. D001 D002 train
preflight required. Replay context with the primary 18 search and 19 fixed
search on the 1,276 depth games. Compare both fixed-node Moves only models
on those games and all 3,750 paired games. Keep all test scores closed.
Check E282's 676 validation sides and 38 unchanged rounded bands on 18.
Report pooled, train and validation separately. Focus on below 2500 with
additional cuts below 800, 800–999, 1000–1399, 1400–1799 and 1800–2499.
Report tails and small cells explicitly. Sides share games. No population,
independent-player or confirmation claim.

Use shipped peer models, quality statistics and Moves only fallback. Clamp
and round each estimate to the nearest 50 as in the UI. Count unchanged,
direction, absolute shifts ≥100/300/500, median, 90th percentile, switches of
method and crossing from strictly above to below the rounded account or
vice versa. Measure mean absolute accuracy change and count ≥5 points.
On sides with peers in both builds, also hold 18's peer mapping fixed and
substitute 19's displayed accuracy. This counterfactual only diagnoses the
sensitivity to engine scores versus the rest of the mapping. It cannot
establish which is correct and is not a proposed calibration.

For Moves only, compare displayed absolute error against pregame rating,
counts worse and better and further decreases when 18 was already below
recorded strength. Do not score a peer estimate against its own input.
Report all outcomes. Treat changes ≥300 as a migration risk requiring
review, not a significance threshold. Neither stability nor success on this
audit permits promotion. Require independent performance judgments, tactical
and reliability checks, and migration testing first.

Use one Node process per run and at most two at once. Allow 2–6 minutes each,
no engine searches. Expect under 1 MiB per aggregate run excluding the
temporary verification export. Retain all receipts, input and code hashes,
exact run commands and untimed results. Require identical canonical aggregate
hashes, synthetic boundary checks and source verification.
