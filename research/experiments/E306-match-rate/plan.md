# E306 · Can a first-choice count stand in for performance?

2026-12-30. Research on existing local main, no isolated research
branch or checkout available. [E305](../E305-rating-preview/RESULT.md)
made engine agreement prominent. A reader might compare the fractions
as grades. Before recommending that design, check how often the higher
fraction corresponds to the cleaner game relative to each shipped
estimate. No engine work, fitting, selection of thresholds, changes
to production or contact with players.

## Inputs and comparison

Reuse [D018](../../datasets/D018-independent-ranks/README.md) exclusively
as a diagnostic test. Same 5,160 games below 2500, 1,720 players and
961 pairs as [E299](../E299-independent-ranks/RESULT.md). Recompute
E293's largest gap in the E294 legal tactical adverse rate across
each triplet, minimum five points. This test has already been used
for other comparisons. There is no new independent confirmation.
Check the parent hashes, receipts, data provenance, engine evidence,
eligibility, group sizes, 388 equal rounded SF19 peer ratings and
three-game shipped strength errors against E299. Use the existing
E302 observation decoder and E305 summary directly.

Score one per pair if the cleaner game has the higher fraction
of first choices, half for a tie, zero otherwise. Compare to the
same rule for the published number rounded to 50. Use SF19 context
and Moves only, SF18 Moves only. Exclude SF18 context because
the fixed-node data lack primary depth evidence. Use the original
numbers even where E305 would hide one. Report the visible subset
separately. For the three comparisons give paired 20,000 player
bootstrap intervals with seed 306 and Bonferroni coverage 98.33%.
A fraction needs a positive adjusted lower bound on all three
comparisons to recommend it as a stronger signal. A primary gain
cannot alone validate using it as a grade. Also count ties,
strict reversals, reversals where the cleaner game trailed by
at least 10 percentage points in agreement, and opposite directions
across builds. Describe same-result pairs, the unstratified sample
and each E299 starting band. No subgroup claims of significance.

Across all games, measure how often E305 would withhold the SF19
peer number, including when fewer than ten decisions preceded
the ending. Separately count withheld estimates below, equal to or
above the rounded header and winners or draws. Check every warning
against the E302 strict condition. A withheld estimate is missing,
never treated as a better prediction. These games already have
ten decisions on each side so short games are outside scope.
One tactical criterion cannot establish playing strength, correct
sacrifices, user preference or quality of the original bot game.

Commit plan and code before scoring. Synthetic unit checks first.
Expect 2–5 minutes per pass with under 1 MiB new aggregate results.
Reuse the existing E299 inventory and allow about 1 GiB for its
isolated replay export. Repeat at the frozen revision. Keep both
receipts and compare untimed output hashes. No new searches.
