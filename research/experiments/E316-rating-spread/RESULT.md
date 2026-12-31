# E316 · Does restoring the rating spread help?

2026-12-31 · [Interactive comparison](report.html) · [Plan](plan.md) · [Full results](test-results.json)

**Reject uniform widening.** It helped both ends and hurt the middle.
The loss at 1400–1799 with three games was visible even against the
shipped prediction. Three games reduced the average error of the
unchanged sequence model in the general group. They did very little
for its tendency to overestimate beginners.

## Design

After [E315](../E315-moves-recognition/RESULT.md) found just two sub-800
displays on 1,217 beginners, we tested one specific explanation. The
new tree predictions may cluster near the center because a single
game provides limited evidence about a player's rating. We expanded
their spread using only the 443 [D017](../../datasets/D017-longer-history/README.md)
players held out of tree fitting. D019–21 did not supply any coefficients.

We matched the mean and standard deviation of predictions to the
starting ratings in the calibration sample. The single-game transform
was 1469.35 + 1.4572 × (prediction − 1466.20). For three games it was
1469.35 + 1.7319 × (mean prediction − 1459.49). The [frozen values](train-results.json)
use full precision. This is a diagnostic of the spread. Matching a
population distribution can increase the errors of individuals.

The [D018 test](../../datasets/D018-independent-ranks/README.md) contains
5,160 games from 1,720 starting players disjoint from E315 training and
evaluation. It was used for earlier work, so we make no claim of a
previously unseen confirmation set. The unstratified 1,200 overlap
the bands. Three games means the average of three predictions on
the same time control. The target stays fixed at the rating before
game one. This is a retrospective estimate. It is unavailable from a
single game and says nothing about future strength.

## Prediction error

Mean absolute error in Lichess points. Each cell gives **first game /
three games**. The first three rules use their original parameters.
All comparisons use the same Stockfish 19 Lite observations.

| Starting band | Players | Shipped Moves only | E284 plain | E315 sequence | Wider sequence |
| --- | ---: | ---: | ---: | ---: | ---: |
| General | 1,200 | 289.1 / 218.2 | 223.2 / 184.7 | 216.5 / 183.6 | 238.0 / 182.4 |
| Below 800 | 147 | 463.4 / 464.5 | 381.1 / 377.9 | 388.7 / 391.1 | 257.2 / 185.9 |
| 800–999 | 199 | 435.7 / 396.6 | 312.0 / 300.8 | 280.4 / 276.7 | 250.3 / 204.2 |
| 1000–1399 | 461 | 320.8 / 255.6 | 223.1 / 182.0 | 202.4 / 153.9 | 251.1 / 191.1 |
| 1400–1799 | 583 | 239.4 / 145.6 | 188.9 / 142.9 | 163.0 / 120.4 | 220.2 / 172.5 |
| 1800–2499 | 330 | 282.3 / 238.5 | 250.3 / 220.3 | 295.1 / 283.7 | 243.1 / 182.0 |

On the general sample, E315 reduced the average miss against shipped
by 72.6 points [61.5, 83.8] with one game and 34.6 [25.7, 43.6]
with three. At 1800–2499 it instead increased error by 12.7 and
45.2 respectively. The three-game increase had interval [30.2, 60.2].
This matters for the priority group below 2500.

### Change from widening only

Positive is a reduction in mean absolute error relative to E315 for
the same number of games. Paired 95% percentile bootstrap intervals
use one row per player and 20,000 draws with seed 311. Intervals are
descriptive across bands. Values use unrounded predictions.

| Band | First game gain | Three games gain |
| --- | ---: | ---: |
| General | −21.5 [−27.4, −15.7] | +1.2 [−6.3, 8.8] |
| Below 800 | +131.5 [118.3, 144.0] | +205.2 [190.5, 219.3] |
| 800–999 | +30.1 [14.1, 45.6] | +72.4 [54.6, 89.4] |
| 1000–1399 | −48.7 [−56.2, −41.0] | −37.2 [−46.5, −28.1] |
| 1400–1799 | −57.1 [−63.4, −50.9] | −52.1 [−60.2, −44.0] |
| 1800–2499 | +51.9 [40.2, 63.6] | +101.8 [87.0, 116.2] |

