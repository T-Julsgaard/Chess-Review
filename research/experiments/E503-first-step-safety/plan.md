# E503 · Learn when to skip a first step

2027-01-02 · D025 June fit only · research diagnostic

[E502](../E502-rank-quotas/RESULT.md) found that preserving the
[E499](../E499-band-cost/RESULT.md) volume within displayed ranks
forces harmful cuts. With access to the true targets and freedom
to withhold cuts there was a joint solution. Test whether a model
can identify such decisions for individual players. Unlike E421,
directly predict the joint event for one fixed step on both scales.
Unlike E501, let the model abstain regardless of other held predictions.

## Fixed design

Verify E501 run and replay metadata, feature and decision cache hashes,
nested E493, E497, E499 proofs and all E501 downward scores. Reuse
the same 10,000 general June histories, held folds, valid-clock training
and plain fallback. Compare 3,519 timed opportunities primarily,
3,566 plain separately. Use the same raw interpolation and exact
pregame blitz rating before game three. A safe cut starts strictly
above target on both scales, avoids a rounded tie and increases
neither raw nor displayed error versus rank R.

Fit a binary linear probability model with E418 standardized ridge
penalty 0.05, one vote per eligible training player. Use E501 summary
features plus raw step length and, for the timed model, the 12 clock
features. Clip scores to [0,1]. Exclude the outer fold and each
training player's own fold from their input forecasts. Test
serialization and reversal of held labels. Skip unless the score
exceeds two thirds, pricing an unsafe change twice as heavily as a
safe one. This is a fixed exploratory preference, not a probability
guarantee. Report the equal-cost halfway rule for context. No tuning
or comparison to July.

## Decision

Measure absolute error saved per eligible player against R for a
single 50-point displayed step. Report raw and displayed gains, safe
and unsafe decisions, missed opportunities and further cuts. Decompose
differences from E499's first step into added and dropped contributions.
Match the primary volume within held fold and clock availability
using the original E501 summary and clock signed-benefit predictions,
and the new safety model without extra clock columns. Plain has the
E501 summary comparison alone. Tie by ascending general ordinal.
Reproduce E499's original first-step statistics against E501. Use
paired 5,000 player resamples as in E501 (seed 501, 95% percentile,
fixed decisions, minimum 100).

Require zero unsafe cuts, both E499 first-step beginner means retained
on both scales, both intermediate means at least as good as R on
both scales and a positive lower bound on overall displayed gain
against each matched control. Passing would justify further testing
only. These comparisons do not address inherited reductions from B,
more than one step, performance in one game or promotion.

Run replay.ps1 -Revision <frozen commit>. Sequential clean archives
with verified preflight, one logical CPU and 6 GiB Node heap, budget
15 minutes and 4 MiB output per pass. Compare receipts, results and
normalized records. No downloads, engine calculations or production
changes.
