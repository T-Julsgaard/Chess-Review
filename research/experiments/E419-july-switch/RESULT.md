# E419 · Independent players for the June history decision

2027-01-02 · [Plan](plan.md) · [June result](train-results.json) · [Run](train.json) · [Replay](train-replay.json) · [Permission](train-receipt.json)

## June lock

Two clean exports of `1aaf5a0b` reproduced the complete
[E418 June comparison](../E418-switch-benefit/RESULT.md), including
its intermediate losses relative to rank and its failure on individual
protection. The timed arm met the registered mean targets on both
scales. This qualified it for replication only.

Of 10,000 general June histories, 9,923 had usable timing data. Both
arms trained on that support, including 62 players below 800 and 359
at 800–999. The plain decision fit used 3,537 eligible cases and the
timed one used 3,490. Every input rank estimate came from an outer
fold excluded throughout its fit and conversion. The original E414
models stay fixed for July scoring. Missing clocks trigger the plain
fallback.

The four [decision models](models.json.gz) together occupy 23,095
compressed bytes. Result, receipt, forecasts and serialized models
matched on replay. The full training record set occupies 129,514 bytes.
Training took 117.1 and 115.6 seconds on one logical CPU. No July
data entered either export. Use the commit containing this lock for
the test command in the plan.

## July replication

[Results](test-results.json) · [Run](test.json) · [Replay](test-replay.json) · [Permission](test-receipt.json)

**The average gains replicated. Individual protection failed.** The
timed adjustment reduced average error for beginners while giving up
some of the intermediate improvement already available from the
[E414 rank estimate](../E414-single-player-rank/RESULT.md). Keep
the adjustment out of production.

B averages three E315 direct forecasts. R is the E414 rank estimate
with the corresponding timing setting. When the E321 plain history
estimate H displays lower than B and R and its predicted benefit
is positive, replace R with H. Otherwise retain R. All reported
gains are reductions in mean absolute error against the exact blitz
rating before game three. Displays round to 50. The 95% intervals
use 5,000 paired draws at fixed band mix, conditional on the fitted
models.

| Rating | Players | Timed vs B [95% limits] | Timed vs R [95% limits] | Plain vs B | Timed raw vs B |
|---|---:|---:|---:|---:|---:|
| Below 800 | 116 | +162.64 [143.52, 181.60] | +135.05 [119.62, 150.57] | +134.62 | +163.53 |
| 800–999 | 431 | +77.53 [66.80, 88.15] | +61.09 [52.46, 69.72] | +70.27 | +77.69 |
| 1000–1399 | 2,559 | +7.84 [4.39, 11.12] | −9.20 [−11.20, −7.22] | +3.69 | +7.46 |
| 1400–1799 | 3,026 | +6.83 [4.42, 9.12] | −2.56 [−3.39, −1.83] | +3.45 | +7.03 |
| 1800–1999 | 1,039 | +8.47 [4.43, 12.58] | 0.00 [0.00, 0.00] | +3.79 | +9.22 |
| 2000–2499 | 829 | +13.33 [8.93, 17.61] | 0.00 [0.00, 0.00] | +11.76 | +12.24 |
| Under 2000 | 7,171 | +14.20 [12.35, 15.97] | +1.49 [0.50, 2.48] | +9.72 | +14.28 |
| All | 8,000 | +14.11 [12.38, 15.77] | +1.34 [0.45, 2.23] | +9.93 | +14.07 |

The weighted timed and plain arms both cleared the point targets on
both scales. Half of H's display gain was 93.82 below 800 and 67.77
at 800–999. The timed interval includes the second threshold, which
is itself estimated. Neither unweighted control cleared both targets.
Their gains at 800–999 were 50.28 timed and 36.44 plain.

### Who paid for those gains?

The timed arm switched 723 of 3,123 eligible players. Of these
switches, 507 fell outside the earlier [E417 rule](../E417-beginner-routing/RESULT.md).
Those contributed 75.00 and 43.70 points per beginner in the two
bands, and cost 4.66 and 2.02 per intermediate respectively.
Across all players, 316 switches increased error, including 222
by at least 100. Another 299 reduced error by at least 100.
Every one of the 51 switches at 1400–1799 increased error.

| Arm and band | R at or below actual | Lowered further | Share [95% limits] | Extra error across all at risk [95% limits] |
|---|---:|---:|---:|---:|
| Timed 1000–1399 | 459 | 160 | 34.86% [30.72, 39.22] | 58.39 [50.44, 66.45] |
| Timed 1400–1799 | 2,034 | 51 | 2.51% [1.87, 3.20] | 3.81 [2.73, 4.94] |
| Plain 1000–1399 | 477 | 163 | 34.17% [29.98, 38.57] | 58.39 [50.42, 66.88] |
| Plain 1400–1799 | 2,055 | 58 | 2.82% [2.14, 3.55] | 4.33 [3.14, 5.62] |

These denominators include unchanged and ineligible players. The
timed result lowered 212 already-low or equal displays versus R and
1,294 versus B. Before rounding the counts were 211 and 1,869.
It lowered 56 displays that matched the rounded target versus R.
That count overlaps the at-risk group. Neither weighted arm nor its
control met the registered protection criteria.

### Verification and decision

Two independent exports of `50103d14` took 74.1 and 74.2 seconds
on one logical CPU. Each verified both June locks, the July roster,
24,045 games, prior results and the E414 timing cache. The 15
supplemental histories stayed outside scoring. Decisions matched
after removing labels, reversing order and serializing the fits.
The four test records total 202,228 bytes. Receipts and results
matched byte for byte. All 203 related tests, maintained source
verification and packaged engine hash checks passed.

No new games, searches or production changes. July players and
opponents were excluded from June, but previous studies used July.
Keep July out of model design. On June only, quantify whether a
more selective decision can preserve both beginner gains without
the added intermediate losses before paying for another fit.
