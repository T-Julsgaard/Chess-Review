# E380 · Extra information helped the upper endpoint more than the lower

2027-01-01 · [Plan](plan.md) · [Aggregate results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**The added features failed the protection checks.** Below 2000, the
combined loss fell by 0.109 from 42.515, about 0.26%. Both beginner
bands lost ground. At 1000–1399, better upper forecasts outweighed
worse lower forecasts. The evidence does not justify using this
feature set for a new display rule.

## What was measured

The control used the three-game mean of E315's direct forecasts (B)
and E321's plain history forecast (H). The candidate added the spread
of the three direct forecasts, the smallest count of contested decisions
in a game and their share across the three games. Both predicted the
5th and 95th percentiles of the first pregame rating minus B. Each
of 10,000 general June training players received one out-of-fold
prediction from each method.

The score adds the two pinball losses. It rewards each endpoint for
getting close to the observed rating and penalizes misses in the wrong
direction more heavily. Positive gain means lower loss. These units
measure forecast quality. A gain of 0.109 cannot be read as a change
in a player's Elo. The study left the endpoints unrounded and did
not impose a display width or move the point estimate.

| First rating | Players | Control loss | Added features | Lower gain | Upper gain | Combined gain and 95% limits |
|---|---:|---:|---:|---:|---:|---:|
| Below 800 | 63 | 125.523 | 125.848 | +0.253 | −0.578 | −0.324 [−1.140, +0.479] |
| 800–999 | 358 | 62.982 | 63.279 | −0.229 | −0.069 | −0.297 [−0.561, −0.033] |
| 1000–1399 | 2,903 | 42.348 | 42.296 | −0.094 | +0.147 | +0.052 [−0.011, +0.115] |
| 1400–1799 | 4,159 | 38.959 | 38.786 | +0.010 | +0.163 | +0.173 [+0.050, +0.296] |
| 1800–1999 | 1,477 | 44.351 | 44.194 | +0.013 | +0.144 | +0.157 [−0.215, +0.538] |
| 2000–2499 | 1,040 | 51.655 | 51.703 | +0.033 | −0.081 | −0.048 [−0.726, +0.680] |
| Below 2000 | 8,960 | 42.515 | 42.406 | −0.031 | +0.140 | +0.109 [+0.019, +0.194] |
| All general | 10,000 | 43.465 | 43.373 | −0.025 | +0.117 | +0.093 [−0.014, +0.196] |

The primary pooled gain cleared zero. Its two components went in
opposite directions. Below 2000 the upper gain was +0.140 [+0.053,
+0.224] and the lower gain was −0.031 [−0.053, −0.010]. At 1000–1399
the lower gain was −0.094 [−0.142, −0.048]. Only the higher of the
two intermediate bands cleared zero on the combined measure. The
inconclusive combined result at 1000–1399 cannot establish safety.

## Why the pooled result is insufficient

The candidate put 5.07% of general players below its lower forecast
and 5.00% above its upper forecast. Yet each method put the lower
endpoint too high for **40 of 63** players below 800. At 800–999
the lower misses fell from 118 to 114 of 358 while the lower loss
increased. Counting misses alone ignores their size and the cost
of placing an endpoint too far from the target. Neither method
produced crossed endpoints.

All required groups cleared the 50-player diagnostic minimum.
With only 63 players below 800, the tail estimates in that band
are still imprecise. The separate targeted sample gave mixed
results. Combined gain was −0.266 [−0.639, +0.133] for 76 additional
players below 800, and +0.024 [−0.137, +0.180] for 369 at 800–999.
Each received one mean forecast across the five fits per arm and
tail. These players contributed nothing to training or the decision.

The 5,000 paired whole-player draws held the band mix and forecasts
fixed. They omit uncertainty from refitting, overlapping training
folds and earlier studies on the same June sample. No June
calibration player entered the analysis. This is a retrospective
Lichess blitz diagnostic. It does not validate strength on fresh
players or measure a single game's performance.

## Convergence and reproduction

All 20 fits converged in 12–24 Newton updates. The largest absolute
gradient was 7.37 × 10⁻⁹ against the 10⁻⁸ limit. The largest observed
difference between smoothed and exact training loss was 0.00190.
Scoring used exact losses. Two clean runs at `8d078eb1` took 28.50
and 28.67 seconds on one logical CPU. The D001 D002 training
receipt, model hashes and result digest `32e1a98eaa407301` matched.
Follow [the replay instructions](plan.md#reproduction) at the
frozen revision. No engine searches or production changes.
