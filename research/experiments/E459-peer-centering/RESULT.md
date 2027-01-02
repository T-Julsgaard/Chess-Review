# E459 · Matching the comparison rating helps beginners on one measure

2027-01-02 · [Plan](plan.md) · [Results and diagnostics](train-results.json)
· D025 June development · Reject both centered versions

Centering brought mean peer percentiles closer to 50 in both beginner
bands and both general samples. The change raised typical beginner
displays. It failed coverage below 800, worsened the decile check at
1400–1799 and hurt some same-player comparisons. Better calibration
of a peer distribution does not establish a more accurate rating for
an individual. No change to either shipped method or account strength.

## What counts as a peer?

Each row is one simulated header. Current means the packaged SF19
reference with its original weights. June means the 30,000-side
research reference before excluding any fold. Local is the normalized
weight within 200 points, inclusive. Effective player counts are
inverse sums of squared player weights across the three games, not
counts of distinct players in the local window.

| Rating | Current mean | Local % | June mean | Local % | June effective players before → centered |
|---|---:|---:|---:|---:|---:|
| 400 | 806 | 2.70 | 757 | 21.81 | 128 → outside |
| 600 | 857 | 31.78 | 906 | 23.32 | 577 → 27 |
| 800 | 921 | 80.28 | 1026 | 43.15 | 1500 → 204 |
| 900 | 964 | 84.59 | 1085 | 54.52 | 2184 → 545 |
| 1200 | 1186 | 63.82 | 1280 | 71.81 | 4790 → 3729 |
| 1500 | 1508 | 66.82 | 1510 | 73.23 | 6497.5 → 6477.4 |
| 2500 | 2336 | 58.39 | 2220 | 30.27 | 655 → outside |
| 3021 | 2675 | 13.20 | 2399 | 0 | 80 → outside |
| 3200 | 2764 | 0 | 2424 | 0 | 53.5 → outside |

At 3200 neither reference has a single side within 200 points. The
June maximum is 2497. Its apparent 157.4 effective sides come entirely
from distant games. The current maximum is 2908. At 3021 only one
current side is local despite meeting the 20-side threshold. This
explains why the [E458](../E458-perfect-response/RESULT.md) simulation
cannot validate a 3700 estimate. The strongest evidence available
there describes the moves, with no defensible precise peer Elo.

## Mean percentile and ordering

Players are grouped by their starting rating. Values show original
and adjusted mean percentiles, then changes in E324 agreement in
percentage points with half credit for ties. A positive change favors
centering. All games count, retaining original scores on fallback.

| Sample | Games kept / attempted | Pairs | RMS mean | Learned mean | RMS Δ | Learned Δ |
|---|---:|---:|---:|---:|---:|---:|
| Calibration below 800 | 122/135 | 38 | 40.89 → 47.60 | 41.88 → 47.80 | 0 | 0 |
| General fit below 800 | 161/189 | 48 | 41.03 → 47.29 | 42.06 → 48.40 | +1.04 | +2.08 |
| Extra below 800 | 204/228 | 61 | 39.23 → 46.35 | 40.77 → 47.45 | −1.64 | +1.64 |
| Calibration 800–999 | 966/966 | 232 | 44.32 → 49.71 | 44.90 → 50.20 | −0.22 | +1.72 |
| General fit 800–999 | 1074/1074 | 255 | 44.92 → 50.10 | 44.60 → 49.76 | +0.78 | +0.78 |
| Extra 800–999 | 1107/1107 | 260 | 45.44 → 50.55 | 45.25 → 50.43 | −0.19 | −0.19 |
| Calibration 1000–1399 | 2250/2250 | 459 | 46.90 → 49.03 | 47.02 → 48.99 | −0.33 | −0.87 |
| General fit 1000–1399 | 8709/8709 | 1759 | 48.41 → 50.47 | 48.65 → 50.55 | +0.40 | −0.68 |
| Calibration 1400–1799 | 2249/2250 | 349 | 49.47 → 49.16 | 49.24 → 48.96 | +0.14 | −0.43 |
| General fit 1400–1799 | 12477/12477 | 2037 | 49.87 → 49.56 | 49.89 → 49.62 | +0.32 | +0.20 |

Below 800, 41 of 324 games in the two general samples fell back
(5 outside the rating range, 36 sparse). Another sparse case came
from an initially 1400–1799 history. In the aggregate JSON,
originalWeight averages all games and adjustedWeight only kept games.
Use the table of fixed headers for like-for-like weight comparisons.

At 800–999 the RMS display rose by 32–33 points on average. In
general fit both curves gained 0.78 points of order agreement
(95% interval −0.59 to +2.16). At 1000–1399 learned agreement
lost 0.68 (−1.25 to −0.14), including −2.65 on exceptional pairs.
At 1400–1799, RMS decile error rose from 0.71 to 1.06 percentage
points in calibration and 0.43 to 0.57 in general fit. Learned error
rose from 0.85 to 1.16 and 0.31 to 0.44 respectively. Intervals
are descriptive across multiple development checks. Only six and
four exceptional pairs were available below 800 in the two general
samples.

Across 28,050 general games, RMS rose on 4597 and fell on 785.
Matches to rounded account rating went from 2075 to 2088. Learned
rose on 4415 and fell on 727, with matches up from 1959 to 2020.
Neither changed a display by 300 or more. Across 5177 general pairs
RMS gained 64 strict wins and lost 53, learned gained 52 and lost 50.
None of those losses was a full reversal. Each curve had one reversal
on extra beginners. Aggregate half-tie gains were +0.28 and −0.13
points in general samples. These tallies include changing ties.

## Verification and next action

Freeze `b691aca76e738ab2774bff60cf371a37413b5c80`, ignored run
`2951d0b247bd4690b8707c5717c5aaa8`. [Main](train.json) and
[replay](train-replay.json) took 104.776 and 104.327 seconds on one
logical processor. [Receipt](train-receipt.json), results and normalized
records matched. Four tracked JSON files total 141,238 bytes. All
10,000 reference triples retained one fold per player. E452–454
aggregate hashes reproduced. No additional engine work or deviations.

Next test two profiles on the same saved game without changing the
peer weights. Check both a fixed blend and a gradual transition for
losses on previously correct comparisons and for more identical displays.
