# E460 · Two scoring profiles can reuse one analysis

2027-01-02 · [Plan](plan.md) · [Results and checks](train-results.json)
· D025 June development · Hold both combinations

The half blend of RMS and learned Peers improved 800–999 agreement
in both samples. No average band below 1800 lost ground on this
measure. One protected intermediate subset missed the check by one
net pair. The displayed estimate also matched the rounded account
rating more often in every general band. No release or fresh test.
All formulas used the same saved SF19 observations.

## The beginner gain and the intermediate check

The target is which of two games by one player had fewer tactical
errors per opportunity under E324. Ties count half. Values are
percentage point changes versus the same display using RMS alone.
All groups use the first game's starting rating. Smooth varies the
learned weight with each game's rating from zero through 800 to one
at 1000. The account-free percentile is a performance diagnostic,
not the shipped Moves only Elo.

| Sample | Pairs | Half Peers (95%) | Smooth Peers | Half percentile |
|---|---:|---:|---:|---:|
| Calibration below 800 | 38 | 0 | 0 | −5.26 |
| General fit below 800 | 48 | 0 (−5.21 to +5.21) | 0 | +1.04 |
| Extra below 800 | 61 | 0 (−6.56 to +6.56) | −1.64 | +1.64 |
| Calibration 800–999 | 232 | +3.45 (+0.86 to +6.25) | +1.29 | +2.80 |
| General fit 800–999 | 255 | +2.94 (+0.59 to +5.29) | +1.96 | −0.39 |
| Extra 800–999 | 260 | +2.31 (0 to +4.62) | +4.23 | +3.27 |
| Calibration 1000–1399 | 459 | +1.42 (−0.44 to +3.38) | +2.94 | +1.96 |
| General fit 1000–1399 | 1759 | +2.08 (+1.02 to +3.10) | +2.62 | +1.96 |
| Calibration 1400–1799 | 349 | +3.01 (+0.57 to +5.44) | +4.58 | +2.29 |
| General fit 1400–1799 | 2037 | +1.13 (+0.17 to +2.11) | +2.06 | +2.11 |

At 800–999, half Peers rose from 70.47% to 73.92% in calibration
and 69.22% to 72.16% in general fit. Incomplete 800–999 comparisons
gained 2.81 and 2.50 points respectively. At 1400–1799, 64 calibration
pairs had at least one game lacking E377 support. RMS scored 42 wins,
one tie and 21 losses. Half Peers scored 40 wins, three ties and 21
losses. Two strict wins were gained and four lost, two to ties and
two to reversals. The net −1.56 points (95% interval −7.81 to +4.69)
fails the prespecified protection. It does not establish a real decline.
The corresponding general fit subset was level. Smooth lost 2.34
points on the same calibration subset. These are development results
on repeatedly examined samples, with no multiple-testing adjustment.

## Two meanings of unchanged

For 9350 general players, flat means three identical displayed
estimates. Match means an estimate equal to the pregame account
rating after both are rounded to the nearest 50. Match uses all
28,050 games. Order uses the 5177 players with a qualifying pair.
Reversal counts a strict RMS win becoming a strict loss.

| Peers | Order | Flat | Match | Reversals vs RMS | Changed by ≥300 vs RMS |
|---|---:|---:|---:|---:|---:|
| RMS | 65.08% | 82 | 2075 | — | — |
| Learned | 67.53% | 98 | 1959 | 143 | 77 |
| Half | 66.85% | 73 | 2752 | 34 | 0 |
| Smooth | 67.50% | 100 | 1970 | 139 | 71 |

Half reduced repeated displays but raised account matches from 7.40%
to 9.81%. Counts went from 18 to 23 below 800, 133 to 193 at 800–999,
807 to 1081 at 1000–1399 and 1117 to 1455 at 1400–1799. A match can
be genuine. These totals do not identify a silent fallback or prove
that a particular player saw the same estimate repeatedly.

No combination strictly reversed a pair both endpoint displays
got right. Half Peers turned 15 such pairs into ties, smooth two.
Account-free order rose from 65.29% to 67.19% with half, below
67.90% with learned. All three had two flat histories. Half lost
3.13 points on incomplete 1400–1799 calibration pairs and 2.00 on
incomplete 800–999 general fit pairs.

Of 100 positive fixed weights, 17 passed the Peers direction checks
in general fit and four in calibration. None passed both. For the
percentile five passed general fit and none passed calibration. These
are just the whole percentage weights and direction checks. No
weight was selected from that grid. No inference about every possible
combination or additional search settings.

## Verification and next action

Freeze `af166a631452bf465f5faf7cd8b0638c8fa2e917`, ignored run
`b9607cfd7e6449edbe9bb00c702fb259`. [Main](train.json) and
[replay](train-replay.json) took 60.971 and 60.738 seconds on one
logical processor. [Receipt](train-receipt.json), normalized records,
results and E452–454 aggregate hashes matched. Both endpoint displays
reproduced on every game. Four tracked JSON files total 218,350 bytes.
No new searches, protocol changes, later-month data or runtime edits.
This establishes evidence reuse and gives no browser latency estimate.

Next separate the extra matches caused by opposite signals cancelling
from those caused by rounding. Check whether showing disagreement
could flag unreliable estimates while retaining the 800–999 gains.
Keep all 64 intermediate comparisons in the denominator.
