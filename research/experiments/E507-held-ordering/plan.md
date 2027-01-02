# E507 · Do separate reference players predict safe corrections?

2027-01-02 · D025 June fit only · exploratory predictive diagnostic

[E506](../E506-group-sparsity/RESULT.md) found a useful ordering when
given the answers. Can the ordering discriminate a safe first 50-point
step on held players without that information? This is a new test
within development data. No independent month or deployment claim.

## References

Reproduce the E506 aggregate and proof chain. Keep all general June
fit players, the same E503 safety outcome and E505 favorable directions.
Primary timed with plain fallback, plain alone secondary. Use the
recorded blitz rating before game three only for scoring and training
references. E503 requires a change from R to improve or preserve both
raw and displayed absolute error without reducing an already-low
start or rounded tie. No information from the evaluation month.

Build the reference set within each outer fold, so the exact same
forecast models score reference and query players and neither enters
those fits. Verify original E404 membership. Independently split each
outer fold into five parts using the first eight hex digits of SHA-256
of E507: plus the original E404 cell (displayed B and H and time
control), modulo five. For each query train the reference rule only
on the other four parts of that same outer fold. This deliberately
limits the reference population. No other outer fold can supply its
ordinary forecasts since those models may include the query label.
A player's reference role rotates. Never share labels within their
query partition. Require fixed displayed R, base, increment and clock
support as in E506.

## Predictor and controls

For each query count supporting votes L from safe reference players
whose ordering coordinates are all at or below the query. Count
warnings U from unsafe references with coordinates all at or above.
An exact tie supplies one vote according to its label. Use E503
safety score p as a prior with weight eight, fixed before observation.
Predict (8p + L) / (8 + L + U). With no votes retain p. Never infer
certainty from missing comparisons. Report coverage by band and fold.

Compare against p alone, cell prevalence (safe + 1)/(count + 2),
the blend (8p + safe)/(8 + count) and a control using the same
geometry but replacing L with the lower count times cell prevalence
and U with upper count times one minus prevalence. This last control
retains information about favorable placement without knowing which
specific references were safe. Verify prediction serialization and
test invariance to query-part labels.

Measure held Brier loss across all eligible people. Require positive
lower bounds on improvement over p, blend and geometry and improvement
over p in at least four of five outer folds before pursuing these
votes. Use 5,000 paired draws of whole outer-fold by E506 group
clusters (seed 507, 95% percentile, at least 20 clusters and 100
people). These conditional comparisons omit shared fit uncertainty
and repeated testing. For practical context use E503's two-thirds
threshold on votes. Give controls the same count in each outer fold,
query part and clock support, preferring higher scores then lower
general ordinal. Also report the expectation over random assignments
of the same counts within each exact group and query part. Evaluate
the single interpolated E499 step versus holding R. This does not
test deeper changes, all inherited harms against B, or release.

Run replay.ps1 -Revision <frozen commit>. Sequential clean archives
with verified preflight, one logical CPU and 6 GiB Node heap. Budget
15 minutes and 4 MiB output per pass. Compare receipts, results and
normalized records. No downloads, engine calculations, production
edits or July access.
