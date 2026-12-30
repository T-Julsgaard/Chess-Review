# E310 · Switching engines changes the peer comparison most

2026-12-30 · Reproduced development audit. **Hold the default change.**
[Plan](plan.md) · [Results](results.json) · [Run](train.json) · [Clean replay](replay.json) · [Migration checks](../../../docs/benchmarks/2026-12-30-engine-retirement/MIGRATION.md)

## What changes below 2500?

On the same 1,275 games, 2,549 eligible player performances used peers
in both builds. A side is one player's game. The two sides can be related.
All percentages below describe this development panel.

| Difference after switching from 18 to 19 Lite | Use recorded rating | Moves only on the same sides |
|---|---:|---:|
| Average absolute shift | 202.3 | 86.5 |
| Median absolute shift | 150 | 50 |
| 90th percentile | 400 | 200 |
| At least 100 | 1,967 | 1,241 |
| At least 300 | 695 (27.3%) | 54 (2.1%) |
| At least 500 | 156 | 1 |
| Crossed strictly from above to below the rounded account or vice versa | 593 | 110 |

The small [browser pilot](../../../docs/benchmarks/2026-12-30-engine-retirement/README.md)
showed increases. In this larger panel the peer estimate rose on 1,002 sides,
fell on 1,348 and stayed unchanged on 199. The average signed change was
−30.2 points. No side below 2500 switched methods. Neither did the three
sides at 2500 or above in this panel, too few to study high-rating fallbacks.
Same rounded band as the recorded rating rose from 138 (5.4%) to 215 (8.4%).
An equal band does not imply a frozen display.

### Separate the causes

The displayed accuracy changed by 2.93 percentage points on average in
absolute terms and by at least five on 434 sides. Holding the existing
18 peer calculation fixed while substituting the 19 accuracy left **158**
shifts of at least 300 points and a mean absolute shift of 105.0. Comparing
that intermediate result with the actual 19 peer calculation produced
609 shifts of at least 300 and a mean absolute shift of 193.1.

These are two steps along one diagnostic path. The second step changes both
the quality statistic and the reference population. Individual changes
may cancel or compound. Counts and absolute effects cannot be added or
assigned to one cause. Reusing the 18 calibration would reduce churn
on this panel but provides no independent evidence of correctness.

| Recorded band | Peer sides | Shift ≥300 | Mean absolute accuracy gap | Moves only sides, larger panel | Mean absolute error 18 → 19 |
|---|---:|---:|---:|---:|---:|
| Below 800 | 34 | 12 | 3.88 | 106 | 463.3 → 452.5 |
| 800–999 | 123 | 38 | 3.26 | 357 | 443.4 → 452.4 |
| 1000–1399 | 635 | 178 | 3.12 | 1,812 | 324.4 → 321.6 |
| 1400–1799 | 965 | 286 | 3.00 | 2,926 | 240.9 → 238.1 |
| 1800–2499 | 792 | 181 | 2.61 | 2,276 | 277.6 → 279.5 |

## Estimating strength without the account rating

Across all 3,750 games, 7,477 sides below 2500 were available in 3,744 games.
Mean absolute error of displayed Moves only estimates against the unrounded
pregame Lichess blitz rating went from **285.1 to 284.2**. There were 3,059
improvements, 2,998 regressions and 1,420 ties in absolute error. Of 3,580
sides already estimated too low, 1,254 fell further. This is a risk for
individuals even with similar overall errors. The below-800 group is small
and its direction disagrees with [E303](../E303-beginner-evidence/RESULT.md),
which used a different sample and unrounded model predictions. No beginner
improvement is established.

| Below 2500 | Peer differences ≥300 | Moves only error 18 → 19 |
|---|---:|---:|
| Train | 486 / 1,876 | 284.7 → 284.9 |
| Validation | 209 / 673 | 286.5 → 281.9 |

## Verification and next action

No new searches or fitting. [D004](../../datasets/D004-rating-prefix/README.md)
provided 1,276 development games with all three protocols and 3,750 with
both fixed-node protocols, including those 1,276. Tested all eligible sides
within each role. Loaded only train and validation scoring files. The 675
held-out depth games stayed closed. Published E282 counts for 676 validation
sides were identical. The plan and code were frozen at `28bc1c2c`. Both
runs returned the same input bindings, admission receipt and aggregate
SHA-256 `7f7b57d63616cbc6e59e1b5141d3b679c9a6ddd56bfdcc67f24e0029ee103cb2`.

Run D001 D002 train preflight in the pinned source root before the main
command in [train.json](train.json). [Replay](replay.ps1) repeats preflight
and synthetic tests and runs in a fresh committed export. Both ran with one
Node process apiece, about 180 and 181 seconds respectively. Each retained
under 100 KiB of run data (receipt, summary and results) excluding the export.
Local run IDs are `train-1798670016091` and `replay-1798670047807` under
`research/runs/E310` and its verification export respectively.

**Next experiment** — compare the shipped SF19 peer measure and a separately
calibrated SF19 accuracy-based measure on blinded paired performances.
Include already-lost endings, exceptional play, ordinary controls and
beginners. Predefine reviewer agreement and non-regression checks before
opening new labels. Use recorded ratings only for the separate strength
task. Do not select by closeness to 18. No promotion or invitation authorized.
