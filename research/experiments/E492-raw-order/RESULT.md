# E492 · Raw endpoint ordering recovers about half the apparent advantage

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June fit

**Close the refit assignment investigation.** The timed switch had
a 1.00-point advantage over random assignment in [E491](../E491-matched-forecasts/RESULT.md).
Giving larger displays to players with higher unrounded endpoints
recovered 0.52 points of this gap. The remaining advantage did
not hold up conclusively in close pairs. No release or engine change.

## Ordering controls

Each of 10,000 general June histories has an average starting
forecast B and a second estimate, rank R or the protected switch
between R and history. E490 keeps only the reduction supported
by every training deletion. Preserve the same set of adjusted
displays within each group defined by both original displays,
clock support and fold. Assign them in order of the raw starting
forecast, endpoint, or their midpoint. Higher estimates receive
higher displays. Actual pregame ratings enter only in evaluation.

| Timed switch assignment | Mean gain | E490 advantage (95% interval) | Different from E490 | Further cuts | Point cost |
|---|---:|---:|---:|---:|---:|
| E490 | 1.360 | — | 0 | 1,348 | 96,000 |
| Start | 0.443 | 0.917 [0.364, 1.478] | 1,672 | 1,392 | 101,450 |
| Midpoint | 0.837 | 0.524 [0.048, 1.038] | 1,107 | 1,367 | 98,850 |
| Endpoint | 0.884 | 0.477 [0.041, 0.933] | 689 | 1,362 | 98,300 |
| E491 shuffle expectation | 0.360 | — | — | 1,396.4 | 100,876 |

Gains are points saved in mean absolute error against the original
switch. Further cuts lower a B already at or below target. The
endpoint rule removed 337 helpful corrections and left 776 losses
of at least 100 against B. E490 removed 322 and left 764. These
intervals resample players within actual rating bands with assignments
fixed. The ordering controls depend on the other players in a group.

At 800–999 both E490 and endpoint ordering lost ground against
the original switch (19.90 and 24.35 points). Only 77 displays
differed, below the 100-player floor. At 1000–1399 losses were
1.54 and 1.84 points respectively, with a 0.30 advantage for E490
[−0.77, 1.38]. At 1400–1799 E490 gained 3.47 and endpoint ordering
2.96, a 0.50 advantage [0.07, 0.95]. Secondary overall advantages
against endpoint order were 0.018 for timed rank, −0.065 for plain
switch and −0.143 for plain rank. All three intervals included zero.

## Close-pair check

Within the same groups require both raw estimates to differ by at
most 12.5 points and different E490 displays. Compare each actual
assignment with exchanging the two displays. Positive means fewer
points of error per paired player under E490. Use 5,000 pair draws.

| Arm | Pairs | Won / lost / tied | Mean saved [95% interval] | Further cuts actual / swapped |
|---|---:|---:|---:|---:|
| Timed switch | 649 | 201 / 164 / 284 | 3.33 [−0.24, 6.72] | 381 / 394 |
| Timed rank | 563 | 156 / 144 / 263 | 0.66 [−2.07, 3.40] | 349 / 352 |
| Plain switch | 669 | 196 / 189 / 284 | 1.48 [−2.24, 5.28] | 362 / 380 |
| Plain rank | 562 | 149 / 157 / 256 | −0.16 [−3.09, 2.69] | 330 / 333 |

The primary arm cleared all three ordering controls but failed the
close-pair condition. The remaining evidence is inconclusive, with
no guarantee that more refits will help. These are development
comparisons within shared fits. The next study should test a
single-player decision at each 50-point boundary between R and
history. Use the existing omitted-fold predictions for training
and distinguish partial reductions from full switches.

## Reproduction

[Main](train.json) and [replay](train-replay.json) at
`6e99141df20eb76dcbdbcaa6b9f6e93bad6c293b`, run
`a3e2643acb5f416c84246e903e82b199`, took 70.121 and 70.117 seconds
using one logical CPU. [Receipts](train-receipt.json), results
and normalized records matched. The four JSON files total 139,769
bytes. All 697 tests and source and engine checks passed. The first
local summary reader expected E491 fields and stopped before copying.
The corrected reader verified both unchanged outputs. No changes
to the protocol, inputs or scoring.
