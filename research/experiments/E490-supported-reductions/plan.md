# E490 · How much of a lower estimate survives refitting?

2027-01-02 · D025 June general fit, no new training or engine work

[E489](../E489-training-stability/RESULT.md) could not prevent
1,654 further reductions inherited from the timed rank stage.
Test the earlier stage itself. Does the portion of a reduction
that remains after every training deletion contain fewer errors?
Use every E489 held prediction including players who were never
candidates for E418. No new searches, July players or score changes.

## Rules

Use the identical 10,000 general histories, exact target before
game three, and the 50-point display. B is the mean of three E315
predictions. For each of the two stages separately use the original
prediction and four E489 refits. Stage one predicts E414 rank R.
Stage two predicts E418's protected choice between R and history
H, with each refit using its own rank, eligibility and decision.
Use the timed models with plain fallback as primary and plain alone
as secondary. Verify E415, E418 and E489 results and both E489 caches.

* Original and full veto of decreases are controls.
* Direction control keeps a decrease only if all four refits also
  land strictly below B on the raw scale.
* Primary keeps the closest prediction to B among all five when
  all are below B. Otherwise keep B on decreases. Any original
  prediction at or above B stays unchanged in every arm.
* Apply each rule once on raw values then round. Do not select
  thresholds or optimize from held outcomes.

## Checks

Report improvements and losses against B and the unchanged rank
on both scales by band, plus a decomposition of reductions that
start at or below target. Distinguish fewer such reductions from
shortening ones still present. Track removal of genuinely beneficial
changes, losses of at least 100 points and cuts from rounded ties.
Require zero further cuts or cuts from a rounded tie versus B and
R, the original half-history targets in each beginner band, both
intermediate means at least as good as both B and R and E418's
other average protections. Keep the 100-player minimum. Compare
the primary rule with its unchanged stage using E386 paired player
intervals on displayed errors (5,000 draws within rating bands).

Test whether refit variability identifies unsafe cuts on the same
displayed B and end prediction, clock support and held fold. Pair
adjacent original raw reduction sizes inside each such group,
then original order for ties. Never use targets for matching.
For discordant outcomes measure how often greater spread of refit
predictions identifies the unsafe cut, with half credit for ties.
Compare to the smaller original raw reduction. Also test the
smaller fraction of the raw reduction surviving all refits,
as a separate indicator for the proposed rule. Follow E489 pair
bootstrap and support checks. Primary test is the fraction on
timed rank, requiring at least 100 discordant pairs and 95% lower
bounds above chance and above the size control. A positive
diagnostic alone cannot justify deployment.

## Replay

Run ./research/experiments/E490-supported-reductions/replay.ps1
-Revision with frozen hash, E281_SOURCE and ignored E415 and E489
held results. One processor, 6 GiB heap, target under two minutes
per pass, 15-minute limit. Compare normalized records, receipts,
reports and forecast bindings across two clean archives. Keep
tracked JSON under 4 MiB total. Restart interrupted comparisons
from verified caches. No performance marker or production change.
