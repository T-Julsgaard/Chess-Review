# E364 · Limits of averaging two blocks of games

2027-01-01. Development diagnostic only. Freeze before opening
[E361](../E361-six-games/analysis.md) outputs. No refit, acquisition,
new engine search, product change, threshold selection or extrapolation
to other features. A lower bound on errors attainable by mixing these
two scores is **not** an estimate of irreducible chess-rating error.

## Pinned parent

Use both isolated E361 stage directories under D001 D002 training
permission. Require their committed records, code and environment,
receipt, model hashes, folds, original D017 membership, E298/E361
inventory and verification identities, engine protocol, E315 direct
parity and ordered score proofs to agree. Check gzip header, byte
hash and decoded digest before processing each ignored local cache.
Reconstruct E361's entire aggregate independently in each stage. If
either cache is absent or mismatched stop. Do not refit as a fallback.

Use identical exposed D017 players and E361 out-of-fold predictions.
Only the 1,500 unstratified players contribute to overall effects.
Also show that general draw below 2000, each original band including
supplements and separate 1800–1999 and 2000–2499. Use initial rating
for all subgroup labels, even in drift checks. General-only bands
and individual fold signs are diagnostics. Do not treat 57 players
below 800 as satisfying E297's minimum of 75.

## Question and exact checks

Let A and L be each player's raw means in games 1–3 and 4–6.
S is E361's sequential mean of all six. Target y is the unrounded
pregame-one rating. The main method is E315 direct. Compare E284
base and shipped SF19 separately, without mixing methods.

1. For a convex combination (1−w)A+wL, 0 ≤ w ≤ 1, project y onto
   the closed interval between A and L to obtain P. P minimizes
   absolute error for that player, even among policies that know y
   and may choose a different weight for every player. The residual
   is the distance from y to that interval. Grid(P) is also optimal
   after E285 clipping and rounding in 50-point increments. If y is
   inside the interval then its nearest grid value is reachable.
   Otherwise the nearest endpoint is optimal by monotonicity and
   nearest-grid rounding. Verify both claims separately. Report
   the unavoidable grid quantization error separately from distance
   beyond the grid optimum.
2. On each scale count a harmful-direction cut if A is already
   at or below y and an upward push if A is already at or above
   y. Include equality and apply the grid to **both** A and y
   for these displayed checks. As P lies between A and y it
   satisfies both per-scale directional guards, including ties.
   Also report two stricter variants. A common veto prohibits
   even a hidden raw step in the wrong direction under either
   baseline test, including a grid tie. A visible-only veto also
   disallows any hidden raw change. Under a grid tie only staying
   is feasible under the common veto. When P cannot visibly move
   and the common veto permits the direction, the interval ends
   before the first favorable display step. In both cases staying
   is optimal among permitted actions. No oracle can be used as
   a predictor or evidence of prospective safety.
3. For **one shared weight**, count players for whom moving
   toward L immediately violates a raw guard. A single witness
   forces w = 0 for that direction of protection on this sample.
   Give the display-only admissible weight interval as a separate
   diagnostic. Downward movement from grid value G first changes
   the display strictly below G−25, so equality stays. Upward
   movement changes it at G+25, including equality. Respect
   clipping at zero and 5000. Compare rational bounds exactly for
   the binary64 inputs. Retain the endpoint's inclusion flag.
   Do not choose or evaluate a fitted weight.
4. Decompose the observed absolute error gain of S versus A.
   With a and l the endpoints on the chosen scale, the two terms
   for their arithmetic midpoint are (|a−y|−|l−y|)/2 and
   min(|a−y|,|l−y|) when the endpoint errors have opposite signs,
   zero otherwise for the latter term. Thus a gain can come from
   cancellation even when later estimates are no better.
   Add the difference between error at the endpoint midpoint
   and error at the scaled raw midpoint, then the small residual
   to scaled S, including any exact rounding-boundary change.
   Check the identity per player. Never force S into the interval
   to hide a floating-point boundary. The oracle bounds mixtures
   of A and L, not arbitrary numerical summation artifacts.

## Reporting and uncertainty

Give observed and attainable gains versus A, remaining error,
same-side high and low errors, opposite-side cancellation, ties,
already-low cuts, already-high raises and at least 100 points of
extra absolute error. Recalculate both blocks, S and the oracle
against the game-four rating on the same initial-rating groups.
Report the change of target, change in gains and drift in the
recorded rating. This is a sensitivity analysis. The game-four
label may reflect the earlier games.

Use E297's 20,000 paired whole-player bootstrap draws, seed 297
reset per sample, central 97.5% descriptive limits for primary
direct effects, harms and drift. Keep each player's two blocks,
both targets and both scales together. Suppress limits on constant
event rates and missing or single-player groups. Overlapping folds
and reuse preclude independent generalization. Distinguish E297's
five-point band tolerance from a stricter zero-loss comparison.
An interval crossing a boundary gives no evidence that the margin
is satisfied. Neither screen certifies safety.

If the raw oracle gain misses E297's 10-point general goal, no
mix of these blocks can meet it on this sample. Separately, a
single already-low raw cut witness rules out any positive shared
weight with zero such cuts. Never use a favorable ceiling to select
a weight. Require identical aggregates and proofs across isolated
exports. Budget 1–5 minutes per export, one CPU, at most 30 minutes
and 16 MiB retained summaries per export. Keep the parent scores
local and ignored. Retain no individual effects.
