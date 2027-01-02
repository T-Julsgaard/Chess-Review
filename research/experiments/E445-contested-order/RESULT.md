# E445 · Filtering for contested decisions lost useful feedback

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Receipt](train-receipt.json)

**Reject the contested mean.** In both general 800–999 comparisons
and the additional beginners, the mean joint loss over contested
decisions selected fewer tactically worse games than either the
original ordering or the same loss averaged over all decisions.
Ranking performance also fell in both intermediate bands.

## Equal volume

Each cell counts low flags on the worse game in a within-player pair
selected by the legal tactical audit. Cases with fewer than five
contested decisions kept their E440 status in all orders. Base uses
the original E377 ranking, blend uses E440. The last two columns use
the same joint loss, changing which decisions enter its mean.

| Sample | Rating | Flags | Base | Blend | All decisions | Contested |
|---|---|---:|---:|---:|---:|---:|
| Calibration | Below 800 | 6 | 3 | 3 | 3 | 2 |
| General fit | Below 800 | 11 | 6 | 6 | 6 | 4 |
| Supplement | Below 800 | 10 | 6 | 5 | 6 | 6 |
| Calibration | 800–999 | 25 | 22 | 22 | 19 | 16 |
| General fit | 800–999 | 32 | 27 | 27 | 23 | 20 |
| Supplement | 800–999 | 20 | 16 | 16 | 14 | 11 |
| Calibration | 1000–1399 | 104 | 74 | 74 | 74 | 72 |
| General fit | 1000–1399 | 371 | 272 | 273 | 275 | 265 |
| Calibration | 1400–1799 | 56 | 42 | 42 | 42 | 42 |
| General fit | 1400–1799 | 259 | 194 | 194 | 194 | 194 |

In that 800–999 sample order the candidate lost 24.00 [−42.86, 0],
21.88 [−40.00, −5.36] and 25.00 [−53.33, +4.00] useful flags per
100 relative to base (signed intervals). Among the 82, 85 and 68
original lows, only one calibration case lacked five contested
decisions. Exceptional subsets had just 2, 8 and 5 flags, with
2, 6 and 3 useful under the candidate vs 2, 8 and 5 under base.
At 1400–1799 every judged low was retained, so there was no room
to improve at this volume.

## Did the order change away from the cutoff?

AUC measures how often a randomly selected worse game ranks ahead
of a cleaner one among the original lows, allowing half credit for
ties. These comparisons usually cross players and are correlated.

| 800–999 eligible | Base | Blend | All decisions | Contested | Blend minus base, points |
|---|---:|---:|---:|---:|---:|
| Calibration | 64.56% | 67.25% | 59.77% | 46.56% | +2.70 [−0.21, +6.28] |
| General fit | 65.67% | 67.98% | 56.96% | 43.17% | +2.31 [−1.21, +5.64] |
| Supplement | 64.88% | 66.94% | 54.76% | 52.66% | +2.06 [−1.09, +5.21] |

The contested mean lost 17.99 and 22.51 AUC points in the general
800–999 comparisons. At 1000–1399 it lost 7.00 and 8.83 points,
at 1400–1799 it lost 3.83 and 0.14. The blend's small 800–999
advantage is exploratory. Every interval includes zero for that
comparison. There were only 7, 6 and 5 same-player comparisons
among 1,484, 1,624 and 1,092 eligible cross-products, respectively.
The tactical labels give relative evidence about a player's games.
They do not establish absolute ordering between players or actual
rating accuracy. Results are conditional on fixed references and
use 5,000 paired whole-player draws within each starting band.

## Verification and next action

Two clean exports of `51af641a` reproduced E444 and produced identical
results, receipts and normalized records. Seven tests passed in each.
Times were 43.53 and 43.67 seconds on one logical CPU. Four JSON files
total 130,662 bytes. [Rerun](plan.md#verification) from E441 and E443.
No engine work, downloads, independent tests or production changes.

Before investigating another cutoff, check the E440 ordering against
the original within the same player's judged pair. Expand beyond pairs
where both games received lows, preserving coverage and tracking how
often the ordering actually changes. Separate the effects of updating
the rating between games and using a different reference distribution.
