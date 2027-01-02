# E482 · Longer proof resolves 22 of 25 alternative finishes

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June

**In 18 of 20 games, every outstanding missed finish still allowed
forced mate.** All seven outstanding beginner events were proved.
Three positions across two games at 1000–1399 reached the work limit.
No position was exhaustively ruled out through five attacking turns.
The remaining outcomes are unknown. No marker or rating change.

## Scope of the evidence

Take all extra midpoint highs from [E481](../E481-cost-of-material/RESULT.md)
after the immediate-mate warning, and only missed mates without an
[E474](../E474-alternative-mates/RESULT.md) certificate. Moves only
was a subset of Peers on these events. Count the same game and ply
once. The longer search used the played move and all preceding moves,
without the actual reply, engine score or principal variation.

| Sample | Games | Misses | New proofs | Games with every miss proved |
|---|---:|---:|---:|---:|
| Main Peers | 17 | 19 | 16 | 15 |
| Main Moves only | 11 | 12 | 11 | 10 |
| Supplement Peers | 3 | 6 | 6 | 3 |
| Supplement Moves only | 1 | 4 | 4 | 1 |
| Distinct total | 20 | 25 | 22 | 18 |

The other outstanding beginner event was in the 800–999 calibration
sample. No below-800 event entered this test. All three unresolved
cases came from the E477 severity-disagreement subset. Two were in
one calibration game, one in a fit game. One was shared by both methods.

Eight certificates required at most three more attacking turns in
their longest variation, four used four and ten used five. These
are verified upper bounds on the length of a forced win. The search
did not minimize mate length. Fifteen proofs came from checking
moves alone. Across all cases the procedure inspected 4,001,180
trials. Public move replay verified 566 defensive branches and
attacking answers, including draw and promotion checks. The legal
proof establishes a win remained possible against every defense.
It cannot establish that the player found the subsequent continuation,
or that the whole game deserved an exceptional rating.

## Reproduction and follow-up

Freeze `2a00e0edcf7d08eaf7fab830418c163e84424626`, ignored run
`badabcfee71a46f9a0d1750f4ce9f892`. [Main](train.json) and
[replay](train-replay.json) took 87.894 and 87.437 seconds on one
processor. The [receipt](train-receipt.json), normalized records,
aggregate and compressed certificates matched. Each archived run
reproduced E474, E480 and E481 and replayed the serialized proof
trees. The 25 cases took 10.589 and 10.400 seconds respectively
including per-case checks. The ignored compressed proof is 3,221
bytes per pass. Four tracked JSON files total 152,712 bytes. All
641 tests and source and engine checks passed. No deviations.

Next recheck every realized material loss in the remaining flags
at a higher search budget, including the original top choices.
Retain these certificates and consider more work only for the three
unresolved positions. Preserve the existing safety criteria.
