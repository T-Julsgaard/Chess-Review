# E370 · Agreement across triples still hurts some intermediates

2027-01-01 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Reject the repeated confirmation rule.** Among 583 players
rated 1000–1399, 12 had two low history estimates that triggered
a reduction. Every one ended up farther from their starting rating.
Seven were already low or tied. Five crossed the target by too much.
At 1400–1799, the rule blocked all five harmful cuts. It also
blocked too much of the beginner benefit.

## How much did requiring a second low estimate help?

B averages the E315 direct scores for the first three games. H1
is the E321 plain estimate trained on triples and applied to the
same games. Single uses H1 only for a visible reduction to below
1000. Joint requires the same evidence from games 4–6, then uses
the higher of the two triple estimates. Both estimates use the
same model trained without the player. They can repeat an error.

Mean absolute errors in points against the first pregame rating.
Positive gains favor joint over B. Brackets give descriptive
97.5% paired limits. General rows exclude supplements, band rows
include them. Requiring six eligible games selects active players.

| Group | Players | B | H1 | Single | Joint | Gain over B | Cuts single → joint |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| General | 1,500 | 186.27 | 186.98 | 188.89 | 185.89 | 0.38 [−0.71, 1.55] | 53 → 14 |
| General below 2000 | 1,322 | 165.13 | 176.55 | 168.11 | 164.70 | 0.43 [−0.81, 1.78] | 53 → 14 |
| Below 800 | 57 | 384.51 | 199.12 | 247.77 | 302.86 | 81.65 [57.27, 107.36] | 39 → 32 |
| 800–999 | 284 | 295.34 | 151.40 | 239.49 | 266.53 | 28.82 [19.56, 39.06] | 116 → 53 |
| 1000–1399 | 583 | 164.66 | 183.80 | 181.06 | 167.63 | −2.97 [−5.38, −1.04] | 55 → 12 |
| 1400–1799 | 856 | 127.61 | 165.23 | 129.13 | 127.61 | 0 | 5 → 0 |
| 1800–1999 | 257 | 242.54 | 207.72 | 242.54 | 242.54 | 0 | 0 → 0 |
| 2000–2499 | 178 | 343.21 | 264.45 | 343.21 | 343.21 | 0 | 0 → 0 |

## Where the rule runs out of room

* Below 800, both triples displayed below 1000 for 33 players.
  Of those, 32 qualified for a visible decrease. All 32 improved.
  The average gain of 81.65 across 57 players is already the maximum
  achievable within the allowed corrections. Half of H1's gain
  would require 92.70. The sample also falls short of 75 players.
* At 800–999, 55 players had two low signals. Of the 53 reductions,
  50 helped. The most an ideal choice of cut sizes could save is
  31.73 per person against a goal near 71.97. Even perfect knowledge
  of when to stop would be insufficient.
* At 1000–1399 both triples displayed below 1000 for 12 of 583
  players (2.06%). Multiplying the marginal rates (55 and 58 of 583)
  suggests 0.94% if independent. This descriptive difference can
  reflect variation in strength within the band. Eight of the 12
  errors worsened by at least 100 points before rounding.
* On the 50-point grid, error fell by 84.21 and 28.19 in the two
  beginner bands but increased by 2.89 at 1000–1399. Across all
  2,215 players, 8 of 97 reductions lowered an estimate already
  low or tied on display. The raw count was 7 of 97. Seven of the
  displayed cases were at 1000–1399, one at 800–999.

These bounds apply only to this gate, its direction and its maximum
reduction. Changing the veto alone cannot rescue it. Prior June
exploration and overlapping training folds limit the 20,000 paired
draws. No new enrollment, Stockfish searches or production changes.

## Reproduction

The two [isolated exports](loader.md) at `8516dcda` took
[297.79](timing-main.json) and [477.53](timing-replay.json) seconds
on one CPU. They reproduced both original fitted trees when holding
out fold 4, every E361 prediction digest, the full E361 result,
all five held-out rotations of each estimator, the training receipt
and aggregate digest starting `bf1329c6`. Nine synthetic tests passed.
