# E344 · Does a pattern of repeated mistakes help beginner estimates?

2026-12-31 · Research only · [Features](features.md) · [D025](../../datasets/D025-population-histories/README.md) · [D026](../../datasets/D026-fresh-confirmation/README.md)

## Why and when

E325's residual history model helped beginners but hurt both middle
bands. E336's safety filter withheld nearly all the improvement.
Can we distinguish a single collapse from persistent difficulty?
Can different weights protect the busiest bands? Freeze this protocol,
program, fitted rules and decision before opening any July numerical
evaluation. E335 may be collecting raw scores independently. July
membership counts are known. June supplies all fitting and calibration.
Earlier August aggregates informed the questions only. No raw August
access, reuse of August for fitting or individual outcome selection.
No engine settings, production scores or user interface changes.

## One primary intervention and its controls

Use 10,445 June fit histories, including all 445 additional beginners
at unit weight, exactly as E325 weight one. B is the mean of three
E315 direct estimates. Predict y − B with the same E322 booster.
Controls are B, current SF19 Moves only averaged over three games,
E321 plain H, and R, E325's frozen full-weight residual including B
and its span. Reconstruct R on June calibration and require agreement
with its committed MAEs. Never fit a second model on its in-sample
forecasts. Hold all three games of a player in the same role.

Add E321's ordinary tactical summaries to that residual training
to give T. Add persistence measures on top of T to give P. Preserve
these three raw scores. Compare P against T for the incremental
effect of persistence and T against R for the contribution of the
other tactical measures. All use E325's own pregame targets, features
and decision counts. The new models never see labels, results,
weights, recorded rating or actual rating band as a feature.

**Primary** is a partial correction from B toward P trained for mixed
absolute error and a unit downside penalty. The direction of P − B
and the level of P define eight fixed cells. Split P at 1100, 1400
and 1700. A tie always keeps B. For each cell predict
B + a(P − B), 0 ≤ a ≤ 1. Train a on June calibration only. For each
row take t = (y − B)/(P − B) and mass m = w |P − B|. Use the smallest
weighted median clipped to [0,1]. For downward proposals where B ≤ y,
add the penalty coefficient times m at zero. This penalizes the size
of a further cut, without certifying a safe direction. Empty cells
defer. Add fixed prior mass equal to ten general players each moving
by 100 points at a=0, scaled by inverse total general weight. Keep
the slight preference for no change on equal minima.

Use normalized natural sampling weights for half the loss. Distribute
the other half equally across the five observed bands below 2000.
Specifically w is the player's inclusion weight times
(0.5 / W + 0.1 / W_band) below 2000 and times 0.5 / W above,
with W and W_band the relevant training-fold weight totals. Require
all five bands in every training fold. Run diagnostic variants on R
and P, both natural-only and mixed weights and penalty 0, 1 or 4.
Also enforce an alternative all-or-nothing downward safety veto on
the mixed, unit-penalty model for each score. If a single training
player in the cell experiences a further cut on the raw or displayed
grid, set its coefficient to zero. This veto can still fail on unseen
players. No substitution for the primary.

## Separation and decisions

Use five folds of the 2,317 disjoint June calibration histories,
assigned by a deterministic hash of their ordinal position with
seed 344. Each action comes from the other four folds. Pool held-out
predictions, preserving natural sampling weights. This evaluates the
second-stage calibration in June. Its intervals ignore fold-training
variation and are descriptive. Freeze the same cell rules on all
2,317 players before July. Keep B as the selection unless the
primary passes all June gates. Confirm and report every rule on July
once without selection or retuning, even if the primary fails in June.

Apply the full E336 natural safeguards on both panels, including
100 natural July players by band through 1999, at least half the
positive H gain in both beginner bands, no worsening below 2000,
overall or in either middle or 1800–1999 band, and no raw or visible
further cuts anywhere, including supplements. Count ties. Use the
E322 5,000 fixed-mix player draws, seed 322. Require a positive
lower paired limit for primary improvement below 2000 and each
beginner group on July. Also report whether retention and all
protected point estimates can coexist before considering cut safety.
This is explicitly diagnostic and cannot override the safety gate.

Report every model's raw and displayed MAE and signed bias, cuts,
helped and harmed players, ≥100-point harm, total severity of further
cuts and frequency per already-low player. Separate 800–999 from
below 800, with extras only in the expanded below-800 audit. Show
1,000–1,399 and 1,400–1,799 separately. Show uncertainty against B
and the fixed ablations. These are strength estimates, with no
interpretation as one game's performance.

## Integrity

Require D001 D002 historical preflight and guarded permission.
Verify E325 June feature, model and selection receipts, E321 fit,
E336 July extraction, E335 disjoint membership and all fingerprints.
Run independent main and committed export, one CPU per process, with
no competing engine jobs. Validate reconstruction and invariants on
synthetic inputs. Pilot the first 36 training inputs before completing
feature construction, check every reconstructed count and stop on
invalid values. Cap each run at one hour and retained evidence below
64 MiB per stage. Preserve model, command, digest, role and environment
bindings. Do not select among studies using July outcomes.
