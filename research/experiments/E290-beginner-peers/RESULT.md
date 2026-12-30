# E290 · Beginner estimation and peer support

2026-12-30 · Reproduced · **Keep both changes out of production.**

The beginner database grew from **364 to 924** performances. Below
800 the cutoff distance for local peers fell 63%. The evidence for a
more accurate distribution remains inconclusive. The moves-only
screen rejected all changes, including ones with very small gains
for beginners that hide losses for players at 1000–1399.

[Finding](../../findings/F034-beginner-peers.md) · [Results](results.json) · [Plan](plan.md) · [Search costs and data](../../datasets/D011-beginner-peers/README.md)

## Moves only

The [development run](develop.json) and [clean replay](develop-replay.json)
agreed on all [240 settings per engine](alternatives.json.gz). These
are screening results, separate from the test. Positive gains mean
less mean absolute error (MAE) against recorded rating. All values
are rating points relative to E284.

| Development comparison | <800 | 800–999 | 1000–1799 | 1000–1399 | 1400–1799 | 1800+ | D004 overall |
|---|---:|---:|---:|---:|---:|---:|---:|
| SF19, greatest beginner gain | +26.82 | −3.04 | −6.76 | −12.92 | −3.33 | −0.13 | −4.56 |
| SF18, greatest beginner gain | +28.18 | −2.04 | −6.84 | −12.74 | −3.54 | −0.12 | −4.58 |
| SF19, best without pooled intermediate loss | +3.24 | −10.33 | +0.94 | −8.35 | +6.13 | −5.25 | −1.58 |
| SF18, best without pooled intermediate loss | +3.93 | −11.32 | +0.53 | −9.16 | +5.94 | −5.54 | −2.01 |

Only 11 SF19 and 12 SF18 settings improved below 800. Just two per
build also avoided pooled intermediate loss. Neither build had a
single setting with the planned four-point intermediate margin and
a beginner gain. The 1000–1399 losses persist even when pooled
intermediate MAE looks good. Relaxing the four-point margin would
still leave material subgroup harm. No setting reached 30 points
below 800 even in development. Keep the fallback. No selection on
D011 and no estimate of the rejected settings' test effects.

![Intermediate and beginner error reductions for all settings](tradeoffs.svg)

### Fresh test

All 800 sides scored. E284 is the selected research fallback. The
four MAE gains and adjusted intervals for below 800 and 1000–1799
on both engines are exactly 0 [0, 0] by construction. The comparison
cannot show that a new correction is safe. Below-800 bias and
clock-hidden improvement requirements also failed. The table gives
MAE against recorded rating except for E284 bias (estimate minus
rating) and E284 misses over 300 points. Hidden removes clocks.
E289+ is the earlier augmented correction, for diagnosis only.

| SF | Band | Games / sides | Shipped | E284 | Bias | Hidden | E289+ | Miss >300 |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 19 | <800 | 80 / 122 | 487.0 | 294.7 | 284.2 | 330.9 | 232.2 | 43.4% |
| 19 | 800–999 | 105 / 144 | 429.1 | 309.8 | 275.5 | 323.3 | 285.0 | 49.3% |
| 19 | 1000–1799 | 239 / 444 | 281.1 | 215.3 | 70.0 | 213.6 | 227.8 | 27.0% |
| 19 | 1000–1399 | 127 / 213 | 341.1 | 240.4 | 188.1 | 241.5 | 245.4 | 35.7% |
| 19 | 1400–1799 | 125 / 231 | 225.7 | 192.2 | -38.9 | 187.8 | 211.6 | 19.0% |
| 19 | 1800–2499 | 48 / 90 | 248.2 | 217.2 | -143.8 | 214.5 | 219.1 | 31.1% |
| 19 | Ordinary | 160 / 320 | 288.4 | 224.0 | -11.8 | 220.9 | 232.8 | 28.4% |
| 18 | <800 | 80 / 122 | 482.7 | 292.0 | 274.9 | 324.8 | 229.8 | 41.0% |
| 18 | 800–999 | 105 / 144 | 420.1 | 302.4 | 262.7 | 312.9 | 280.6 | 45.1% |
| 18 | 1000–1799 | 239 / 444 | 284.4 | 218.4 | 68.5 | 214.8 | 231.1 | 26.4% |
| 18 | 1000–1399 | 127 / 213 | 340.9 | 247.3 | 182.7 | 244.8 | 252.9 | 33.3% |
| 18 | 1400–1799 | 125 / 231 | 232.2 | 191.7 | -36.7 | 187.1 | 210.9 | 19.9% |
| 18 | 1800–2499 | 48 / 90 | 236.4 | 217.0 | -151.9 | 215.3 | 218.9 | 28.9% |
| 18 | Ordinary | 160 / 320 | 283.8 | 223.6 | -17.7 | 221.8 | 234.4 | 28.4% |

