# E428 · More beginner examples did not improve the rank model consistently

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Receipt](train-receipt.json)

**Keep the earlier models as research controls.** Including additional
beginner histories in rank training at the original population mix
increased the final timed estimate's mean absolute error from 174.22
to 174.29 points. The change below 800 was uncertain. At 800–999
the average error increased by 1.86 points. None of the training
designs met the improvement and safety requirements.

## What changed

The [earlier switch](../E418-switch-benefit/RESULT.md) starts at
the [rank estimate](../E414-single-player-rank/RESULT.md) and can
choose a lower history estimate. We changed how the rank estimate
was trained. We refit the switch using the same general players and
each model's predictions for players excluded from its training.

Of the 445 extra histories selected by starting rating, 74 of 76
below 800 and 364 of 369 at 800–999 had usable timing data. Both rank
models used the same supported histories. This more than doubled the
eligible beginner pool from 416 to 854. The other seven failed the
clock gain check. The original 10,000 general histories had 9,923
usable clocks. The remaining 77 used the plain fallback for evaluation.
Training strata use starting rating. Evaluation uses the rating just
before game three, so the band counts can differ.

In each training fold, the primary comparison preserved the original
weight in each of the three starting strata. It kept the reference
distribution for percentile labels and the rating conversion fixed to
the original players. All designs used the same general players for
evaluation. No supplemental player contributed to the evaluation.

## Primary comparison

Points saved in mean absolute error against the corresponding original
timed model. Positive means closer to the target. Displayed estimates
are rounded to 50 points. The intervals use 5,000 paired player draws
at the observed band mix, conditional on the fitted predictions.

| Rating | Players | Rank, displayed | Final, displayed [95% limits] | Final, unrounded | Better / worse displays |
|---|---:|---:|---:|---:|---:|
| Below 800 | 63 | −2.38 | +0.79 [−7.94, +11.11] | +1.19 | 2 / 3 |
| 800–999 | 363 | −0.28 | −1.86 [−3.51, −0.48] | −1.11 | 2 / 10 |
| 1000–1399 | 2,902 | −0.08 | −0.02 [−0.57, +0.51] | 0.00 | 66 / 67 |
| 1400–1799 | 4,118 | +0.08 | +0.08 [−0.23, +0.40] | +0.01 | 93 / 85 |
| All | 10,000 | −0.04 | −0.06 [−0.30, +0.18] | −0.03 | 212 / 220 |

Of the 433 changed displays, one had equal absolute error. Nine
improved by at least 100 points and twelve worsened by at least 100.
The new model lowered 112 displays that the original switch already
placed at or below the exact rating, including 60 at 1000–1799.
Twelve cuts started at the rounded target. Those counts can overlap.

## Separating examples from weight

Displayed points saved by the final model against B, the mean of the
three E315 forecasts. Expanded gives everyone unit weight. Reweighted
gives only the original players the same total weight in each stratum
as expanded. Full results include raw scores and both rank models.

| Training | Below 800 | 800–999 | 1000–1399 | 1400–1799 | All | Further cuts vs original rank |
|---|---:|---:|---:|---:|---:|---:|
| Timed original | 146.70 | 71.23 | 5.45 | 8.38 | 10.97 | 200 |
| Timed fixed mix | 147.49 | 69.38 | 5.43 | 8.47 | 10.91 | 308 |
| Timed expanded | 142.73 | 69.79 | 5.72 | 8.43 | 10.93 | 388 |
| Timed reweighted | 149.87 | 70.48 | 5.63 | 8.35 | 10.86 | 361 |
| Plain original | 157.02 | 64.70 | 1.01 | 4.54 | 7.61 | 224 |
| Plain fixed mix | 156.22 | 65.60 | 1.48 | 4.78 | 7.93 | 324 |
| Plain expanded | 151.46 | 62.44 | 1.14 | 4.74 | 7.73 | 418 |
| Plain reweighted | 154.63 | 62.96 | 0.93 | 4.60 | 7.57 | 378 |

At the expanded weight, adding players saved −7.14 [−24.60, +7.94]
and −0.69 [−3.31, +1.93] points for the two timed beginner bands.
Neither comparison shows a reliable gain. The timed fixed mix still
cleared the mean targets against B, but gave up 6.38 and 1.93 points
in the intermediate bands against the original timed rank estimate.
Only 63 evaluation players were below 800, short of the required 100.
These exploratory June comparisons share training folds and the same
evaluation sample as earlier studies. The intervals exclude training
variation and do not adjust for multiple comparisons.

## Verification and next action

Two clean exports of `f71f9148` reproduced the earlier controls
and gave identical result, receipt and cache hashes. Five synthetic
tests passed in each export, including outer fold label isolation.
Runs took 272.92 and 276.21 seconds on one logical CPU. Four JSON
records total 1,071,774 bytes. Each run also wrote a 2,450,655-byte
prediction cache and a 33,026-byte supplemental timing cache under
ignored `research/runs/E428/b78b6498c9c7484eae51c6afb1d111b2`.
See [reproduction](plan.md#reproduction). No new engine searches,
July evaluation, downloads or production changes.

Stop varying the beginner mix in rank training. The switch is a
separate decision with fewer eligible examples. A distinct test can
hold the original rank model fixed and measure whether supplemental
players improve decisions about when to lower an estimate. Check
opportunity counts and the balance of helpful and harmful decisions
before spending more time fitting models.
