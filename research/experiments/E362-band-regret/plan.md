# E362 · Training against the weakest rating bands

2027-01-01. Development only. No engine searches, new sources, holdout
panels, changes to Peers, accuracy or production.

## Question

Fixed weighting helped beginners at the expense of intermediate
estimates in [E344](../E344-persistent-errors/RESULT.md). Screening
after training left too few beginner candidates in [E356](../E356-joint-safety/RESULT.md).
Test a single alternative that updates training weights to emphasize
the bands farthest from the desired error reductions at each stage.
Compare to the identical fit with fixed weights. No additional veto,
threshold search, recalibration or post hoc choice of rounds.

## Inputs and comparison

Reuse E347 training-only admission, D001 D002 train preflight, E325
June features, E344 P controls, E321 plain H and E315 three-game
direct average B. Pin E344, E325 and E321 inputs, replay records,
membership, code and model proofs. Reproduce control tables. Use only
E344's 198 persistent inputs. Commit plan and source first, fit on
10,445 June training players including the 445 supplements and freeze
the fitted models before any evaluation. Measure on 2,317 distinct
June calibration players with the original sampling weights. Both
roles are reused. True bands, account rating y (pre-first-game),
sample status and targets affect training weights and evaluation
only. No opponent rating, outcome, clock readings or account at
prediction. All comparisons use the same frozen SF19 observations.

## Loss and weights

Use six starting bands split at 800, 1000, 1400, 1800 and 2000.
For an error e let h(e) be e²/100 up to absolute error 50 and
|e|−25 beyond that. For prediction v define a per-player cost

    c(v) = h(v−y) − h(B−y) + I[grid(B) ≤ grid(y)] h(max(0,B−v)).

The last term penalizes downward movement on already-low or tied
estimates, including grid ties. It is not a hard constraint. A raw
low estimate always qualifies since the grid is nondecreasing. Use
the 50-point grid and full precision for training. In each band
compute its mean cost, adding a fixed target in the two beginner
bands equal to half the positive part of the mean h(B−y)−h(H−y).
Call the six resulting shortfalls r. Training uses a smooth surrogate.
Final gates always use ordinary absolute errors and true further cuts.

Give 25% of total mass equally to the 10,000 general training players
and 25% equally to the six bands, uniform within each including
supplements. The primary assigns the remaining 50% in proportion to
exp((r − max r)/25) by band. This is the derivative weighting of
25 times log-sum-exp of r/25. A 25-point gap is half a display step.
The control assigns the remaining mass uniformly across bands. Keep
the same penalty in each. Weights sum to the training player count.
Neither input selection nor prediction uses the true band.

## Implementation and tests

Start at B. Fit 240 deterministic residual trees, depth four, learning
rate 0.05, using 31 unweighted quantile boundaries from training only.
Use the E322 split gain with ridge 10 and at least 40 actual players
per child. Recompute the weights every round. Use negative cost
gradients multiplied by 25, half the 50-point scale because two
penalty terms can vary together. Log band costs, shortfalls and
weights at rounds 0, 60, 120, 180 and 240. Verify exact prediction
replay and train-only feature schema. Include finite-difference and
leakage tests, and reject missing bands.

Report E322 paired error, bias, harms and intervals on raw gains
(5,000 fixed-mix player draws, seed 322, no refitting). Compare
primary against B, fixed control, original P and shipped SF19.
Keep both scales and each beginner and intermediate band separate.
Require E336's complete development screen against B and H, both
intermediate bands matching or beating B and shipped on raw and
displayed MAE, and positive raw gain over fixed weights below 2000.
Any failure retains B. Passing only motivates a future independent
check. Do not select the fixed comparator.

## Reproduction

Use one logical CPU and a clean export per stage. Compare provenance,
model and aggregate digests. Check first 36 training inputs before
the remaining fit. Time budget 30 minutes per pass, 16 MiB retained
per pass. Keep ignored receipts and checkpoints.

~~~powershell
$frozen = git rev-parse HEAD
$study = 'research/experiments/E362-band-regret'
node --test --test-concurrency=1 "$study/*.test.mjs"
& "$study/replay.ps1" -Stage main -Revision $frozen
& "$study/replay.ps1" -Stage replay -Revision $frozen
~~~