Five intermediate sides lacked complete board timing, one in the
ordinary sample. This is too little evidence for natural clock
missingness. Hiding clocks tests a separate condition. For both
builds 2 of 444 intermediate sides received E284 estimates below
800. The E289+ correction again helped below 800 but added about
12.5 points of intermediate error. The largest beginner bias persists
even though E284 beats shipped MAE. These labels measure prediction
of historical rating. A great game by a beginner can legitimately
be rated highly for performance.

## With rating

[Database](expanded.json.gz) has 6,242 paired rows. Below 800 grew
from 85 to 348. At 800–999 it grew from 279 to 576. Of 600 D010
sides, 40 were at least 1000 and correctly excluded. On D011, 147
games supplied 266 sides below 1000. All had support. For the other
534, old and expanded ranks, support and CRPS were identical on both
engines. Every old rank and cutoff was checked against E289.

| SF | Band | CRPS, local → expanded | Gain | Top fifth | Bottom fifth |
|---|---|---:|---:|---:|---:|
| 19 | <800 | 2.0829 → 2.0361 | 2.25% | 14.8% → 16.4% | 27.0% → 19.7% |
| 19 | 800–999 | 1.7929 → 1.7737 | 1.07% | 18.1% → 20.8% | 21.5% → 15.3% |
| 19 | <1000 | 1.9259 → 1.8940 | 1.65% | 16.5% → 18.8% | 24.1% → 17.3% |
| 18 | <800 | 1.8598 → 1.8206 | 2.11% | 13.1% → 17.2% | 27.9% → 20.5% |
| 18 | 800–999 | 1.6348 → 1.6152 | 1.19% | 20.1% → 25.7% | 21.5% → 16.0% |
| 18 | <1000 | 1.7380 → 1.7094 | 1.64% | 16.9% → 21.8% | 24.4% → 18.0% |

Below 1000 the adjusted intervals on absolute CRPS gain are **+0.0319
[−0.0462, +0.1236]** for SF19 and **+0.0285 [−0.0443, +0.1132]**
for SF18. Point gains exceed 1%. Both intervals include harm, so
neither primary test passes. The other peer checks passed. Mean
radius below 800 fell from 193.8 to 71.4 points, the 90th percentile
from 311 to 149. At 800–999 mean radius fell from 66.3 to 36.1.

The sum of absolute deviations from 20% in each tail below 1000 went
from 7.52 to 3.91 percentage points on SF19 and 7.52 to 3.76 on SF18.
But at 800–999 alone it rose from 3.47 to 5.56 and 1.67 to 9.72.
The expanded peer sample was selected by lower rating, so it may
overrepresent stronger opponents for some players. Inspect this
before adding more games using the same design. Below 1000 E288
Gaussian errors were 9.40 and 10.90 points. Shipped SF19 had 1.88
points with full coverage on its own quality metric. Tail balance
alone cannot validate an exceptional game or a performance Elo.

## Design and verification

