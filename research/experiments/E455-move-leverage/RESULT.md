# E455 · The below-800 decline appears in the Peers conversion

2027-01-02 · [Plan](plan.md) · [Results and transitions](train-results.json)
· D025 June development · No single-move cap

The fitted curve concentrates more of the weighted penalty on one
move. Neither general sample below 800 shows worse raw quality order,
and correcting the same worst decision in both games and both curves
makes the relative raw result worse in both samples. The two
preregistered conditions for pursuing a cap beyond increased
concentration both fail. The samples are small.

## From quality order to Peers display

Cells give change in percentage points of E324 same-player agreement
for E454 learned versus RMS, half credit for ties. Fixed means using
the same initial rating for the three games, actual means using each
game's pregame rating. Quality uses no recorded rating at scoring.
The percentile uses the unconditional reference. Effects are relative
to RMS at each step, not absolute performance.

| Starting band | Pairs | Percentile | Quality | Fixed raw | Actual raw | Actual 50 grid | Quality after edit |
|---|---:|---:|---:|---:|---:|---:|---:|
| Calibration below 800 | 38 | 0.00 | 0.00 | 0.00 | −2.63 | −1.32 | −7.89 |
| General fit below 800 | 48 | +2.08 | +4.17 | +4.17 | 0.00 | −2.08 | −2.08 |
| Extra below 800 | 61 | +2.46 | +1.64 | +1.64 | 0.00 | −4.10 | −8.20 |
| Calibration 800–999 | 232 | +3.23 | +3.02 | +3.02 | +4.74 | +2.37 | +1.72 |
| General fit 800–999 | 255 | 0.00 | +1.18 | +1.18 | +0.39 | +2.16 | +2.75 |
| Extra 800–999 | 260 | +4.42 | +5.77 | +5.77 | +4.62 | +4.04 | +3.85 |
| Calibration 1000–1399 | 459 | +2.94 | +2.61 | +2.61 | +1.53 | +2.94 | +0.87 |
| General fit 1000–1399 | 1,759 | +1.96 | +1.88 | +1.88 | +1.65 | +2.62 | +1.65 |
| Calibration 1400–1799 | 349 | +3.87 | +4.01 | +4.01 | +4.01 | +4.58 | +1.43 |
| General fit 1400–1799 | 2,037 | +3.19 | +3.19 | +3.19 | +2.50 | +2.06 | −0.05 |

At below 800, the calibration result reflects a half-point deficit
across 38 pairs. General fit has a one-point deficit across 48
pairs (95% interval on agreement change −10.42 to +6.25 points).
Its unrounded quality difference spans −8.33 to +14.58 points.
No interval for calibration below 40. Switching to each game's
actual peer percentile changes the general fit difference from
+4.17 to +2.08. Adding the game-specific rating and converting to
an unrounded estimate takes it to zero. Rounding then costs 2.08.
In calibration rounding recovers 1.32 points. These transitions
depend on the order of the decomposition. A shared anchor is a
diagnostic unavailable to a single isolated game.

## Single-decision sensitivity

The following totals combine all June strata and extra beginners.
Each percentage share averages game-level shares of the weighted
penalty before the square root. The common edit sets the earliest
largest public quality deficit with positive weight to perfect.
The largest weighted term can be a different decision.

| Across 29,385 games | RMS | Learned |
|---|---:|---:|
| Mean share of largest weighted term | 28.83% | 40.60% |
| Mean share of selected decision | 27.05% | 38.68% |
| Mean share from segment above 80 deficit | 14.21% | 61.13% |
| Games with one term over half | 3,164 | 8,156 |
| Common edit misses the largest weighted term | 1,913 | 1,697 |
| Peers display rises by ≥300 | 1,039 | 2,228 |
| Percentile rises by ≥25 | 5,203 | 8,962 |

Both paths were nondecreasing. Over 5,498 pairs, learned Peers gained
2.46 points over RMS before and 1.06 after the edit. The original
strict-win difference vanished or reversed in 198 of 324 losses and
300 of 467 gains. For 506 cleaner-only early selections, the Peers
difference moved from −5.93 to −1.09. For 1,110 worse-only selections,
it moved from +6.31 to +4.50. The edit changes evidence at fixed
positions. It cannot simulate how an actual alternative would play out.

## Reproduction and follow-up

Freeze `9f93281429d84995c53e3e8a7dbada7d79bb8afd`, ignored run
`b29bb73a27cd450db6becd17529d2142`. [Main](train.json) and
[replay](train-replay.json) took 93.575 and 93.642 seconds on one
logical processor. [Receipt](train-receipt.json), normalized records
and results matched. Four tracked JSON files total 612,739 bytes.
Earlier E452–454 aggregate hashes reproduced. No new searches or
production edits. The synthetic knot check allows numerical residue
below 1e−14 and checks a real excess separately.

Next measure performance relative to each game's own recorded rating.
Test whether avoiding account drift in the displayed difference helps
the same players. Keep absolute scores, strength and accuracy unchanged.
