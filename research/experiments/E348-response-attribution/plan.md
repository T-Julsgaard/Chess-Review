# E348 · Why can E315 fall after a better decision?

2027-01-01 · Research only · [E341](../E341-move-response/plan.md)
· [E325](../E325-population-histories/plan.md)

## Question and sample

E341 reported drops in the E315 direct score after correcting one
decision. Does that behavior repeat on a disjoint sample? Which
inputs to the frozen predictor account for those drops? This checks
a response to artificial evidence. It does not measure estimation
error against true playing strength, or how the rest of a game
would change. No refit, new search, threshold tuning or runtime changes.

Use the first game per focal player of D025's 2,317 June calibration
histories. E325 and other earlier studies exposed these players for
other questions. They are separate from E341 players and E315 fitting.
The common previously reproduced June feature archive contains both
roles. Use calibration rows only, and open only the June calibration
game and score partitions. No July or August game or evaluation inputs.
Verify the E325 registration, design, ordered score signatures, models,
code, receipt and feature archive. Compare all 118 unmodified fields
and the E315 direct prediction against the frozen first game for every
history. Check source identities, all three game ratings and ordering,
side, legal and sparse score alignment and shared root consistency.

Reproduce E341 with identical cached 20,000-node SF19 evidence. For
each focal nonforced decision take the larger mover-relative loss
from expected WDL and the calibrated public curve. Keep the earliest
maximal loss if at least 0.10 within 1e−12. Call E341's intervention
to replace that one decision by the top move and singleton score.
Keep positions, time control, board features, later moves and all
other observations fixed. This is not a legal alternative game.
Rebuild all affected scores clock-free. Retain every eligible first
game without peer-support restrictions.

## Attribution

Use the exact 16 coalitions formed by swapping four groups of input
fields from original to corrected values. The groups are the E284
style-adjusted baseline, shipped SF19 Moves only, E315 sequence
summaries, and all remaining features. Assert that the board fields
and E284's independent board estimate do not change. The E284
candidate itself can move via E283. Check the original and corrected
endpoints independently. Compute exact Shapley values as the average
marginal change over block orders. For the display apply the clipped
50-point grid to every coalition before computing those values.
Require sums to match the total score change within 1e−7.

Also compute raw feature contributions within each block by averaging
over block orders and orders inside each block (Owen values). In each
tree, every reachable leaf imposes binary before/after requirements
on at most four split features. Count only orders in which other
required blocks and features can be on the specified side when the
feature changes. Contradictions contribute zero. Sum over leaves and
trees, and verify each block total against independent coalition
rescoring. This attributes the fitted function's response. Mixed
feature vectors may be unrealistic, and attribution is not a causal
effect or a proposed repair.

## Measures

Primary population is all eligible first games below 2000. Separate
below 800, 800–999, 1000–1399, 1400–1799, 1800–1999 and 2000–2499.
Report the full sample, below 1000, 1000–1799, and below-2000 cuts by
10–19, 20–39 and 40+ decisions and by loss below 0.25 or at least
0.25. Count unchanged WDL, perfect original quality and zero opportunity.
Restore original inclusion weights within each group. Report sample
counts, weighted mass and effective sizes. Do not equate this sample
of active close-match blitz players to extension traffic.

Compare E315 direct, E284 candidate and shipped before and after,
raw and displayed. Report increases, ties, decreases, drops of at
least 100 points, mean change, worst decline and raw drops hidden
on screen. A single observed decline establishes that a reversal
can occur on this panel. For below 2000 report paired E315 minus
shipped reversal rates with E324 fixed-mix player resampling (5,000
draws, seed 324). Suppress interval claims for zero-event contrasts.
This is descriptive and does not estimate unseen rare-event risk.

For reversals and severe reversals, show average signed contributions,
negative contributions and their share of gross negative movement,
plus cases where reverting one block removes the decline. Also count
new reversals this would introduce outside the original drops. Report
raw within-block feature contributions for declines on either scale.
Keep the raw and rounded changes distinct. For each stage check how
E284 and shipped themselves changed on the E315 reversal subset.
Distinguish no qualifying changes from zero observed declines.

## Guard and reproduction

Run pinned D001 D002 training preflight and guarded permission for the
June development role. Commit first. Main and independent committed
export must match code, source, membership, model, observation and
aggregate hashes. One process and no engine work. Pilot the first
36 games before proceeding. Estimate 2–10 minutes per run. Cap at
two hours and 64 MiB retained aggregates per stage. Preserve commands,
receipt and environment. No per-game outputs.
