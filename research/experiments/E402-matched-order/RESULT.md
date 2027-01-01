# E402 · Better separation below 800 did not make cuts safe

2027-01-01. **Reject the adjustment.** The primary test at
800–999 did not establish that the extra features help beyond
the two prefit forecasts. At 1400–1799, 34 of 36 displayed
changes worsened error. Keep production unchanged.

[Plan](plan.md) · [Results](train-results.json) · [Main](train.json)
· [Replay](train-replay.json) · [Admission](train-receipt.json)

## Who received the same estimate?

Use three games per person. B averages E315 forecasts and H is
E321 plain. Match only equal 50-point displays of B in the same
held fold. The training objective compares a player below 1000
with a player at 1000–1399. Each of five rotating splits uses
three folds for fitting, one for guard calibration and one for
measurement. The primary ranking uses 183 inputs. The trained
control uses B and H alone.

Correct ordering of general players against 1000–1399, counting
ties as half. The raw forecasts can differ within one display.

| Beginner band | Players on each side | Pairs | B | H | Two features | Full model |
|---|---:|---:|---:|---:|---:|---:|
| 800–999 | 353 and 2,487 | 14,492 | 47.56% | 60.70% | 60.96% | 64.26% |
| Below 800 | 55 and 642 | 1,396 | 45.34% | 59.53% | 59.60% | 73.28% |

For the primary comparison the full model gained **3.30 percentage
points** over the trained control [−0.93, 7.56] and 3.56 over H
[−0.84, 7.83]. Both intervals include zero. Below 800 the gains
were 13.68 [1.34, 24.63] and 13.75 [1.24, 24.65]. This is a
secondary result with only 55 contributing beginner players.
It does not override the primary test. Do not select these extra
features for further model development on this evidence.

The 95% limits resample players 2,000 times within fold and side,
keeping predictions fixed and recomputing matched pair counts.
Pairs share players. The intervals omit uncertainty from overlapping
training splits. These are exposed D025 June fit histories.

## What happened when we lowered estimates?

When H displayed below B, require a strictly more beginner-like
score than every protected eligible calibrator at that display,
with at least 20 eligible calibrators and one protected. Move
all the way to H or retain B. Compare to the exact third pregame
rating. Positive gains are reductions in mean absolute error across
the entire band, including unchanged players.

| General group | Possible cuts | Cuts | Further cuts | Worse | Display gain |
|---|---:|---:|---:|---:|---:|
| Below 800 | 62 | 11 | 0 | 0 | +33.33 |
| 800–999 | 339 | 34 | 0 | 3 | +14.77 |
| 1000–1399 | 2,027 | 81 | 20 | 42 | −0.96 |
| 1400–1799 | 1,504 | 36 | 31 | 34 | −1.35 |
| 1800–1999 | 219 | 2 | 2 | 2 | −0.13 |
| 2000–2499 | 90 | 1 | 1 | 1 | −0.05 |
| All 10,000 | 4,241 | 165 | 54 | 82 | −0.11 |

The two beginner targets were 87.63 and 67.47 points. Raw gains
also failed both targets. The full model further lowered 53 raw
estimates and 54 displays at or below target. Fourteen displayed
cuts lowered rounded-account ties and can overlap those 54.
The separate 76 and 369 targeted histories had 7 and 24 displayed
cuts with zero further cuts. Three in the latter group worsened.
All three controls failed safety and retention too.

The comparison training excluded players rated 1400 or more.
They were included in calibration and evaluation, and accounted
for 34 of the 54 further cuts. The result cannot establish that
their absence in fitting caused those failures. Before training
again, check whether even an ideal choice of how far to cut could
retain the gains at the measured coverage and whether the same
risk is present among players with close predicted values.

## Verification

Two clean exports of `7a278456` reproduced E400 admission, inputs
and results. Per split, 2,128–2,203 people contributed 50,986–62,471
training pairs in 13–15 matched display cells. Both runs matched
feature, fitted coefficient, calibration and held prediction digests
and aggregate hashes. Study stages took 44.6 and 45.9 seconds each
on one logical CPU. Six synthetic tests per export verified the
normal equations against literal pairs, role separation, rating
blinding, calibration boundaries, tie handling and error accounting.
Four JSON files total 113,648 bytes. [Rerun](plan.md#verification)
at the frozen revision. No fresh games or engine searches.
