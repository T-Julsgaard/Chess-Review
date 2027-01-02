# E467 · Checkmate can count as a missed capture in the research audit

2027-01-02 · [Plan](plan.md) · [Results and checks](train-results.json)
· D025 June development · Confirmed label defect

**427 of 5486 nonforced checkmates (7.8%) received an adverse
material label on the very move that delivered mate.** A legal
alternative could have captured material cleanly. The mate itself
did not take such a capture. The tactical audit counted that as a
miss. This is a defect in the benchmark. It does not show that the
extension scored those mating moves as mistakes or explain the
reported bot game. No score, model, prior evidence or production
code changed in this study.

## The 86 conflicting comparisons

In 248 of 9350 general histories the material-rate and mate tests
selected the same two games. The mate criterion favors delivering
mate without a missed or offered mate over a game with either a
missed or an offered mate. The material-rate criterion favored the
other game in 86. Legally replaying both games in each comparison
isolated the contribution of the actual mating move.

| In the 86 disagreements | Pairs |
|---|---:|
| Mating move mislabeled, no earlier adverse event | 3 |
| Mating move mislabeled, also earlier adverse events | 17 |
| No mating move mislabeled, earlier adverse events present | 66 |

No second game in those 86 required a correction. After removing
only proven labels, three rate comparisons tied and nine still pointed
the other way but fell short of the five-point gap. Those 12 histories
no longer had a qualifying comparison. **74 still qualified with the
opposite ordering.** A delivered mate does not settle the quality
of the preceding play. On the 162 originally aligned pairs, 159
kept their selection, two became ineligible and one switched games.

Scores below are fixed. Each cell gives the number of displays
ranking the mating game higher / tied / lower. Neither test is
an independent judgment of whole-game quality.

| Display | Aligned, 162 | Opposed, 86 |
|---|---:|---:|
| Current SF19 Peers | 91 / 12 / 59 | 47 / 2 / 37 |
| RMS Peers | 119 / 13 / 30 | 36 / 12 / 38 |
| Pooled Peers | 126 / 8 / 28 | 38 / 11 / 37 |
| Pooled account-free percentile | 131 / 4 / 27 | 43 / 2 / 41 |
| Current SF19 Moves only | 121 / 4 / 37 | 44 / 5 / 37 |
| Direct strength | 111 / 11 / 40 | 29 / 3 / 54 |

## Effect on the original June checks

The full 29,385-game audit includes 1335 extra beginner games.
In 28,050 general games, 398 of 5131 mates required corrections
across 393 players. All earlier events and decision counts survived.
The original 5177 comparisons became 5118. Of the original set,
5045 kept the identical ordered games, 55 changed one game, 77
dropped out and none kept the same two games in reverse order.
Another 18 players entered. Exceptional comparisons fell from
969 to 955, with 12 gains and 26 losses. E324 mate selections
and scores were unchanged for every history.

| General criterion | Original | Revised |
|---|---:|---:|
| Current SF19 Peers agreement | 58.89% | 59.03% |
| RMS Peers agreement | 65.08% | 65.43% |
| Pooled Peers agreement | 66.80% | 67.16% |
| RMS percentile agreement | 65.29% | 65.70% |
| Pooled percentile agreement | 67.14% | 67.51% |

These changes reflect a different benchmark and membership.
No player received a better prediction. Pooled Peers gained 1.74
percentage points versus RMS on the revised contrasts (paired 95%
interval +1.12 to +2.38). On revised exceptional pairs it gained
2.15 (+0.79 to +3.56). Intervals condition on scores and repeated
June development comparisons.

At 800–999, pooled Peers gains were +3.03 in calibration and +3.19
in general fit after correction. The general fit percentile gain
went from −0.20 to +0.40, changing the sign of a very small effect.
Below 800 the general fit Peers decline remained −3.13 points
on the same 48 pairs. Incomplete 1400–1799 calibration declined
by 1.59 points for Peers and 3.17 for percentile on 63 revised
pairs. The original 64-pair check remains in the evidence. Neither
display passed both samples' directional requirements.

## Verification and next action

Freeze `f9a92e9c2fc31252c7b78a777bdf3c5d99f736f5`, ignored run
`1f71874bd540494cb66d39eff8ad3be4`. [Main](train.json) and
[replay](train-replay.json) took 143.502 and 142.748 seconds on one
logical processor. [Receipt](train-receipt.json), results, normalized
records, E452–454, E460, E462 and E466 hashes and both 29,385-byte
edit arrays matched. Four tracked JSON files total 493,547 bytes.
Recover each array from `<run>/<stage>/research/runs/E467/<stage>/edits.bin`
under `research/runs/E467`, in E453 row and game order. Both hashes
are recorded in the run records.

All 38,286 June memberships were verified. The 5710 full legal
replays included every archived nonforced focal mate in scope and
both games of each common pair, including supplemental histories.
The last position was replayed independently to verify the available
capture, the actual move and checkmate. The archived game-level
missed count refers to missed mates and was never decremented.
No new engine work or deviations.

Next refit using only these verified label corrections, with the
unchanged original comparison alongside the revised comparison.
Keep the mate-only and realized material comparisons fixed.
