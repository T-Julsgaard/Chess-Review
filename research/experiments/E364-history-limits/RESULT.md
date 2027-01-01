# E364 · How far can history averaging help?

2027-01-01. [Frozen diagnostic](plan.md). **Reproduction interrupted before the diagnostic.**
At `9ced9b34`, the main stage verified the E361 prediction cache but
stopped before computing the new diagnostic. The effects-only aggregate
hash `92bc9045` matched E361 with its separate coverage header omitted.
The required complete digest is `1395e1c2`. Predictions alone cannot
reproduce the legal-decision count. The repair binds the previously
verified first-block count of 422,086 nonforced decisions, checks
both original inventory totals (426,536 dense plies and 211,776
focal decisions), and reconstructs the parity-sample count. Require
the entire original byte digest after recomputing all estimates and
effects. No changed endpoints or weights. Retry in fresh exports.

Nine tests check both directions of projection, clipping, grid ties,
open and closed common-weight boundaries, near-equal ratios, opposing
errors, drift, rounding residuals, paired resampling, E361 aggregate
parity and rejection of changed predictions or mismatched stage records.

## Replay

First complete both [E361](../E361-six-games/analysis.md) exports.
Commit its matched `train.json`, `train-replay.json` and
`train-results.json` before starting. Keep the two original local
`scores.json.gz` files ignored. Use the full committed revision
including those E361 summaries and the E364 protocol. The pair is the
shared E361 export directory containing `main` and `replay`, not either
individual stage. From the repository root in PowerShell, with the
approved E281 snapshot available, run the following.

```powershell
$study = 'research/experiments/E364-history-limits'
$pair = 'research/runs/E361/<32-hexadecimal-character-run-id>'
node --test --test-concurrency=1 "$study/study.test.mjs"
& "./$study/replay.ps1" -Revision $revision -Pair $pair
```

The runner repeats train preflight, local proof checks and the entire
E361 aggregate in two sequential isolated one-CPU exports. No model
fitting or engine work. It prints the matching hashes and both output
paths in `research/runs/E364`. On interruption repeat the command in
fresh exports. Preserve and document any mismatch before retrying.

## Reading the result

Start at `methods.direct.groups.general.raw.original`. Compare observed
`gain` to `ceiling`, the maximum gain even with a separate hindsight
weight per player. `minimum` is the residual MAE for this specific
family. Inspect `firstTerm`, `cancellation`, `rounding` and `residual`
for the four additive parts of observed gain. `later` in the same
scale uses the game-four rating. `intervals` gives the paired limits.

For each group, `limits.rawDown` counts exact witnesses against every
positive shared weight if further cuts are forbidden. This concerns
real-valued interpolation, excluding floating-point no-ops. The
displayed upper bounds are printed approximately. The inclusion,
half-weight and full-weight checks use exact ratio comparisons. A
tie in displayed safety compares to the rounded target, while error
always uses the original rating. A generous ceiling alone establishes
no ability to pick the weight without seeing that rating.
