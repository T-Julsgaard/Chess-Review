# E423 · Joint upward adjustments overcorrect at 1000–1399

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Permission](train-receipt.json)

**Reject the joint rule.** Compared with the earlier weighted history
decision, the primary timed model reduced further cuts relative to the
three-game mean from 1,771 to 528. Against the rank estimate they only
fell from 200 to 196. It missed the second beginner requirement and
lost accuracy at 1000–1399. The overall mean hides these failures.

## What changed?

B averages the three E315 forecasts. R is the E414 rank forecast.
S keeps R or chooses the lower E321 history estimate H according to
[E418](../E418-switch-benefit/RESULT.md). Each new arm can stay at
S or move a quarter, half, three quarters or all the way toward the
higher of B and R. It predicts the benefit for each action from inner
held estimates. The weighted fit also rewards recovering low estimates
and increases representation of less common bands.

Gains are points saved in mean absolute display error over B on the
same 10,000 general June histories. Positive is better. The target is
the exact blitz rating before game three. The first two thresholds
are 87.63 and 67.47.

| Timed policy | Below 800 | 800–999 | 1000–1399 | 1400–1799 | 1800–1999 | Overall |
|---|---:|---:|---:|---:|---:|---:|
| Keep S | 146.70 | 71.23 | 5.45 | 8.38 | 7.76 | 10.97 |
| Always take higher reference | −19.84 | −20.33 | −13.40 | 16.60 | 29.18 | 9.68 |
| Natural fit | 90.35 | 52.07 | 4.95 | 10.02 | 24.30 | 14.79 |
| Weighted fit | 134.00 | 63.28 | −1.58 | 10.39 | 27.64 | 14.31 |

The weighted fit gained 3.34 [2.67, 4.02] overall against S, but
lost 7.03 [5.90, 8.11] at 1000–1399. That band's gain vs B was
−1.58 [−4.39, 1.15] and vs R was −13.38 [−15.09, −11.76].
At 1400–1799 the gain vs R was −0.01 [−1.18, 1.25]. The intervals
use 5,000 paired fixed-mix draws conditional on the fitted forecasts.

Before rounding, weighted gains against B were 137.12, 64.73, −1.11
and 9.90 in the first four groups. The 800–999 requirement was 68.73.
Plain weighted displayed gains were 134.79, 55.91, −6.60 and 7.35.
Plain natural gains were 88.76, 40.16, 1.02 and 7.34. No learned arm
cleared the average, individual or support requirements.

## Did the same players recover?

Among people whose display error at S exceeded that at R, recovery
means returning to R's error or better. The last column counts other
players originally as good as R or better who now fare worse than R.

| Timed arm and band | Initially worse than R | Any improvement | Recovered | Newly worse than R |
|---|---:|---:|---:|---:|
| Weighted 1000–1399 | 220 | 91 | 14 | 450 |
| Weighted 1400–1799 | 57 | 23 | 1 | 520 |
| Natural 1000–1399 | 220 | 171 | 50 | 300 |
| Natural 1400–1799 | 57 | 33 | 4 | 416 |

At 1000–1399 the weighted fit saved 2.44 points per player on the
originally harmed group and lost 9.46 elsewhere, both measured across
the full band. Of 596 raised displays, 470 worsened relative to S.
At 1400–1799 it saved 0.38 on the original group and 1.63 elsewhere.
Against B it fully repaired 33 of 992 and 614 of 1,356 respectively.

Across all bands, 1,085 of 2,694 weighted upward changes increased
error from S. Of those, 232 increased it by at least 100. Another
356 reduced error by at least 100. It left 820 further raw cuts versus
B and 198 versus R. The natural arm left 761 and 181 display cuts
respectively. Always taking the higher reference eliminated low cuts,
while making 844 displays at least 100 points worse than S.

## Verification and next action

Two clean exports of `392c20c8` reproduced the previous decisions and
reports through E422. The new fits, held estimates, receipts and
reports matched. All 226 related tests, source verification and
packaged engine checks passed. Times were 151.65 and 153.10 seconds
on one logical CPU. Four JSON files total 316,912 bytes. The two
834,369-byte held caches remain under ignored storage at
`research/runs/E423/d634764cab4945f598979ca0140e547e`.
[Rerun](plan.md#reproduction) with the E410 timing cache.
Only 63 players were below 800. No July use, new engine searches
or production changes.

Use the held decisions to separate lifts on unchanged R from lifts
on H and isolate the cost of going beyond R. Check whether any
combination of these stages could preserve both beginner gains and
both intermediate means before training further models.
