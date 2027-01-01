# E353 · One-game strength with a monotone response to loss

2027-01-01. Development only, no deployment or changes to game analysis.
[E348](../E348-response-attribution/plan.md) isolated declines when
replacing the most costly decision by a top move with the rest of the
board evidence fixed. The second-largest loss was prominent. Retain
order statistics but constrain how every loss enters the estimate.

## Data boundary

Use only [D025](../../datasets/D025-population-histories/README.md)
June 2026 first games. Start from the approved D001 D002 training
permission, E325 frozen features, June sparse nonforced SF19 Lite
20,000-node scores and E348 controls. Validate provenance, both
registrations, hashes, ordering, legal moves, side, query agreement,
eligibility and sampling weights. Compare all 118 unmodified fields
and the E315 score with E325. Older games, scores, identities and
future game features supply no predictors. Verify all three games
only for membership, chronology and disjointness. Do not expose
July or August game or evaluation inputs.

Use 10,000 general fit accounts at unit weight and 445 targeted
beginner accounts at quarter weight. Rebuild only fit rows from the
joint June feature archive. Serialize and hash the one fit before
opening calibration game or score files or rebuilding calibration
rows. Use the fixed 2,317 general calibration histories only for
evaluation with inverse sampling weights restoring 8,000 histories.
No tuning, calibration offsets or candidate selection. Both roles
have been examined in earlier studies including E325. These results
cannot establish independent confirmation.

## Model

One first-game example per focal player. Predict their pregame blitz
rating. Input is a whitelist of E290 board features excluding clock
and time control, fixed root characteristics and E285 decision loss
L, the larger of mover-relative expected point loss under WDL and
the calibrated public score curve. No player or opponent rating,
account, outcome, peer statistic, time, later game or E315 output
is a prediction input. This permits board habits inferred from the
played game. Results are conditional on that game and its length.

For fixed board evidence use the mean, mean square, mean square root,
rates above fixed thresholds, largest four losses and mean adjacent
minimum. Compute summaries over the whole game and fixed early,
later, contested and one-sided subsets as specified in model.mjs.
The first term is a fixed penalty of 300 times whole-game mean L,
so eliminating a 0.1 loss among 30 decisions gives one point before
any learned steps. Add the weighted mean of rating plus that penalty
on fit players, then 240 shallow trees at rate 0.04. Each tree can
split twice on fixed context. At any node it may terminate with one
downward loss step. Fit steps by weighted residual variance reduction
using 32 empirical bins and at least 40 players in each child.

Use negative gradients of Huber loss at 250 points plus a Huber
penalty on excess absolute error relative to E315 direct, also at
250. Its multiplier is one, plus one at 1000–1799 and one for a
prediction below target when E315 was already at or below target.
The comparison and rating are training labels only. This soft cost
does not ensure protection for an unseen player.

For any fixed context, each path reduces to a constant or one
nonincreasing function of a single loss summary. All summaries are
nondecreasing in each L, including sorted order statistics and
adjacent minima. Therefore lowering any L with every other L fixed
cannot lower the sum. The mean term makes a strict reduction improve
the raw score in exact arithmetic. Rounding can hide gains. No such
claim applies to a new legal sequence, a changed best root, or
conflicting evidence that leaves the maximum loss unchanged.

## Paired evaluation

Compare against E315 direct and shipped SF19 Moves only. Evaluate
strength error on every original first game, including games without
eligible interventions. Use the unrounded rating as target on both
raw and clipped 50-point grid scales. Report MAE, signed error,
improvements, ties, harm, large harm and further cuts. Count a
further cut when lowering a baseline already at or below the target,
including equality and using the target grid for displayed safety.
Report weighted rates, sample counts, mass and effective sizes.
Use E324 paired resampling by player at fixed band mix, 5,000 draws,
seed 324, for descriptive MAE gains. No rare-event guarantees.

Separately repeat E348's earliest largest loss of at least 0.10
within 1e−12, replacing only that decision with its original top
score. This is a fixed-evidence perturbation, not another chess
game. Score all three methods again. Report raw and grid increases,
ties, declines, severe drops and mean changes. Verify E348 below
2000 counts (2,068 eligible, 104 E315 raw and 25 grid declines).
Report below 800, 800–999, 1000–1399, 1400–1799, 1800–1999,
2000–2499, below 1000, 1000–1799, below 2000 and overall.

The response check requires raw gains on every intervention, zero
visible declines and at least the E315 and shipped visible increase
rates below 2000. Separately require lower MAE in each beginner
band, no worse MAE at 1000–1399, 1400–1799, 1800–1999, below 2000
and overall, and zero further cuts overall. Apply these conditions
on both scales versus E315 and separately versus shipped. Require
all tests for a positive development recommendation. Report failure
even when the structural response is correct. Missing support
cannot pass. No correction based on these evaluation outcomes.

## Verification

Run the committed main and replay exports sequentially with one
process, no new searches, pinned preflights and approved snapshot.
Check pilot projection after 36 first games per role. Budget two
hours per export and 64 MiB retained outputs. Expect roughly
5–25 minutes per export. Compare receipt, code, frozen input,
membership, fitted model, observation and aggregate digests. Retain
no per-player predictions. Record failures before revising.
