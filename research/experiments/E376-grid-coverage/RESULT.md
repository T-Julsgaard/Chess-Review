# E376 · Coverage fits the display but costs intermediates

2027-01-01 · [Protocol](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Fits](models.json.gz)

**Keep the ranges out of the extension.** Every measured group
met 85% coverage and the 800-point width limit. Every player got
a range. Below 800 we still have only 45 people, short of the
100 required. Both intermediate bands lost on interval cost
against the unpenalized control and E357. The point estimate B
did not change for anyone. This does not resolve beginner
overestimation of the point value.

## What changed when we protected each band?

Predict two endpoints on the 50-point grid from the three-game
direct average B and the history estimate H. Both arms include
B, use the same 50 cells and draw from the same 136 possible
offsets. The control minimizes mean interval cost on 10,000 general
training histories. The protected fit adds a penalty when a band's
miss rate exceeds 10% in training. The 445 additional training
beginners enter only those band rates. No player's starting rating
is used to pick a range at prediction time.

Coverage is the share of recorded ratings inside the proposed range
on 2,317 other June histories. Counts describe sampled people.
Coverage and mean width restore the natural June mix. The below and
above misses count actual ratings outside the respective endpoints.

| Starting rating | Players | Control coverage | Protected coverage | Misses below / above | Mean width control → protected |
| --- | ---: | ---: | ---: | ---: | ---: |
| General | 2,317 | 90.3% | 91.0% | 124 / 97 | 714 → 764 |
| Below 800 | 45 | 26.7% | 91.1% | 4 / 0 | 668 → 799 |
| 800–999 | 322 | 64.9% | 86.3% | 44 / 0 | 690 → 792 |
| 1000–1399 | 750 | 91.7% | 90.8% | 64 / 5 | 715 → 775 |
| 1400–1799 | 750 | 95.3% | 92.1% | 12 / 47 | 723 → 760 |
| 1800–1999 | 266 | 93.2% | 93.2% | 0 / 18 | 713 → 761 |
| 2000–2499 | 184 | 75.5% | 85.3% | 0 / 27 | 686 → 742 |

With perfect knowledge of each rating all 2,317 could fit within
an 800-point range containing B. No observed miss was mathematically
forced by keeping B. That hindsight calculation supplies no rule for
locating the range. Among 355 beginners with displayed B at least
1000, coverage rose from 60.3% to 86.5%. All 48 remaining misses
were on the low side.

## Does the additional coverage justify the width?

Compare at the same outward endpoints, charging one unit per point
of width plus 20 times distance outside. Positive gains favor the
protected fit. Brackets give conditional 95% paired player limits
from 5,000 fixed-mix draws. These are cost units, not Elo gains.

| Group | Gain vs control | Gain vs E357 disagreement |
| --- | ---: | ---: |
| Below 800 | 1,082.67 [734.67, 1,462.67] | 680.89 [392.22, 984.89] |
| 800–999 | 148.08 [80.47, 218.82] | 7.95 [−49.72, 67.33] |
| 1000–1399 | −79.03 [−92.43, −68.12] | −74.08 [−96.43, −53.43] |
| 1400–1799 | −103.39 [−128.29, −80.40] | −103.32 [−135.12, −73.23] |
| Below 2000 | −69.03 [−81.63, −56.95] | −82.39 [−101.35, −65.39] |

The fit beat E374 inversion below 2000 by 99.48 [81.10, 118.81].
It beat pooled H there by 56.66 but lost 19.35 at 1000–1399.
E357 and E374 used other June calibration folds. The control
here isolates the penalty. Do not select among controls on these
results. The cost and coverage tradeoff can differ on other data.

## Verification

Two one-CPU exports at `4abb1972` took 29.48 and 28.69 seconds.
[Admission checks](admission.md) excluded previous training players
and opponents by registered ID and reconstructed both input forecasts
and all earlier range tables. All nine synthetic tests passed. The fit converged
after seven sweeps including the last with no change. Both runs
matched receipts, inputs, model bytes (`545fe086`) and aggregate
digest (`9ce227f8`). The June panel has been used repeatedly.
No fresh validation, engine search, production change or support
claim below 800.
