# E494 · Shorter reductions versus new reductions

2027-01-02 · D025 June fit · research only

[E493](../E493-step-benefit/RESULT.md) improved mean error and
retained beginner gains while introducing 605 new timed decreases.
Test the step rule only for players already switched by E418. Does
this retain the beginner gains without losing intermediate accuracy?

## Decomposition

Verify both E493 runs and reconstruct the exact fits, decisions and
aggregates before evaluating. Use the same 10,000 general histories,
exact rating before game three, E414 rank R and E321 history H.
Compare the original E418 switch S to the primary E493 step output T.
The four disjoint ways these predictions differ are

* shorten a switch to an intermediate value
* cancel a switch and keep R
* newly decrease R partway toward H
* newly decrease R all the way to H.

Assign bits 1, 2, 4 and 8 in this order. A set bit takes T on that
class, otherwise keep S. Unchanged players always retain S.
Primary mask 3 accepts only the first two changes, with timing.
Also evaluate plain inputs. Mask 0 is E418 and mask 15 is E493.
Masks do not depend on target rating or any other player at scoring.

For each action class report counts, total and per-band contribution
to mean error change, improvements, losses and further reductions
from R. Verify the four changes add exactly to the overall E493
effect versus E418. Report both raw and 50-point grid metrics.
Compare mask 3 against S with 5,000 within-band paired player
resamples on displayed error, held predictions fixed. As a limit
diagnostic count how many of all 16 masks meet both beginner targets,
then E418 average gates against three-game mean B and no loss against
R in either intermediate band, then zero further or rounded-tie
reductions against R and B, then 100 per band. Require both scales
together. Never select a mask from observed labels. These masks
cannot restore any inherited already-low reduction from B to R.

## Replay

Run ./research/experiments/E494-step-reach/replay.ps1 -Revision
with frozen hash, E281_SOURCE and ignored E415 and E489 paired caches.
One logical CPU with 6 GiB heap, target under three minutes per
export and 15-minute limit. Resume by rerunning from cached inputs.
Keep JSON under 4 MiB. Verify identical receipts, normalized records
and results across two clean exports. No downloads, engine searches,
July inputs or production changes.