* Both widths cleared the beginner gain and upper-band checks.
  The three-game version met the general point criterion but the
  interval contains zero. Both failed the middle and protection checks.
* Among 147 players below 800, the raw sequence model displayed **zero**
  below 800 for either history length. Widening produced 37 such
  estimates in one game and 63 with three games. Bias remained +227.9
  and +145.2 points respectively. Overshoots of at least 300 changed
  from 96 to 49 and from 111 to 32.
* In the 1000–1399 group, false sub-800 displays went from zero to
  16 of 461 (3.47%) for one game and seven (1.52%) for three. Both
  exceed the one-point limit. In the general group, widening lowered
  220 already-low or equal displays further versus raw E315 with one
  game and 176 with three. Relative to shipped those counts were 200
  and 184. Lower error at the extremes cannot justify these costs.

## Independent signals for exceptional decisions

We repeated E315's legal checks on the same D018 groups. These use the
original single-game methods. A positive linear transform preserves the
unrounded ordering, so no additional performance credit is assigned to
widening. Higher on the cleaner game earns one, a tie half. Columns use
at most one pair per player and overlap. Scores are percentages.

| Signal | Capture gap 961 | Exceptional 156 | Mate 233 | Same-result mate 66 | Found vs missed 75 | Same-result material 418 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Moves only | 64.83 | 76.60 | 68.03 | 51.52 | 56.00 | 51.91 |
| E284 | 65.24 | 70.51 | 59.66 | 60.61 | 64.67 | 55.50 |
| Sequence | 65.35 | 72.76 | 61.80 | 64.39 | 68.67 | 59.09 |
| Current SF19 Peers | 58.95 | 62.18 | 54.51 | 42.42 | 40.00 | 51.32 |
| Hard cutoff | 63.94 | 67.95 | 67.38 | 41.67 | 43.33 | 52.51 |
| Smaller swings | 62.38 | 65.38 | 66.09 | 41.67 | 42.67 | 52.75 |
| Peer percentile | 62.96 | 66.67 | 67.81 | 42.42 | 42.67 | 51.91 |

The percentile ranked the positive game higher in 158 of 233 mate
comparisons but just 28 of 66 when we required matching results.
This repeats the direction in D021. Same-result selection can choose
a different pair. Only 63 of the original 233 shared an outcome.
In the unstratified subset the figures were 72.79% on 147 and 58.97%
on 39. There is substantial sample sensitivity, and an isolated mate
or miss cannot establish whole-game excellence. The automatic signals
give different answers about which method ranks exceptional play best.
No independent human judgments have been collected.

## Verification and next action

[Fit](train.json) · [Fit replay](train-replay.json) · [Test](test.json) · [Test replay](test-replay.json) · [Reproduction script](replay.ps1)

The protocol and code were frozen at `302e34b0` and the transformations
at `e026bd1f` before evaluation. Both stages reproduced byte-identical
aggregates with matching code, receipts, scores and inputs. Fit and
replay took 178 and 192 seconds, evaluation 478 and 480 seconds.
The paired test aggregate SHA-256 follows.

```text
3a3a72e106efbb1403434de8c526276064fad77f729f86b89b49acf1d4faaab7
```

With the same guarded local inputs as E315, run from the repository root.
Each replay runs D001 D002 preflight and exports the committed research
files. The last line checks both sets of results, totals and offline
views without opening games.

```powershell
$study = 'research/experiments/E316-rating-spread'
& "./$study/replay.ps1" -Task train
& "./$study/replay.ps1" -Task test
node research/experiments/E316-rating-spread/verify-report.mjs
```

**Next** — collect independent judgments on the frozen local E315
sample when authorized. For strength, test whether repeated observations
can support calibrated prediction intervals with an explicit insufficient
evidence outcome. Check coverage and width on each band before displaying
ranges. E303's earlier ranges failed, so a new proposal needs fresh
training information and a player-disjoint test. Keep production unchanged.
