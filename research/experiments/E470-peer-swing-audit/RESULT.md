# E470 · Most missing large positive swings come from softening

2027-01-02 · [Plan](plan.md) · [Results and checks](train-results.json)
· June D025 development · Keep the protective scale for comparison

**Removing softening would recover 158 large positive swings on the
cleaner games in 955 exceptional pairs. It would also add 123 pairs
with a large swing against the tactical ordering.** Both counts can
include the same pair. The scale limits large mistakes as well as
visible recognition. No threshold or formula was selected.

## The scale has a larger effect than rounding

For each of 28,050 June games from 9350 general histories starting
below 1800, convert the regularized peer percentile to a rating.
The RMS research method keeps the first 50 points of a gap from the
recorded rating and halves the remainder. A 550-point raw gap becomes
300 before rounding. The reference already excludes the player's
fold for general fit. Calibration uses the full reference.

| Calculation | +300 or more | −300 or more |
|---|---:|---:|
| Existing SF19 display | 4825 | 3971 |
| RMS before softening or rounding | 3937 | 4515 |
| RMS after softening, before rounding | 1053 | 1210 |
| RMS on the display grid without softening | 4476 | 5123 |
| RMS on the display grid with softening | 1401 | 1630 |

Exact comparisons use the exact account. Grid comparisons round
both quantities separately to 50. Holding the grid fixed, softening
removed 3075 high and 3493 low crossings. Holding softening fixed,
rounding added 348 high and 420 low crossings and removed none.
The first comparison with the existing method also changes the
quality measure and reference. Of 4476 unsoftened RMS highs, 2468
were also high under the existing SF19 formula and 2008 were new.

## Are the lost swings useful?

Use the corrected [E467](../E467-mating-decision/RESULT.md) pair
choices. Each player contributes at most one pair. Ties count half
for order. Opposite means the cleaner game fell by 300 or more or
the other rose by 300 or more. A tactical comparison does not imply
a deserved gap from a player's rating.

| Exceptional pairs | Cleaner high | Other high | Cleaner low | Other low | Either opposite | Order |
|---|---:|---:|---:|---:|---:|---:|
| Existing SF19 | 212 | 119 | 98 | 228 | 207 | 61.52% |
| RMS raw | 194 | 47 | 104 | 291 | 147 | 69.95% |
| RMS softened | 42 | 14 | 21 | 94 | 35 | 70.05% |
| RMS grid without softening | 218 | 53 | 122 | 315 | 171 | 69.90% |
| RMS grid with softening | 60 | 17 | 31 | 121 | 48 | 69.74% |

Changing quality and reference on the same grid gained 8.38 points
of agreement (paired 95% interval +5.39 to +11.36). Adding softening
then changed it by −0.16 (−1.10 to +0.73). On all 5118 pairs the
two differences were +6.71 (+5.33 to +8.04) and −0.31 (−0.65 to
+0.02). With the first rating fixed across games, the 955 exceptional
pairs still had 216 versus 61 cleaner highs and 170 versus 48
opposites without versus with softening. Joint cells in the evidence
are in row order from low through neutral to high for the cleaner
game, with the same column order for the other game.

## Who is exposed?

All qualifying pairs, actual accounts on the grid. Each arrow adds
softening while holding the RMS percentile fixed. Calibration and
held-player predictions in fit are separate.

| Sample | Rating | Pairs | Cleaner high | Other high | Cleaner low | Other low |
|---|---|---:|---:|---:|---:|---:|
| Calibration | Below 800 | 38 | 11 → 5 | 5 → 2 | 11 → 2 | 13 → 7 |
| Fit | Below 800 | 48 | 6 → 2 | 5 → 0 | 14 → 5 | 17 → 8 |
| Calibration | 800–999 | 231 | 34 → 10 | 12 → 5 | 37 → 13 | 82 → 36 |
| Fit | 800–999 | 251 | 53 → 16 | 17 → 5 | 39 → 15 | 94 → 37 |
| Calibration | 1000–1399 | 457 | 92 → 26 | 29 → 6 | 66 → 19 | 149 → 62 |
| Fit | 1000–1399 | 1737 | 361 → 121 | 150 → 40 | 246 → 72 | 503 → 193 |
| Calibration | 1400–1799 | 349 | 76 → 27 | 28 → 11 | 56 → 8 | 96 → 42 |
| Fit | 1400–1799 | 2007 | 424 → 150 | 188 → 53 | 236 → 70 | 567 → 194 |

Both intermediate bands would see additional wrong-direction swings.
Below 800 in fit, even the unsoftened formula put only six cleaner
games high versus five other games. The small cells do not support
a beginner exception. Extra beginner counts are separate in the
evidence. Intervals condition on scores and June selections.

## Verification and next action

Freeze `f48734bd97b25fa9c0cfec16c7057c80d13e78c8`, ignored run
`04a1d8fcdf4940169950d5724211dcfe`. [Main](train.json) and
[replay](train-replay.json) took 69.850 and 69.416 seconds on one
processor. The [receipt](train-receipt.json), normalized records
and results matched. Four tracked JSON files total 626,670 bytes.
Both modes reproduced the source scores for 29,385 games including
extra beginners. E452 and E453 reports and corrected E467 agreement
counts matched. No new searches or deviations.

Next test an account-free comparison with a player's two earlier games.
Keep the performance signal separate from both Elo displays and
measure useful and opposite directions at comparable volume.
