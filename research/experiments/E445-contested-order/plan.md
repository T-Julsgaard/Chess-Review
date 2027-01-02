# E445 · Cost of mistakes while the game is contested

2027-01-02 · D025 June development only · [E444](../E444-judged-volume/RESULT.md)

## Question and scope

E444 found no 800–999 advantage from the rating blend at the observed
feedback volume. Test the mean cost across decisions where the best
choice still leaves a competitive game. E441 considered a binary count
early in the game. E371 computed means separately by scale and included
already winning positions. Here each decision contributes the smaller
of its two nonnegative expected-point losses. Test continuous ordering,
without tuning a cutoff, on the same D025 histories and proxy pairs.
This is development evidence, with prior overlap in reference tables.

Reproduce E444's complete result before comparison. Use the same E441
and E443 verified June caches and only judged E377 low games. Keep the
calibration, five-fold general fit sample and additional beginners separate.
Group by first rating using E444 bands below 1800. Rating for the blend
is the pregame rating. No account IDs, outcomes, tactical labels, peer
pair membership or game results enter ranking scores.

## Matched comparison

Use E441's joint loss arrays, with zero losses retained. Contested
decisions have best expected points in [0.10, 0.95) on both scales,
with E441's lower numerical tolerance. Require five such decisions.
Freeze E440 choices on games below this count, counting any low flags
in every method's denominator. Rank the remaining E377 lows with
exactly E440's retained volume for the group. Fractionally share ties
within 1e-12. Compare four orders, starting with the most plausible low.

* Smaller E377 maximum original percentile (primary control).
* Smaller E440 maximum blended percentile (must reproduce its count).
* Larger joint mean loss on all nonforced decisions.
* Larger joint mean loss on contested decisions (primary candidate).

Primary gain is additional flags on the tactically worse game per 100
flags against the first order. Also compare to E440 and the all-decision
mean, report replacements relative to E440 and the change in worse
minus cleaner counts versus uncapped E377. These scores are conditional
on a judged pair. Operational retention and repeated-flag requirements
from [E443](../E443-peer-crossfit/plan.md) remain separate requirements
before any deployment. No test panel or production edits.

For a threshold-free diagnostic, AUC gives credit when a randomly
selected worse game outranks a cleaner one among eligible E377 lows
in the same group. Include same-player comparisons, count them, and
give ties half credit. Check against direct enumeration and count
strict reversals relative to the original ordering. Also inspect E440
vs E377 on the entire judged low pool including short games. These
are correlated comparisons, not independent observations.

## Screen

Use paired draws of whole players from the starting band, including
those without pairs. Recompute the flag budget, ties and ranking for
every draw, with tables fixed. Use E444's 5,000 draws and interval
convention with seeds 445, 545, 645 advancing by two per band.
Withhold intervals if fewer than 40 eligible players, missing draws
or coincident limits. Exceptional pairs are secondary point summaries.

In both general samples require at 800–999 at least 40 eligible players
and 20 with an eligible retained flag, positive primary gain with lower
95% limit above zero, positive AUC change vs E377, and positive gain
vs all-decision loss. Require no negative primary or AUC change in
either intermediate band. Require at least the E377 signed flag balance
in all four bands. Supplements and exceptional pairs cannot rescue
failure. Passing motivates a separate test of a deployable ranking.

## Verification

Run `./research/experiments/E445-contested-order/replay.ps1 -Revision <full freeze hash>`
from the root with E281_SOURCE and the inherited E441 run
`b211172807c54478982e384a4fbdee54` and E443 run
`34fc187cffff44bb9ad0e59bc212489c`. Require two sequential clean exports,
one logical CPU, identical results, receipts and normalized records,
and synthetic checks. Expect 1–2 minutes per pass with no engine work.
Stop above 900 seconds, 6 GiB heap or 4 MiB JSON per pass.