[Plan](plan.md) fixed in `a276c58c`. [D011](../../datasets/D011-beginner-peers/README.md)
registered in `1b808f29`. Both sides of each game stay together. For
each rating band count all matching individual players in the full
panel, including ordinary games. Ordinary is also reported separately.
Enriched groups are selected by the lower rating. They cannot establish
the mix of extension users. These are Lichess blitz ratings, June–August
2026, from the existing 60 approved frames. No new acquisition, bots,
cross-platform conversion or independent human performance labels.

- [Board features](board.mjs) frozen in `674a271a`. [Fit](train.json)
  on 12,000 D006 plus 1,400 D010 training games, 26,800 sides, 1,456
  below 800, 13,712 at 1000–1799 and 26,557 with usable clocks.
  The plain and timed models took 358 seconds together. The 300-game
  D010 reference fold was excluded. Use E289's original detector only
  in the new blend. Its augmented detector had seen this fold.
- [Selection](candidate.mjs) frozen in `5f28b037`. Each build has 240
  choices including no change. Mix E284 with the new board prediction,
  optionally shrink towards 1450 or shift the center. Only deduct extra
  points when both estimates are low and the original detector agrees.
  Clock effects stay within 100. A candidate must improve intermediate
  MAE by ≥4, avoid worsening ordinary and 800–999 MAE and clear the
  remaining bias, sub-band, false-low and clock checks in code. Choose
  greatest positive below-800 gain among survivors, else keep E284.
  The development sample uses 900 D004 validation games and the 300
  reserved D010 games. Only D004 contributes to the intermediate,
  upper and ordinary development checks.
- [Comparison](metrics.mjs) frozen in `c7b17083`. Gains are paired
  reductions. Use 10,000 whole-game bootstrap replicates, seed 290,
  keeping the ratio of sums when only one side qualifies. Intervals
  use a two-sided Bonferroni adjustment for six comparisons. The
  builds share games. Agreement between them does not double the sample.
  A secondary band with fewer than 40 games is unresolved.
- [Peer estimator](peers.mjs) uses each build's own negative mean
  two-curve loss. Include ties at the 180th closest side. Mix the
  distributions before computing midrank and CRPS, a measure of how
  well the predicted distribution fits observed quality. Lower is
  better. The expanded weight is 1 through 900, then declines linearly
  to 0 at 1000. Radius is the weighted mean of the two cutoff distances.
  At 1000+ the entire old local distribution is reused. This identity
  applies to E289 local. Shipped SF19 and E288 are descriptive controls.
  Shipped SF18 uses a different depth protocol and cannot be tested
  with fixed-node scores.

## Reproduction

[Model](model.json.gz) frozen in `9917ad52` and reproduced in
[clean training](train-replay.json). [Reference observations](../../datasets/D011-beginner-peers/reference-scores.json)
`1da8ebc6`, frozen [settings and database](develop.json) `463710ed`,
[test observations](../../datasets/D011-beginner-peers/test-scores.json)
`3fb54edb`. [Study run](test.json) and [clean replay](replay.json).
All comparisons use the existing guarded D006 cache and snapshot.
No repeated engine searches. From the repository root in PowerShell

```powershell
$dir = 'research/experiments/E290-beginner-peers'
& "./$dir/replay.ps1" -Task train
& "./$dir/replay.ps1" -Task develop
& "./$dir/replay.ps1" -Task study
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose train
if ($LASTEXITCODE -eq 0) { node "$dir/tradeoffs.mjs" verify }
```

Check the model, alternatives, expanded database and results SHA-256
against the linked run records. Local receipts and checkpoints are
under `research/runs/E290/`. The prior isolated checkout and branch
were absent. Research files only, on local main. No jobs remain active.

## Next decision

Keep both existing controls. On development data first, estimate
the probability of an error in each direction and the expected
absolute error change from a correction. Fit with out-of-fold
predictions. Screen 1000–1399 and 1400–1799 separately before
spending more engine time. For peers, balance sampling by the
individual player's rating and relative opponent strength, check
800–999 tail error explicitly and size the next untouched panel for
the observed small CRPS effect. Do not reuse D011 as confirmation.
Keep [independent review](../E289-beginner-validation/human.md)
separate. No human validation was conducted.
