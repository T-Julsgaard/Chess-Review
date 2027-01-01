# E347 · Safe correction capacity on June histories

2027-01-01. Research only. [E344](../E344-persistent-errors/plan.md)
defines the score families. This diagnostic concerns the original June
calibration players, conditional on their predictions and labels. Keep
the original E344 selection unchanged. No confirmation panel access.

## Question and sample

Can an eight-cell blend preserve beginner gains without lowering a
previously low rating, or increasing intermediate error? Distinguish an
optimistic in-sample bound, an actual in-sample witness, and a policy
trained without the evaluated fold. None is a guarantee for future users.

Use E336's guarded D025 train loader and the official D001 D002 training
preflight. Bind June's 10,445 fit histories and 2,317 natural calibration
histories to E325, E321 and E344 training records, replay records,
model and feature hashes, roles, membership and admission receipt.
Reconstruct E344 predictions and calibration rules. Check stored
calibration aggregates, including the original out-of-fold primary,
before calculating capacity. Use only the 2,317 calibration histories
for the analysis. Keep the 445 extra training histories out of the audit.
No new engines, fitted trees, game acquisition, PGNs or production edits.

B is the mean of three E315 direct forecasts. H is the E321 plain history
forecast. Shipped is the mean of the three SF19 Moves only scores. The
label y and band use the first pregame rating. Compare both E344 source
families separately, R (E325 full-weight residual) and P (E344 persistence).
Each family has one common Float64 coefficient per source band and
direction. Split the source at 1100, 1400 and 1700 as in E344. Use exactly
its arithmetic B + a(source − B), returning B and source at 0 and 1.
No combining sources or allocating at the true rating in a prediction.

## Gates for this diagnostic

Use design weights and absolute error against unrounded y throughout.
D rounds to the clamped 50-point grid. On every player forbid both
a raw cut when B ≤ y and a displayed cut when D(B) ≤ D(y), including ties.
This does not prevent overshoot from above. Track overshoots separately.

1. **rawB** requires positive raw improvement over B in each of below 800
   and 800–999, retaining at least half the positive raw H gain in each
   if any. Require nonnegative raw gains against B for 1000–1399,
   1400–1799, 1800–1999, all below 2000 and overall.
2. **bothB** adds the same requirements for displayed error against B,
   including half of positive displayed H gains. This directly audits
   the 50-point grid.
3. **bothBShipped** also requires nonnegative raw and displayed gains
   against shipped for every group above. Keep the directional veto
   relative to B for all three tests. Report harm against shipped too.

Require ≥25 calibration players in each of the five bands below 2000.
Report 2000–2499 separately. These are point-estimate conditions.
No inference from resampling the very labels used for the certificate.

## Finite-sample certificate

The domain is every vector of eight binary64 coefficients in [0,1] per
family. Check monotonicity at the special endpoint 1. Interior multiplication
and addition with a fixed signed difference are monotone in the coefficient,
as is the display. Thus safety in each downward cell is a prefix. Search
ordered nonnegative Float64 bit patterns to find its exact last safe value.
Verify the next value fails unless the cap is 1. Upward cells are unrestricted.
Report already-low and rounded-tie obstructions and any numerically tiny
safe coefficients. Use exact integer arithmetic for weighted sums of the
represented predictions, labels and weights. Only reporting converts
these sums back to ordinary numbers. Classify using exact comparisons,
including ties, before decimal conversion. Reported bound values are
approximations of the exact sums.

* Upper bound each band's possible gain by splitting [0, cap] for each
  cell into 128 closed contiguous subintervals including both endpoints.
  For each player relax the prediction to any score between the two
  endpoints. For displayed scores keep only grid points between the
  displayed endpoints. Minimize error in that interval independently
  per player. Sum within the cell, take the best interval per group
  and metric, then sum across cells. This permits inconsistent choices
  between players inside an interval and across objectives, so it can
  only overstate attainable gain. Also retain a coarser one-interval
  bound. Include every player, including those with no adjustment.
* Test the joint conditions by eliminating intervals that fail any
  necessary inequality even if every other cell delivers its best
  remaining gain for that objective. Repeat until a cell empties,
  an aggregate upper condition fails or no interval is removed.
  Any feasible vector would survive each round. Report elimination
  reasons and remaining counts. Nonempty cells alone prove nothing.
* Lower evidence is an actual feasible vector. Check B, all caps, caps
  limited to downward or upward cells, one active cell at a time, and
  each E344 coefficient vector of that source clipped at the safe caps
  with or without the upward adjustments. Include a gain-oriented
  witness assembled from each cell's best relaxed beginner interval
  at its midpoint. Record witnesses and the best verified minimum gain
  across both beginner bands among candidates preserving protected
  groups. Do not select any of them for deployment.
* A violated necessary upper condition certifies infeasibility for
  this sample and family only. A passing vector certifies feasibility.
  Otherwise report unresolved. A failed search is never a proof.
  Abort on a witness exceeding a bound or inconsistent decisions.

## Practical diagnostic

Using the original E344 player folds, calibrate the mixed unit-penalty
rule for each source and compute caps using only the other four folds.
Apply the clipped coefficients to held-out players. Compare to B, H,
shipped, raw sources, unmodified mixed rules and E344's whole-cell veto.
Include weighted and sampled frequencies and severity of further cuts,
harm, increases of at least 100 in absolute error, and strict downward
crossings. Report primary groups and both scales for both references.
Report these results separately from the eight-cell certificate. The five
policies can differ and cannot witness a single safe vector.

## Verification

Run the synthetic suite and freeze before accessing June. Use the same
source revision for two fresh exports, one CPU per stage. Keep receipts,
source and input hashes, command, seeds, environment and deterministic
aggregates under ignored research/runs/E347. Allow 30 minutes per stage
and 16 MiB per retained JSON set. Compare deterministic result digests.
No July data, August game records, model selection or shipment.

```powershell
node --test --test-concurrency=1 'research/experiments/E347-safe-capacity/*.test.mjs'
$frozen = git rev-parse HEAD
foreach ($stage in 'main','replay') {
  & ./research/experiments/E347-safe-capacity/replay.ps1 -Revision $frozen -Stage $stage
}
```
