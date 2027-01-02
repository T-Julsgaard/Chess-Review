# E452 · Rating comparisons when the performance marker stays silent

2027-01-02 · [Plan](plan.md) · D025 June blitz development · Diagnostic

**RMS Peers passes the screen for follow-up. Direct Moves only fails.**
At 800–999, RMS recognizes more of the cleaner games where the E377
marker abstained. Both intermediate bands improve in point estimates,
including all comparisons. Individual losses remain. Below 800 there
are too few pairs to make the same claim. Neither method is approved
for release.

## Same player, two games

The E324 tactical audit supplies at most one pair per player. Credit
a win when the cleaner game displays higher and half for a tie.
An incomplete pair has at least one E377 abstention. All four formulas
returned numbers in every game. No public Peers fallback was used.
Intervals are conditional on fixed scores and selected players. They
exclude model fitting and peer pool uncertainty.

| Incomplete pairs | n | Current Peers → RMS | Change in points (95%) | Strict wins gained / lost | Current Moves only → Direct |
|---|---:|---:|---:|---:|---:|
| Calibration below 800 | 24 | 68.75 → 64.58 | −4.17 | 3 / 5 | 81.25 → 66.67 |
| General fit below 800 | 27 | 44.44 → 57.41 | +12.96 | 5 / 3 | 61.11 → 46.30 |
| Extra below 800 | 32 | 46.88 → 59.38 | +12.50 | 7 / 5 | 59.38 → 73.44 |
| Calibration 800–999 | 89 | 52.81 → 68.54 | +15.73 (+5.62 to +25.84) | 21 / 8 | 69.10 → 65.73 |
| General fit 800–999 | 100 | 49.50 → 67.00 | +17.50 (+6.50 to +28.00) | 25 / 10 | 71.50 → 64.00 |
| Extra 800–999 | 105 | 54.29 → 61.43 | +7.14 (−2.38 to +16.19) | 15 / 11 | 68.57 → 71.43 |
| Calibration 1000–1399 | 134 | 51.87 → 75.75 | +23.88 (+14.93 to +33.21) | 40 / 11 | 75.00 → 72.39 |
| General fit 1000–1399 | 472 | 55.30 → 66.00 | +10.70 (+5.51 to +15.89) | 105 / 66 | 67.69 → 69.39 |
| Calibration 1400–1799 | 64 | 55.47 → 66.41 | +10.94 (−0.78 to +23.44) | 14 / 5 | 61.72 → 61.72 |
| General fit 1400–1799 | 388 | 50.00 → 63.79 | +13.79 (+8.12 to +19.33) | 93 / 42 | 63.92 → 65.98 |

In all pairs at 1000–1399 and 1400–1799, RMS gain was +8.28
and +2.01 points in calibration, +4.97 and +6.16 in general fit.
In the 349 calibration pairs at 1400–1799 the interval was −3.01
to +7.02 and 47 strict wins were lost against 44 gained. Half credit
for ties matters. Direct missed the intermediate screen at 1000–1399
in calibration and 1400–1799 in general fit. Its 800–999 incomplete
changes were −3.37 (−12.36 to +5.62) and −7.50 (−18.00 to +3.00).
Individual regressions cannot be ruled out by a positive average.

## Does the display look stuck?

Descriptive totals pool the separate samples including extra beginners,
without population weights. Among 9,795 players starting below 1800,
28 had the same current Peers display across all three games, versus
84 for RMS. For Moves only the counts were 31 and 80. Across 29,385
games the displayed account bucket matched 2,394 current Peers scores
and 2,174 RMS scores, 1,596 current Moves only scores and 2,327 Direct
scores. Repeating a number and matching an account are different.
These data exclude many short games and cannot explain the original
bot report or rule out browser, cache or engine-specific issues.

Among 5,498 tactical pairs, all 274 current Peers and 465 RMS ties
appeared at the display step. Neither had raw ties. On 1,435 incomplete
pairs, current Peers agreement moved from 52.75% to 52.86% when the
account was held fixed, RMS from 65.89% to 66.27%. Raw quality agreement
was 52.61% and 66.41%. The main difference exists before rounding
or changes of account anchor.

## One move and a whole game

| Only E448 warning in the pair | Pairs | Peers | RMS | Moves only | Direct |
|---|---:|---:|---:|---:|---:|
| On the tactically worse game | 478 | 49.37% | 79.50% | 92.36% | 79.39% |
| On the tactically cleaner game | 148 | 61.15% | 41.22% | 20.61% | 43.58% |

E448 looked only at unsupported games. The other game may also have
early mistakes. The audit and E448 share evidence. These associations
cannot establish that any individual rating is wrong. In particular,
a simple penalty could aggravate errors on the cleaner game.

For 800–999 calibration players the mean absolute distance of Moves
only from the recorded rating fell from 432.4 to 296.3 points, and
from 435.0 to 287.8 on general fit. Closeness to a recorded rating
does not measure game performance. Peers uses that rating as an input,
so its distance cannot validate independent strength estimation.

**Next** separate early losses on both games from support selection.
Measure whether RMS losses concentrate in games with recovery or an
isolated severe move, and whether the same cases explain the Moves
only trade-off. Keep intermediate protections and reserve assessment
on other months until a rule is fixed.

## Verification

Frozen at `fbd9e179ba03583bf58c7e724afdbbe202f34046`, ignored run
`2e560d0813a94a31b6c677fd12408c2d`. [Main](train.json) and
[replay](train-replay.json) took 124.201 and 124.059 seconds on one
logical processor. [Receipt](train-receipt.json), normalized records
and [results](train-results.json) matched. Four tracked JSON files
total 402,939 bytes. The two replays each verified 38,286 games,
30,000 peer observations and 3,295 abstentions. General fit used
five-fold exclusions, calibration and extras used the full reference.
The script in the plan recreates both stages. No new searches,
changes to the plan, production edits or release decisions.
