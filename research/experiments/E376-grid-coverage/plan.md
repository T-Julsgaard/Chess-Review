# E376 · Can usable rating ranges be learned on the display grid?

2027-01-01. Development only, no production or point changes. Keep
the three-game E315 direct average B unchanged. [E374](../E374-inverted-ranges/RESULT.md)
covered more beginners but dropped too many displays. Establish how
often an 800-point range could possibly include both B and the
recorded rating. Then test a predictor trained to choose endpoints
on the display grid from the outset. A limit on width cannot itself
establish coverage.

## Evidence and hindsight

Follow [admission](admission.md) on D025 June only. Reproduce the
complete E357 and E374 controls and underlying data proofs. Use the
10,000 general training players and 445 additional training beginners.
Compare on the 2,317 other calibration histories used by E374.
Forecast inputs are B and H (E321 plain, trained on triples).
These external fits precede D025. Use no other signals at prediction,
including rating, identity, sampling group, outcome or June learners.
The target y is the recorded Lichess blitz rating before game one.
This retrospective diagnostic is specific to repeated close matches.

The shortest possible outward interval containing B and y has width
50 × (ceil(max(B,y)/50) − floor(min(B,y)/50)). Count widths over 800,
splitting by miss direction, by each of the six bands with thresholds
800, 1000, 1400, 1800 and 2000. The remaining fraction bounds possible
coverage for **any** always-shown range on this grid retaining B.
This bound grants perfect knowledge. It does not show a rule can
achieve it. For selective display also bound shown coverage if a
perfect chooser could show just max(100,ceil(n/2)) cases per band.
Keep missing support explicit. This bound ignores all other
requirements. No audit outcome changes the fitting procedure.

## One trained comparison

Fit partitions on the general training participants only. Create ten
bins at the deciles of B, then five bins at quintiles of H − B inside
each. At fraction p take observation ceil(np), one-based, ties to
the lower bin. Require general players in all 50 cells. Route later
players through those frozen thresholds.

For each cell enumerate the same 136 options. Start at the grid mark
at or just below B. Choose left and right extensions in 50-point
steps with left ≥0, right ≥1 and sum ≤16. Include both neighboring
marks even when B is already on the grid. Consider narrower widths
first and then smaller left extensions. Use the shortest left
extension on a tied width in the unpenalized fit. All predictions
include B. Do not truncate at rating boundaries or alter a fitted
interval after seeing a reference rating.

1. For the control, minimize average cost among ordinary training
   players. Cost is width plus 20 times distance outside. Select the
   first minimum in menu order. This step ignores all supplements.
2. Starting there, add the sum across bands of 10,000 times the
   squared positive part of (fraction missed − 0.10). Include all
   supplements with one vote inside their own band only. A 10-point
   percentage shortfall in one band costs 100 units. This is a soft
   aggregate penalty. Sweep cells in increasing order of B bin then
   displacement bin. Exhaustively minimize the full objective in
   each coordinate, accepting only reductions above 1e−9. Keep the
   current action over ties, then the earliest improving minimizer.
   Stop after a sweep with zero changes, fail after 100 sweeps.
   This yields a local solution without a global optimality claim.
3. Lock and serialize the 50 choices and all routing thresholds.
   Check exact prediction parity after a JSON round trip. Record
   the cost and all six miss counts for each sweep. No alternatives,
   tuning, outcome-based rerouting or fallback to a control.

## Evaluation

Use [E357](../E357-strength-ranges/plan.md) for all coverage,
denominator and uncertainty rules. Compare both new arms plus E357
disagreement, pooled H and E374 inversion at their **outward grid
endpoints**. Include withheld attempts when computing all-player
costs. In these comparisons the inherited `raw` and `all` keys
both refer to grid endpoints, so paired gains compare like with like.
Existing controls used other June calibration folds. Their data
efficiency differs from the direct grid fits. Only the comparison
between the new arms isolates the penalty.

Require coverage ≥85%, mean width ≤800, availability ≥50%, 100
actual displayed histories and ≥85% displayed coverage for both
sample and design weights across all required groups. The new
estimates always display by construction. Require positive average
cost gain below 2000 with no cost loss in either intermediate band
against each comparator. Do not combine band results to waive a
failure. Include both tails, common displays, mean costs and
5,000 fixed-mix paired draws (seed 322). The 45 available players
below 800 cannot satisfy support. These descriptive checks on
repeatedly explored June data omit uncertainty about training the
model and adaptive study selection. No independent confirmation,
human review or deployment follows from this test alone.
