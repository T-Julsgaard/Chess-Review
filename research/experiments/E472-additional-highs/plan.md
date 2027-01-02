# E472 · Do additional high signals identify strong third games?

2027-01-02 · D025 June development · Account-free marker diagnostic

[E471](../E471-prior-performance/RESULT.md) lost useful low signals in
both beginner samples. Assess one alternative. Preserve all unconditional
high and low signals. For a neutral game only, add a high if the joint
percentile reaches the same upper decile. Never replace a low, change
a rating or use an account rating for the marker. Evaluate after
matching the complete E471 report.

## Checks

Use the identical folds, chronological game order, references,
E467 corrections and primary five percentage point comparisons.
Confirm E471 counts for both tails and no change in prior flags.
Separate retained, omitted by joint, added and conflicting highs.
Keep sample and starting bands separate, with descriptive combined
general and under-1000 summaries.

* Count favorable and opposite movement relative to both earlier
  games pooled, and separately relative to each earlier game in
  the same direction. Score the third game alone using the two
  sides of E314's exceptional test. Clean means zero corrected
  adverse decisions in at least 20. Adverse means two or more
  and at least 10% of decisions. Retain all other cases. Also
  report any realized loss and missed or offered mate.
* For each added high, hold its third game fixed and replace its
  baseline with every other player's pooled first two games in
  the same sample and starting band, weighting alternatives equally.
  Report expected favorable and opposite counts. This tests how
  much the apparent improvement relies on the player's own prior
  history. It cannot identify a causal effect.
* Use the identical new-high budget within each band and sample to
  take the strongest previously neutral games by unconditional rank.
  Weight ties at the boundary fractionally so total mass is exact.
  Compare third-game-only clean and adverse counts, overlap and
  favorable and opposite directions. This is a retrospective
  comparator only. Never inspect tactical outcomes for selection.

## Decision and reproduction

Require unchanged baseline coverage and exact preservation of both
tails. Require at least one added favorable direction below 1000
in each general sample and no added opposites or standalone adverse
games in any general band. Require at least as many standalone clean
games as the equal-volume control in each such band. No threshold
search. Descriptive only, with no formal inference from sparse cells.
Even passing warrants separate validation only. Do not use any July
data, change production or alter either Elo forecast.

Run `./research/experiments/E472-additional-highs/replay.ps1 -Revision <full freeze hash>`
with E471 inputs. Two clean exports on one processor, 6 GiB heap,
synthetic tests first, inherited pilot and 1800-second limit per pass.
Expect under three minutes each and under 4 MiB per tracked file.
Restart interrupted runs in new exports. Verify normalized records,
receipts and results on both passes.
