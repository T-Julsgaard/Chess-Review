# E357 · Strength ranges still miss too many beginners

2027-01-01 · [Design](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Withhold the ranges.** In an overall weighted sample the unrounded
ranges covered 89.9% of recorded ratings, close to the 90% aim.
Among 322 players rated 800–999 they covered just 68.9%. Of 45
below 800, only 20 were covered before rounding. All 25 misses
were on the low side, with the player rated below the range.
The latter group also lacks the required 100 displayed cases.

## Does disagreement among models help?

Keep B, the three-game mean of E315, unchanged and inside each range.
Compare local error ranges using B alone with ranges using B, the
other two forecasts relative to B and variation across the three
games. Estimate bounds from 200 nearby players, calibrate on a
separate fold, then evaluate on the withheld fold. Rotate across
the 2,317 June calibration players. Round endpoints outwards to
50 points and withhold widths above 800. The first pregame rating
is only a reference for strength. These ranges do not evaluate
a single performance.

| Group | Players | B only raw | Candidate raw | Rounded, all | Rounded, displayed | Shown count | Mean rounded width, all |
|---|---:|---:|---:|---:|---:|---:|---:|
| General | 2,317 | 90.0% | 89.9% | 92.1% | 92.0% | 2,238 | 739 |
| Below 800 | 45 | 35.6% | 44.4% | 51.1% | 52.3% | 44 | 728 |
| 800–999 | 322 | 60.9% | 68.9% | 75.5% | 76.3% | 312 | 736 |
| 1000–1399 | 750 | 91.6% | 92.1% | 93.5% | 93.3% | 717 | 749 |
| 1400–1799 | 750 | 96.0% | 95.5% | 96.9% | 96.8% | 719 | 741 |
| 1800–1999 | 266 | 92.1% | 91.0% | 93.2% | 93.2% | 263 | 724 |
| 2000–2499 | 184 | 73.4% | 71.2% | 76.6% | 76.5% | 183 | 724 |

Rates and means use design weights. Counts are observed. Of 367
beginners, 355 had B at least 1000 after rounding. For these players
candidate raw coverage reached 65.9% versus 57.5% using B alone.
Even displayed coverage was just 73.3%, below the 85% minimum.
The effective reference population here consists of active,
closely matched blitz players. Band labels never choose the range.

## What improved

The raw interval score charges the width plus 20 times the distance
outside the range. With 5,000 paired fixed-mix player draws, the
candidate reduced this cost below 2000 by 39.3 [29.3, 49.1].
At 800–999 the gain was 145.6 [93.6, 198.5]. These are interval
score units. They do not measure changes in Elo or point error.
The point prediction never moved. Fold reuse and prior June
exploration limit conclusions. Lower interval costs do not meet
the missing coverage requirement.

The two isolated exports at `d639702f` took 21 seconds each.
Control estimates, source, admission, data and aggregate hashes
matched. No engine work or production changes.
