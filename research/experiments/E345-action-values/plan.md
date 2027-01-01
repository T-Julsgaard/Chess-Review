# E345 · What size correction helps?

2027-01-01 · Research only · [D025](../../datasets/D025-population-histories/README.md)

## Why try this?

[E325](../E325-population-histories/RESULT.md) improved three-game
strength estimates at the extremes and hurt the middle.
[E336](../E336-direction-risk/RESULT.md) proposed one downward amount.
Its guard kept 14 changes in June. Five overshot.
[E344](../E344-persistent-errors/plan.md) tests repeated mistakes and
partial movement toward one new forecast. Here the learner compares
specific changes in either direction and can keep the starting value.
The question is whether any improvement survives both group constraints
and the individual further-cut veto. No changes to the extension,
engine, one-game estimates or game-performance scores.

## Separation

Use only the guarded **June** E325 feature archive. No August inputs,
D026, new games or engine searches. June is previously exposed
development data. Its 10,445 fit players supply the learning targets.
Its separate 2,317 calibration players supply threshold folds only.
All games of each focal player stay together. The target y is the
first pregame rating. Restore the natural mix using inclusion weights
on calibration. Do not extrapolate to extension traffic.

Use B, the mean of three E315 direct forecasts, and H, the E321
plain history tree. E315 fit on D017. E321's tree fit on D017 folds
0–3 and D022 training supplements. D025 excluded prior participants
and opponents through D024. Reuse E336's 183-field proposal inputs
(E321's 179 including tactics, B, H, gap, range of E315 forecasts).
Preserve nominal time controls. Never supply actual ratings, identity,
stratum, role, weights, results, clock readings, peer estimates or any
predictions fitted on June as model inputs.

## Learn the value of each action

Try shifts a of ±50, ±150 and ±300 points from B. Use exact raw
amounts, declining candidates outside 0–5000 or invisible on E325's
50-point display. For all fit players and each shift, compute
G = |B − y| − |B + a − y|. Fit one E322 regressor per action at depth
4 and 240 rounds. Hold weights fixed across two objectives.

* Plain learns G / |a|.
* Protected subtracts max(−G, 0) / |a| for 1000–1799 and subtracts
  one whenever a reduces an already-low or tied estimate on either
  raw or displayed scale, counted only once. Both penalties apply to
  the same player when appropriate. Include harmful raises in the
  middle-band penalty.

Allocate half the training mass equally among 10,000 general players,
plus one tenth equally within each of the five bands below 2000
(including 445 fit supplements). Scale the combined mass to 10,000.
These costs are deliberate training preferences. Score a proposal by
predicted utility times |a|. Keep the highest positive score. Ties
favor a smaller amount then a raise. Otherwise keep B. Scores are not
probabilities. Deferral always returns B without trying another action.

## Thresholds and held-out comparisons

Use the first unsigned big-endian 32 bits of SHA-256 of E345 followed
by a colon and the zero-based calibration ordinal, modulo five. For
each held-out fold, learn thresholds on the other four only. No
coefficient or action model is selected on those held-out outcomes.
Pool held-out predictions. Require all five bands through 1999 in
each threshold-training split. Include deferrals in every denominator.

For each objective, search the full Cartesian product of minimum
down and up scores 0, 5, 10, 20, 30, 40, 50, 75, 100, 150, 200,
250, 300 or always defer. Accept equality at finite thresholds.
Require positive raw MAE gains against B below 800 and at 800–999,
each retaining at least half the positive H gain. Require no MAE
worsening at 1000–1399, 1400–1799, 1800–1999, below 2000 and overall.
Require zero further cuts including ties on either scale. Among
qualifying pairs maximize weighted total error reduction below 2000,
then overall, then prefer fewer changes, then first pair in listed
order with down outermost. A direction with no accepted calibration
actions always defers. Infeasibility means both directions defer.

**Primary** is the protected objective with all constraints. Repeat
without the further-cut veto for diagnosis only. For each search
report feasible counts and the largest attainable minimum beginner
gain fraction while protecting the other MAEs, with and without the
veto. Divide by the larger of one point and H's band gain for this
descriptive statistic. Report the fewest observed further cuts among
pairs meeting all group criteria. The grid alone limits these bounds.
Keep a separate report for unthresholded actions. No diagnostic can
replace the primary.

Evaluate all controls including B, H and shipped SF19 three-game
means. Report raw and displayed error and bias, cuts, crossings,
further cuts, worsening by 100 or more, action sizes, harm frequency
and severity. Use E322's fixed-mix paired 5,000 resamples, seed 322.
Report paired differences for the objective and threshold ablations.
As an additional diagnostic at 1000–1399 and 1400–1799 separately,
compare the 50-point displayed estimate against displayed B and
displayed shipped SF19, always using the unrounded target. Include
the whole band and the identical players receiving each issued shift
or deferral by policy. Report weighted MAE, gain and a no-worsening
flag against each baseline. Empty cells remain undefined. These
conditional comparisons cannot select a model or change a gate.
Also calibrate on the entire June calibration set and evaluate there,
explicitly measuring apparent minus held-out gains and differences
in harm. In-sample figures cannot rescue a failed held-out check.
Intervals ignore refitting variation and earlier exposure.

Require the full E336 June screen on pooled held-out predictions
and on apparent calibration (including 25 sampled players per checked
band and an active change). Require a qualifying full-calibration
primary pair even to recommend a future confirmation. Otherwise
retain B. No independent confirmation, guarantee of safety, or
production eligibility follows from this study.

## Verification

Run the pinned D001 D002 training preflight, verify E325's feature
receipt, frozen parent identities, code and E321 artifacts through the
guarded loaders. Pilot 36 training inputs before the full pass. Run
synthetic tests and reproduce the locked study in a separate committed
export. Require identical hashes of fitted models, thresholds, results
and inputs. One CPU per run, sequential fits. Estimate 3–10 minutes
per run based on E336, with a one-hour cap and 64 MiB retained per
run. No measurements before freezing code and protocol.
