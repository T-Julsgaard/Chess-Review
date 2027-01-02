# E492 · Can unrounded forecasts explain the assignment advantage?

2027-01-02 · D025 June fit · diagnostic only

[E491](../E491-matched-forecasts/RESULT.md) compared the E490 display
adjustment with the same adjustments randomly assigned inside groups
with equal displayed start B, endpoint, clock availability and fold.
It left one point of unexplained gain on the timed history switch.
[E426](../E426-raw-evidence/RESULT.md) considered a different action,
assigning the full higher display to one member of a pair.

## Control and audit

Reuse all 10,000 general June histories and E491 cells. B averages the
three E315 forecasts. Endpoint is E418 protected switch or E414 rank.
Reconstruct E490 closest displays from the verified E489 archive and
check observed aggregates against E491 before comparing alternatives.
Keep displayed nondecreases fixed. Use actual rating immediately before
game three for scoring only.

1. Within each group sort the E490 adjusted displays. Give the highest
   display to the player with the highest unrounded midpoint of B
   and endpoint, and so on. Order exact ties by E415 input index.
   Also test ordering by B and by endpoint alone. Preserve the full
   histogram. Report displayed absolute error gain versus endpoint,
   further cuts from B at or below target, point cost, helpful cuts
   removed and severe losses of 100 or more vs B. Count changes
   relative to the E490 assignments by band. Compare with E491's
   exact shuffle expectation.
2. Within each group form disjoint pairs with distinct E490 displays
   where raw B and endpoint each differ by at most 12.5 (a quarter
   display step). Sort eligible edges by smaller maximum difference,
   then smaller sum of differences and then lower input indices.
   Accept edges greedily when both players remain free. For each
   matched pair compare total absolute error with its displays swapped.
   Count wins, losses and ties and the difference in already-low cuts.
   Average points saved per paired player. Give a 95% percentile
   interval using 5,000 resamples of pairs, seed 492.

Primary arm is timed switch, secondary timed rank and both plain arms.
For each ordering compare E490 against the control using 5,000 paired
player resamples within true bands, held assignments fixed, seed 492.
Require at least 100 differing displays to interpret each contrast.
Flag residual evidence only if the primary overall lower bounds exceed
zero for all three orders and the close-pair audit with at least 100
pairs. Shared training fits, order assignments that depend on the
other forecasts and remaining raw differences limit inference. No
claim of causal attribution, fresh validation, a deployable sorting
rule or a change to the original gates.

## Replay

Run ./research/experiments/E492-raw-order/replay.ps1 -Revision at the
frozen commit with E281_SOURCE and verified paired E415 and E489
caches. Use E416 admission, paired records and aggregate hashes for
E418 and E489–491. No new fits, searches, calibration or July data.
Use one processor with a 6 GiB heap, target under two minutes per
export, limit 15 minutes each. Restart from caches. Require matching
receipts, normalized records and results in two clean exports. Aim
under 4 MiB tracked JSON. No production changes.
