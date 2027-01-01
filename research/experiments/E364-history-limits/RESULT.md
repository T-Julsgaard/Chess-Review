# E364 · How far can history averaging help?

2027-01-01. [Frozen diagnostic](plan.md). [Explore three versus six games](report.html) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Changing the weight on more games cannot solve the beginner bias.**
Both blocks overestimated all 57 players below 800. Even a separate
weight chosen for each person with knowledge of their actual rating
leaves 343 points of average error in that band. This limit applies
to combinations of the two E315 averages on D017. It cannot rule out
a better model or different evidence.

| Group | Players | Both estimates high | Opposite sides | Six-game gain | Best possible gain | Error still left |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| General | 1,500 | 414 | 288 | 10.23 | 57.45 | 128.82 |
| Below 800 | 57 | 57 | 0 | −7.61 | 41.90 | 342.61 |
| 800–999 | 284 | 278 | 5 | −0.36 | 52.30 | 243.05 |
| 1000–1399 | 583 | 417 | 128 | 12.09 | 62.26 | 102.41 |
| 1400–1799 | 856 | 146 | 260 | 13.23 | 55.89 | 71.72 |
| 1800–1999 | 257 | 3 | 15 | 10.77 | 61.64 | 180.90 |
| 2000–2499 | 178 | 0 | 0 | 1.91 | 55.44 | 287.77 |

All errors and gains are in unrounded rating points against the
pregame-one rating. General excludes supplements. Band rows include
them. The best possible gain below 800 has a descriptive 97.5%
interval of 23.56 to 62.19 using paired player draws. The 57 players
still fall 18 short of the support threshold. Switching the target to
the rating before game four gave the same 41.90-point ceiling.

In the general group, 8.16 points of the 10.23-point gain came from
opposite errors cancelling. The remaining 2.07 came from higher
accuracy in the later three games. For 394 players the first estimate
was already low or tied and the later block gave an even lower number.
Any positive common weight on the later block therefore violates
zero raw further cuts. Even with protection only for visible cuts,
the largest allowable common fraction is about 0.000139. That depends
on where the closest individual estimate sits relative to a rounding
boundary. It is not a transferable threshold.

Stop tuning a blend of these blocks. Any replacement must change
the underlying predictions and demonstrate safety on separate people.

## When a lower number helps

The [interactive comparison](report.html) shows directly measured
effects by model and rating band. In the general draw, 539 E315
estimates went down on the display. Of those, 238 got closer to the
recorded rating, 298 moved farther away and three had equal absolute
error. The safety count of 280 starts at or below the rounded target.
It is a separate measurement, since even an estimate starting above
the target can overshoot. Of 222 visible cuts at 1000–1399, 205
helped. At 1400–1799 just 127 of 321 helped. These are counts in
the selected band groups, including the supplements.

[Counting rules](breakdown.md) and [generator](report.mjs) were
frozen at `bfdb1e8c` before computing these joint counts. Both
original score caches gave identical output. All 48 combinations
of model, scale and group were checked twice. Use a single logical CPU,
D001 D002 training preflight and the pinned E281 source, then run
`node research/experiments/E364-history-limits/report.mjs <E361-id> verify`
where the ID is the original pair directory name. Use `build` only
in an export without the saved report. The initial synthetic example
used 800 as the later block when 700 was required for equal errors.
The fixture was corrected before the freeze.

## Reproduction history

The two fresh runs at `5706afaf` matched E361 and each other in
26.657 and 26.634 seconds. Both gave SHA-256 `ae2d8e49` (prefix).
No new games, fitting or engine work.

At `9ced9b34`, the main stage verified the E361 prediction cache but
stopped before computing the new diagnostic. The effects-only aggregate
hash `92bc9045` matched E361 with its separate coverage header omitted.
The required complete digest is `1395e1c2`. Predictions alone cannot
reproduce the legal-decision count. The repair binds the previously
verified first-block count of 422,086 nonforced decisions, checks
both original inventory totals (426,536 dense plies and 211,776
focal decisions), and reconstructs the parity-sample count. Require
the entire original byte digest after recomputing all estimates and
effects. No endpoints or weights changed.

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
