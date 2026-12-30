# E303 · Single-game evidence and strength ranges

2026-12-30 · Reproduced · **General evidence confirmed. Beginner
check unresolved. Reject all strength ranges and model substitutions.**

[Locked protocol](plan.md) · [D019](../../datasets/D019-beginner-evidence/README.md)
· [Finding](../../findings/F047-beginner-evidence.md) · [All results](results.json)
· [Local concept](../E301-short-reviews/report.html)

## What repeated on new players?

We found the same sensitivity as [E302](../E302-zero-opportunity/RESULT.md)
in fresh accounts. Of 1,200 general games, 115 met the strict
SF19 condition. In the 100 with at least ten decisions before
the final stretch, all 100 contextual estimates rose by at least
100. The median gain was 300 and 40 crossed above the rounded
account rating. Moves only rose in 19 and fell in 69 on the same
games. No change to a player's rating is justified by this finding.

There were 564 players below 800, including 560 of 1,200 planned
extras. Only 65 met the strict condition with ten prior decisions.
**63 of 65 rose at least 100.** Median 300, 16 crossed. The
minimum count was 75. Do not top up this sample. The general
group passes its check. Below 800 remains unresolved.
Descriptive 95% Wilson intervals for the large rise were
96.3–100% general and 89.5–99.2% below 800. The plan required
at least 90% by point estimate, median at least 150 and at least
20% crossing, plus the sample minima.

### Which games are affected?

Paired columns are SF19 / SF18. General overlaps the bands.
Strict means an immediate drop from at least 0.35 to at most
0.10 expected points followed by a final run of at least three
nonforced decisions with zero best expected points, at least
a quarter of all decisions. Relaxed permits up to 0.10 in the
final run. Both counts the strict intersection. Last four columns
are SF19 contextual only among strict cases with at least ten
earlier nonforced decisions. Compare the same formula before
and after including that final stretch. The earlier calculation
is diagnostic. Do not use it as an alternative personal rating.

| Sample | Games | Strict | Relaxed | Both | Eligible | Up ≥100 | Crossed | Median rise |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| All | 3660 | 437 / 360 | 704 / 654 | 323 | 323 | 321 | 117 | 300 |
| General | 1200 | 115 / 90 | 194 / 170 | 79 | 100 | 100 | 40 | 300 |
| Below 800 | 564 | 108 / 92 | 156 / 161 | 82 | 65 | 63 | 16 | 300 |
| 800–999 | 830 | 122 / 102 | 197 / 177 | 95 | 80 | 80 | 30 | 250 |
| 1000–1399 | 946 | 95 / 74 | 154 / 137 | 67 | 76 | 76 | 27 | 300 |
| 1400–1799 | 1004 | 91 / 74 | 155 / 143 | 64 | 82 | 82 | 35 | 300 |
| 1800–2499 | 316 | 21 / 18 | 42 / 36 | 15 | 20 | 20 | 9 | 300 |

Of 474 games flagged by either build, 151 differed between
engines. Seven wins and ten draws even among flagged games.
Below 800, the 108 strict SF19 cases included four wins and
four draws. The evidence says what the search measured. A claim
that the position was hopeless would overreach. SF18 primary
context needs separate searches and is outside this comparison.
The [full evidence](results.json) retains recoveries, outcomes
and directional changes for all groups.

## Can one game predict strength?

Mean absolute errors against recorded pregame Lichess blitz
rating. E284 Plain hides clock information. E284 uses available
clock data. Bias is prediction minus actual. Already low counts
cases where E284 further reduced a shipped prediction at or below
target, before display rounding. No player rating entered either
prediction. With rating keeps recorded strength separate from
the game comparison. We never score a supplied rating against itself.

| Sample | Shipped Moves only | Plain | E284 | E284 bias | Already low, E284 | Already low, Plain |
|---|---:|---:|---:|---:|---:|---:|
| All | 340.0 / 332.8 | 268.1 / 264.7 | 255.0 / 252.5 | 123.6 / 118.7 | 315 / 343 | 301 / 347 |
| General | 292.7 / 290.4 | 231.0 / 230.3 | 229.7 / 228.9 | -19.7 / -20.9 | 173 / 197 | 169 / 209 |
| Below 800 | 467.2 / 443.4 | 383.6 / 376.3 | 344.6 / 338.8 | 325.3 / 314.6 | 3 / 10 | 2 / 5 |
| 800–999 | 405.3 / 397.1 | 314.8 / 308.2 | 291.5 / 286.6 | 261.9 / 255.1 | 20 / 20 | 14 / 17 |
| 1000–1399 | 320.1 / 318.4 | 232.5 / 231.5 | 227.3 / 227.3 | 147.9 / 144.7 | 52 / 57 | 50 / 57 |
| 1400–1799 | 243.3 / 242.5 | 196.1 / 194.3 | 195.7 / 194.1 | -22.0 / -24.9 | 150 / 161 | 145 / 166 |
| 1800–2499 | 308.4 / 296.1 | 274.6 / 274.3 | 270.4 / 270.4 | -210.3 / -211.3 | 90 / 95 | 90 / 102 |

