# E462 · Combining ranks first removes the overall excess of matches

2027-01-02 · [Plan](plan.md) · [Results and checks](train-results.json)
· D025 June development · Hold both displays

Ranking the reference games and the player by the same combined
score reduced rounded account matches from 2752 to 2036 in 28,050
general games. The net excess versus RMS disappeared overall. It
persisted in both beginner bands. The 800–999 gain was positive in
both general samples, with one interval crossing zero. Below 800
and on incomplete 1400–1799 comparisons the protections failed.
No change to the extension, strength forecasts or Moves only Elo.

## A match is different from a repeated estimate

Each row uses the same 9350 general histories. Rounded compares both
numbers on the 50-point grid. Exact compares the display with the
unrounded recorded number. Each game uses its own account rating.
Flat means the same estimate appeared in all three games, whatever
the recorded rating. Order uses the 5177 qualifying pairs, with
half credit for ties.

| Peers | Order | Rounded | Exact | Matched twice or more | Matched three times | Flat |
|---|---:|---:|---:|---:|---:|---:|
| RMS | 65.08% | 2075 | 40 | 147 | 6 | 82 |
| Half of two ratings | 66.85% | 2752 | 51 | 237 | 8 | 73 |
| Pooled ranks | 66.80% | 2036 | 39 | 130 | 2 | 74 |

Of the 2752 matches with half, 2008 persisted. A further 28 appeared.
This changed 3634 displayed estimates and reversed 47 strict raw
orders relative to half. Versus RMS, pooled Peers gained 257 strict
wins, lost 161 and reversed 36 of those 161. No strict reversal
occurred where both RMS and learned displays had been right.

| Starting band | Games | RMS matches | Half | Pooled | Pooled minus RMS |
|---|---:|---:|---:|---:|---:|
| Below 800 | 324 | 18 | 23 | 20 | +2 |
| 800–999 | 2040 | 133 | 193 | 140 | +7 |
| 1000–1399 | 10,959 | 807 | 1081 | 809 | +2 |
| 1400–1799 | 14,727 | 1117 | 1455 | 1067 | −50 |

These figures do not establish that a match is an error. Combining
scores earlier also changes how much the recorded rating affects
the comparison. This experiment measures the total effect.

## Same-player tactical order

Changes in percentage points versus RMS on the respective display.
Each table row uses the same qualifying pairs on both displays.
Incomplete here means an E377 abstention in either game.

| Sample | Pairs | Pooled Peers (95%) | Incomplete Peers | Pooled percentile |
|---|---:|---:|---:|---:|
| Calibration below 800 | 38 | 0 | −2.08 | −3.95 |
| General fit below 800 | 48 | −3.13 (−9.38 to +3.13) | −7.41 | 0 |
| Extra below 800 | 61 | −0.82 (−8.20 to +6.56) | +4.69 | +2.46 |
| Calibration 800–999 | 232 | +2.80 (−0.43 to +6.03) | +2.25 | +2.80 |
| General fit 800–999 | 255 | +2.75 (+0.39 to +5.10) | +1.50 | −0.20 |
| Extra 800–999 | 260 | +3.27 (+0.96 to +5.77) | +3.81 | +3.08 |
| Calibration 1000–1399 | 459 | +1.85 (−0.11 to +3.70) | +1.12 | +1.85 |
| General fit 1000–1399 | 1759 | +2.33 (+1.25 to +3.38) | +1.69 | +1.96 |
| Calibration 1400–1799 | 349 | +2.72 (+0.43 to +5.16) | −1.56 | +2.15 |
| General fit 1400–1799 | 2037 | +0.88 (−0.12 to +1.84) | +0.52 | +2.01 |

In the 64 incomplete 1400–1799 calibration pairs, Peers gained two
strict wins and lost four, two to reversals. Net −1.56 points
(−7.81 to +4.69). In the 388 analogous general fit pairs the change
was +0.52 (−2.06 to +3.09). Neither establishes harm or safety.
The 48 below-800 general fit pairs lost 1.5 net points. Confidence
intervals are descriptive across repeated development trials.

The pooled account-free percentile reached 67.14% agreement versus
65.29% for RMS and 67.19% for half. Its second ranking changed 20,829
of 28,050 displays versus half without any strict raw order reversal.
Three histories were flat versus two for RMS. No integer midrank
rounding differed from the E460 midpoint rounded before reranking.

## Verification and next action

Freeze `4106619d868a4d8023186321423293b682e3df6b`, ignored run
`edda29c6bb724d18b45ce5ca77d62f83`. [Main](train.json) and
[replay](train-replay.json) took 82.372 and 82.621 seconds on one
logical processor. [Receipt](train-receipt.json), results, normalized
records and E452–454 and E460 hashes matched. All 6042 grouped
checks agreed with the public comparison. Four tracked JSON files
total 152,507 bytes. No new searches or protocol changes.

Next check sensitivity to display rounding across the full width
of a rounding interval, preserving the actual display as primary.
Identify losses that remain on the unrounded order and across
rounding boundaries before changing a model again.
