# E446 · The rating blend rarely changes which game ranks higher

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Receipt](train-receipt.json)

**Do not advance the blend as a better performance ranking.** The
small 800–999 advantage among pooled low games in [E445](../E445-contested-order/RESULT.md)
did not consistently predict better ordering of the same player's
games. The primary comparison passed both intermediate point checks
but fell far short of 20 changed orders per general beginner sample.
No new flag or rating policy was implemented.

## Same player, same pair

The legal tactical audit picks two of the player's three games before
looking at scores. The original maximum percentile and the E440
pregame blend use identical coverage. For this diagnostic only we
extend the continuous blend to all supported games. Original agreement
credits half for ties. Changes are percentage points with conditional
95% intervals where available. Fixes and losses are relative to the
proxy. No change involved a tie in this primary comparison.

| Sample | Rating | Scorable / judged | Original agreement | Fixed errors / introduced errors | Updated change |
|---|---|---:|---:|---:|---:|
| Calibration | Below 800 | 14 / 38 | 42.86% | 0 / 0 | 0 |
| General fit | Below 800 | 21 / 48 | 52.38% | 1 / 0 | +4.76 |
| Supplement | Below 800 | 29 / 61 | 58.62% | 1 / 0 | +3.45 |
| Calibration | 800–999 | 143 / 232 | 62.24% | 1 / 1 | 0 [−2.10, +2.10] |
| General fit | 800–999 | 155 / 255 | 69.68% | 5 / 1 | +2.58 [0, +5.81] |
| Supplement | 800–999 | 155 / 260 | 67.10% | 1 / 1 | 0 [−1.94, +1.94] |
| Calibration | 1000–1399 | 325 / 459 | 64.31% | 1 / 0 | +0.31 [0, +0.92] |
| General fit | 1000–1399 | 1,287 / 1,759 | 67.29% | 1 / 0 | +0.08 [0, +0.23] |
| Calibration | 1400–1799 | 285 / 349 | 64.56% | 0 / 0 | 0 |
| General fit | 1400–1799 | 1,649 / 2,037 | 65.62% | 0 / 0 | 0 |

## Why the orders changed

At 800–999 all ten changed orders across the three samples were
cases where the two original percentile scales preferred different
games. The updated and first-rating blends earned identical total
credit within each sample. Updating the recorded rating added **zero
net credit**. For 1000–1399 it added one net correct order in calibration
and zero in general fit. The small effects do not justify adding a
rating-dependent switch.

With at least one original low, the 800–999 blend changed 0/57,
1/60 and 0/41 complete orders, respectively. The one change worsened
the order. Even the exceptional subsets showed no changes among 24,
31 and 37 complete pairs. As an exploratory alternative, averaging
the original scales gained 0.70, 1.29 and 0.65 points overall at
800–999, with all limits crossing zero. It lost 1.40 points in
1400–1799 calibration and 0.31 in 1000–1399 general fit.

## Verification and next action

Two clean exports of `ee8cf1b5` reproduced E444 and E445 and gave
identical results, receipts and normalized records. Seven synthetic
tests passed per run. Times were 49.72 and 50.15 seconds on one logical
CPU. Four JSON files total 191,633 bytes. [Rerun](plan.md#verification)
from E441 and E443. The 5,000 draws resample eligible players within
band and sample, conditional on support. No independent tests, new
searches, downloads or production changes.

At 800–999, 89 of 232, 100 of 255 and 105 of 260 judged pairs lost
at least one score. Below 800 more than half did. Establish which
side lacks evidence, how often the game is too short and whether
the omitted pairs differ in tactical severity before drawing conclusions
about all players. Retain the option of withholding a rating when
there is too little evidence.