Errors of at least 300 in percent. Worse counts all players whose
absolute error increased under E284 versus shipped, independent
of the direction. Lower mean error does not guarantee improvement
for an individual. E284 further lowered 173 of 565 and 197 of 591
already-low general predictions. Neither candidate meets the
protection requirement.

| Sample | Shipped | Plain | E284 | Worse with E284 |
|---|---:|---:|---:|---:|
| All | 50.5 / 49.6 | 37.3 / 36.1 | 35.0 / 34.2 | 1325 / 1354 |
| General | 43.3 / 43.9 | 29.6 / 28.1 | 29.8 / 30.4 | 476 / 483 |
| Below 800 | 68.6 / 66.3 | 59.2 / 57.6 | 52.1 / 49.8 | 170 / 190 |
| 800–999 | 62.9 / 60.5 | 48.6 / 47.3 | 43.7 / 42.0 | 261 / 254 |
| 1000–1399 | 50.4 / 49.5 | 31.2 / 28.9 | 29.1 / 29.2 | 331 / 342 |
| 1400–1799 | 32.8 / 33.7 | 20.7 / 20.8 | 22.5 / 22.3 | 429 / 424 |
| 1800–2499 | 42.1 / 41.8 | 40.2 / 38.6 | 39.2 / 38.9 | 134 / 144 |

### How wide would an honest range be?

Use the first game per general D017 player only. 1,500 development
players, no D018 or D019 in calibration. Take the 1,351st smallest
absolute error for a symmetric nominal 90% range. The local rule
uses the analogous rank by predicted band with global fallback
below 100 calibrators. Underrepresented cases revert to the
global rule. No clipping. We required at least 85% coverage in
general and each true band below 1800, minimum 100 each, mean
width at most 800 throughout. These are engineering limits.

E284 percent covered, average local total width in rating points
and counts of local ranges wholly below or above the observed
rating. All 12 combinations of estimator, engine and range failed.
The global E284 widths were 906 and 929 points. Even with average
local widths near 1,200 below 800, coverage stayed below 80%.

| Sample | Global % | Local % | Local width | Too low | Too high |
|---|---:|---:|---:|---:|---:|
| All | 85.2 / 86.3 | 86.9 / 87.5 | 1012 / 1033 | 78 / 72 | 401 / 385 |
| General | 88.6 / 89.8 | 89.3 / 89.8 | 931 / 937 | 69 / 66 | 59 / 57 |
| Below 800 | 72.9 / 74.1 | 77.3 / 78.9 | 1178 / 1210 | 0 / 0 | 128 / 119 |
| 800–999 | 80.5 / 81.7 | 82.9 / 83.9 | 1095 / 1141 | 0 / 0 | 142 / 134 |
| 1000–1399 | 88.7 / 89.0 | 88.6 / 88.5 | 992 / 1016 | 0 / 0 | 108 / 109 |
| 1400–1799 | 93.8 / 95.2 | 95.8 / 96.5 | 913 / 914 | 19 / 12 | 23 / 23 |
| 1800–2499 | 82.0 / 83.5 | 81.3 / 81.0 | 874 / 861 | 59 / 60 | 0 / 0 |

Reject precise single-game strength claims and a universal beginner
discount. Prefer direct performance evidence. Next independently
resolve the beginner sample limit on separate accounts and test
a disclosure that does not alter the strength value.

## Reproduction

The [calibration](calibration.json) and [clean repeat](calibration-replay.json)
at `96e9b6b5` reproduced [all radii](ranges.json). Both took about
279 seconds. [Search](../../datasets/D019-beginner-evidence/test-scores.json)
took 72 minutes including admission and verification. [Test](test.json)
and [clean replay](replay.json) at `63ffd872` took 242 and 244 seconds.
Code, artifacts, collection, receipt, calibration and output hashes
matched. Separate outputs under `research/runs/E303`.
SHA-256 `99d220dc8fb9ce265b4b10dc6c2a60fd37a597d9a7a76ea55045cb9a4c85dfc1`.

```powershell
$dir = 'research/experiments/E303-beginner-evidence'
node --test "$dir/*.test.mjs"
& "./$dir/replay.ps1" -Task panel
& "./$dir/replay.ps1" -Task calibrate
& "./$dir/replay.ps1" -Task study
```

[Replay](replay.ps1) runs the matching data preflight from the
repository root. No active E303 processes, external sharing or
production changes.

## Search recovery

From the repository root in PowerShell, one controller only. If
an unfinished run needs to stop, request a pause and wait for
paused status and process exit before shutdown. The controller
checks for a pause between engine queries. An incomplete game
can restart. Complete games are verified from atomic checkpoints.

```powershell
$study = 'research/experiments/E303-beginner-evidence'
node "$study/collect.mjs" status
node "$study/collect.mjs" pause
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE -eq 0) { node "$study/collect.mjs" resume }
```

Preserve `research/runs/E303/search/` and the D019 caches and
earlier dependencies listed in [the dataset](../../datasets/D019-beginner-evidence/README.md).
Admission and provenance checks repeat on resume. Never overwrite
a finished inventory. After completion use the clean scoring replay.
