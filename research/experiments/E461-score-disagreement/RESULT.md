# E461 · Opposing scores and rounding explain most new matches

2027-01-02 · [Plan](plan.md) · [Results and checks](train-results.json)
· D025 June development · Hold the marker and both capped rules

In the two general samples the half blend created 1984 rounded
account matches and lost 1307 of the RMS matches. Of those new
matches, 1704 (85.9%) depended on the two scores pulling in opposite
directions in the reflection test. All 1984 needed rounding too.
This describes the experimental blend. It cannot establish why an
individual user saw a particular result in the released extension.

## Which numbers look unchanged?

These 28,050 games came from 9350 players. Rounded means both the
estimate and the recorded rating were rounded to the nearest 50.
Exact display means the displayed estimate equaled the **unrounded**
recorded rating. Raw is measured before either display conversion.
Repeat counts use each game's own recorded rating, even when it
changed between games.

| Peers | Rounded | Exact display | Raw within one | Two rounded matches | Three matches |
|---|---:|---:|---:|---:|---:|
| RMS | 2075 | 40 | 96 | 141 | 6 |
| Learned | 1959 | 36 | 76 | 140 | 4 |
| Half | 2752 | 51 | 118 | 229 | 8 |
| Capped | 2546 | 44 | 91 | 196 | 5 |

No raw score equaled the header within 1e−9. Half retained 768
matches, giving 768 + 1984 = 2752 and 768 + 1307 = 2075 for RMS.
For each new match we kept the size of the learned deviation and
reflected it onto the RMS side of the exact rating. The match vanished
in 1704 cases, survived in 133 with opposite deviations and involved
no strict opposition in 147. In 1630 new matches neither original
display matched. This separates rounding effects from a literal
unchanged estimate. Repeated matches are also different from three
identical estimates when the account number moves.

## Does a large disagreement signal a bad comparison?

Flag if either game has a gap of at least 100 raw Peers points or
10 account-free percentile points between the two curves. Compare
the half blend with the E324 tactical order. The first two rates
are strict wrong orders among non-ties. The last column compares
rates at the same absolute displayed gap within a starting band.
It uses only overlapping groups. The 95% intervals resample players.

| Display and sample | Flagged | Quiet | Matched players, flagged / quiet | Adjusted difference in points |
|---|---:|---:|---:|---:|
| Peers calibration | 32.78% | 27.43% | 355 / 605 | +4.13 (−2.52 to +9.71) |
| Peers general fit | 35.83% | 30.39% | 1305 / 2439 | +4.30 (+1.03 to +7.43) |
| Percentile calibration | 32.05% | 28.54% | 513 / 316 | +0.33 (−7.37 to +7.79) |
| Percentile general fit | 35.57% | 29.40% | 2396 / 1492 | +4.10 (+0.86 to +7.16) |

Both general fit intervals exclude zero. Both calibration intervals
include it. Neither display qualifies for an uncertainty marker.
One flag cannot tell which formula is correct or whether a particular
game belongs at the account rating.

## Capping the influence of a conflicting score

Move halfway from RMS to learned, up to 50 points for Peers or 5 for
percentile. The order changes below are in percentage points versus
RMS on the full denominator with half credit for ties. No games
removed. The last column isolates pairs with an E377 abstention.

| Sample | Pairs | Peers | Percentile | Incomplete Peers |
|---|---:|---:|---:|---:|
| Calibration below 800 | 38 | −1.32 | −5.26 | 0 |
| General fit below 800 | 48 | 0 | +2.08 | 0 |
| Extra below 800 | 61 | −2.46 | +0.82 | 0 |
| Calibration 800–999 | 232 | +3.45 | +1.72 | +3.37 |
| General fit 800–999 | 255 | +2.75 | −0.39 | +3.00 |
| Extra 800–999 | 260 | +1.54 | +2.50 | +0.95 |
| Calibration 1000–1399 | 459 | +1.42 | +2.29 | +0.37 |
| General fit 1000–1399 | 1759 | +1.68 | +1.36 | +2.12 |
| Calibration 1400–1799 | 349 | +2.44 | +2.29 | +0.78 |
| General fit 1400–1799 | 2037 | +1.01 | +1.25 | −0.39 |

On all 5177 general pairs the capped displays reached 66.61% and
66.64%, down 0.24 and 0.55 points from the respective half blends.
Peers retained positive 800–999 intervals (+1.08 to +6.03 and +0.59
to +5.10). The 64 incomplete 1400–1799 calibration pairs gained half
a net point, but the 388 analogous general fit pairs lost 1.5. The
below-800 calibration group lost half a point. Peers still added
471 rounded matches versus RMS. Both rules failed. Small cells and
repeated June analyses limit inference.

## Verification and next action

Freeze `acfef39a940c08cc36a17d83fd26f55b0c47d16f`, ignored run
`a977152db1b042429f4326ecf448c8cc`. [Main](train.json) and
[replay](train-replay.json) took 68.382 and 68.380 seconds on one
logical processor. [Receipt](train-receipt.json), results, normalized
records and E452–454 and E460 hashes matched. Four tracked JSON files
total 199,103 bytes. No new searches or changes to the protocol,
extension or production models.

Next combine the two unconditioned game ranks first. Calculate the
same combination for each reference game before estimating a single
peer rating. Check whether this limits extra matches while keeping
the 800–999 gain and the intermediate protections.
