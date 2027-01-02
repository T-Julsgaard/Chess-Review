# E477 · The original vote hides useful beginner games

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June

**Keep the changes experimental.** An extra Peers vote without
requiring an original high percentile found a small repeatable
directional benefit at 800–999. It also praised games with material
losses and some worse games at intermediate ratings. The stricter
voting rules missed too many opportunities. No production change.

## Why another formula had little room

The [E476](../E476-single-game-consensus/RESULT.md) additions could
only change a neutral game without a severe engine loss or lost mate.
The first applicable row assigns each game to exactly one category.
Below 1000, the two main samples supply 788 players and 568 comparisons.
The cleaner side has fewer adverse material decisions under the
corrected legal audit. It can still contain mistakes.

| Category | Games below 1000 | Cleaner sides | Worse sides |
|---|---:|---:|---:|
| Insufficient support | 503 | 99 | 172 |
| Already high | 60 | 20 | 10 |
| Already low | 358 | 74 | 123 |
| Lost an engine mate | 297 | 66 | 64 |
| Multiple severe errors confirmed by both scales | 298 | 61 | 68 |
| One confirmed severe error | 453 | 117 | 94 |
| Severe loss without same-move agreement | 321 | 107 | 32 |
| Eligible under original exclusions | 74 | 24 | 5 |
| Total | 2,364 | 568 | 568 |

The two scales use expected points from the same search. Both must
drop by 0.30 or more on the same decision to confirm a severe error.
A game in the disagreement row may have crossed the threshold on
each scale at different times. That row does not establish an engine
mistake.

## How many extra strong games were possible?

The hindsight calculation selects every qualifying cleaner game
with no realized material loss, mate offer or unresolved missed mate.
It always rejects the other side. This is an upper limit on the
observed safe additions for the fixed comparisons. It uses future
information and cannot run as a predictor.

| 800–999 starting rating | Calibration, 231 pairs | Fit, 251 pairs | Supplement, 254 pairs |
|---|---:|---:|---:|
| Original eligibility alone | 13 | 7 | 13 |
| Plus Moves only RMS | 2 | 0 | 3 |
| Plus Peers RMS instead | 4 | 3 | 6 |
| Full E476 Moves only vote | 2 | 0 | 2 |
| Full E476 Peers vote | 2 | 0 | 4 |
| Require agreement for a severity veto | 58 | 53 | 67 |
| Same change plus Peers RMS alone | 7 | 11 | 15 |
| Same change plus full Peers vote | 3 | 5 | 6 |
| Remove severity veto entirely, keep other exclusions | 103 | 110 | 123 |
| No severity veto, full Peers vote | 3 | 5 | 6 |

The seven eligible fit games gave a weighted ceiling of 2.79 net
flags per 100 comparisons (95% bootstrap interval 0.80 to 4.78).
Neither full vote could reach even one. Removing the severity veto
entirely still left a lower interval limit of zero in calibration
for both full voting rules. Better selection within those sets alone
cannot repair this observed failure. A different signal could.

## What actually happened when the severity rule changed

Count only the games made newly eligible by requiring same-move
agreement. The two full rules keep the original-scale vote. The
controls use the RMS percentile alone. All variants retain the
lost-mate exclusion and preserve existing highs, lows and abstentions.

| Additional rule | Cleaner / worse below 1000 | Cleaner / worse 1000–1799 | New flags across both | Realized loss | Mate offered | Unresolved miss |
|---|---:|---:|---:|---:|---:|---:|
| Moves only with vote | 4 / 0 | 56 / 13 | 251 | 9 | 1 | 6 |
| Peers with vote | 7 / 0 | 59 / 18 | 283 | 14 | 1 | 9 |
| Moves only RMS alone | 5 / 0 | 116 / 27 | 475 | 26 | 2 | 7 |
| Peers RMS alone | 13 / 0 | 161 / 39 | 655 | 46 | 4 | 13 |

In the main samples 78 of 251 Moves only and 90 of 283 Peers
additions with a vote already met both original percentile thresholds.
Changing the veto explains those gains. The remaining additions met
only one original threshold. Risk counts can overlap.

Peers RMS alone gave 4 / 0 in calibration and 8 / 0 in fit at
800–999. Weighted net gains per 100 comparisons had 95% intervals
of 0.43 to 3.46 and 1.20 to 5.58. On the separate supplement it gave
10 / 1 (1.18 to 6.30). Only one extra cleaner flag appeared below
800 in the main samples. Of 15 newly flagged 800–999 calibration
games, one had a realized loss and one an unresolved missed finish.
Of 26 supplemental additions four had realized losses and two
unresolved misses. In the two intermediate bands the extra rule
also flagged seven worse games in exceptional pairs and offered mate
in four games. Three of these mates were taken. No version passed
the combined checks. A material sacrifice can be sound, and missing
a proof does not imply a lost game. All of these figures are
development diagnostics, without independent human validation.

## Verification and next action

Freeze `1d070ed165041cce397c7991f7832e233657362f`, ignored run
`33a2fe7698844c388013b1ee2cb4dc8d`. [Main](train.json) and
[replay](train-replay.json) took 90.936 and 90.735 seconds on one
processor. The [receipt](train-receipt.json), normalized records and
aggregate hashes matched. Both reproduced E476 and checked all
joined severity profiles. Four JSON files total 478,767 bytes.
All 608 tests, source verification and packaged engine checks passed.
No new searches or deviations.

Next distinguish a sustained run of good decisions from a strong
whole game. Test both chronological halves against held-out references
and compare at matched flag volume. Count cases lost at each support
requirement before considering any additional data. Keep game evidence
separate from strength, and keep the original intermediate outcomes
as a control.
