# E352 · Do the unselected E345 actions help?

2027-01-01. June calibration diagnostic only. The reported June E345 differences among players receiving large and small changes motivate this study. Those groups are different people. They do not tell us what would happen if the same players received smaller changes.

## Locked inputs

Use the identical E345 plain and protected forecasts, including each of their six utility trees, B (mean of three direct estimates), H (prior history tree) and shipped SF19 three-game estimate. Reuse E325 D025 June features under the D001/D002 train preflight. Verify training and replay records, result and compressed model digests, code, dataset, collection, membership, parent and receipt bindings. Reconstruct the E345 winners, full threshold rules, held-out rules, control errors and counts. Stop on discrepancies. E345 training used the distinct 10,445 fit histories. E352 predicts only on the 2,317 general June calibration triples. No new fits, searches, game inputs, timing measurements, August test or July data. No production changes.

Use first pregame rating y and design weights, keeping the complete triple together. No y, weight, identity, result, membership, actual game clock values, or band enters a prediction. Use E345's original five deterministic folds for all thresholds. This is reused development evidence and cannot independently establish safety or generalization.

## One change to policy

Keep E345's winning sign and maximum amount. A zero winner always stays at B. For each visible in-range 50, 150 and 300 point action in that direction up through the winner, let V(a) = a times its predicted normalized utility, a the absolute amount. Start at V(0)=0. Use the incremental utility (V(a)−V(previous))/(a−previous) at each step. These scores may be negative and are not probabilities. They need not be monotone because E345 fitted separate trees.

Accept only a contiguous prefix. Require each increment to strictly exceed a base hurdle plus 0, 1/8, 1/4 respectively. These increasing requirements impose additional evidence for taking a larger risk. Stop at the first miss and use the largest admitted amount, including zero. Do not reverse direction or retry a larger amount. Test only base hurdles 0, 1/4, 1/2, 3/4, off, one base per direction. No band-specific or fitted score breakpoints. A selected direction with no observed actions always defers. Smaller visible downward amounts from a fixed B cannot avoid the already-low veto. They can reduce the size of that loss and avoid some overshoots. To remove an unsafe cut the rule must abstain.

**Primary** uses protected trees and the strict constraints below. Use plain trees as a diagnostic only. For each, the winner-only ablation assigns the winning normalized utility to every increment while preserving the original winner, sign, cap and hurdle grid. Compare these policies with independently calibrated rules. Also replace the increments on exactly the same people at exactly the same marginal-policy thresholds without recalibration. Include a no-fallback control that defers at a failed prefix instead of taking less. Compare at the diagnostic fixed zero base as well, even if fitted rules all abstain.

## Selection and gates

Each threshold search sees four folds only. Retain E345's group goals. Against B require positive raw weighted MAE gains in both beginner bands (<800 and 800–999), each at least half the corresponding H gain. Protect raw MAE at 1000–1399, 1400–1799, 1800–1999, below 2000 and overall. Additionally both middle bands must match or beat **both B and shipped** on raw and displayed MAE. Compare all errors with unrounded y, using E336's display for both competing predictions. Require ≥25 players per checked band and an active change. Strict rules also veto any further cut from an already low or tied B on either scale, including display ties. Determine ties and crossings within each scale.

Of qualifying rules maximize weighted total raw error reduction below 2000, then overall, then fewer changes, then first pair (down outer loop). No feasible rule means B. Repeat without the individual veto only to diagnose group gains versus safety. For each objective and ablation report feasible pair counts, minimum unsafe players among group-feasible pairs and maximum common beginner retention with and without the veto while protecting other groups. Normalize each retention by max(1 point, H gain) for this descriptive bound only. A null value means no qualifying pair. These bounds describe only the registered grid.

For both pooled held-out predictions and the full June apparent fit, require the entire E336 June screen, the stronger intermediate checks, and a qualifying full-calibration primary rule for further consideration. No secondary result can rescue the primary. Retain B otherwise. Comparisons are against B unless named. This is not a shipping decision.

## Attribution and uncertainty

Report full-band unconditional effects including deferrals, per-action counts, raw and displayed MAE, bias, further cuts and harmful overshoots. An overshoot crosses from above to below the same-scale target. A harmful one also increases absolute error against unrounded y. Track severity and both weighted and sampled events. Use E322 paired fixed-stratum bootstrap intervals (5,000 replicates, seed 322) on held-out raw gains and paired ablations. These descriptive intervals omit threshold refitting and prior exposure. Report apparent gains separately.

For the matched diagnostic, hold the winner and maximum amount fixed. Show on the same players how much the incremental rule at zero base changes the winner or winner-only fallback. Report retained, reduced and deferred counts and compare raw and shown harm within original winner size, including each intermediate band. For original −150 and −300 winners also compare weighted concordance for distinguishing veto cases and harmful downward overshoots. Compare within identical winning amount and quarter-wide winner-utility bins. Rank safer cases higher, credit ties halfway and weight pair products. Compare exact winner utility to first marginal utility for veto risk and to the minimum hurdle-adjusted prefix margin for harmful overshoot risk on the same pairs. Direction and score bins can still mask confounding. The pair count is not an independent sample size. Empty comparisons stay undefined. Neither diagnostic influences thresholds.

## Verification

Run the synthetic suite and each stage sequentially in a fresh committed export at the same revision. One CPU. Require identical hashes, 30-minute cap per run and less than 16 MiB per output bundle. Preserve the ignored run directories. Publish aggregate diagnostics only.

~~~powershell
$frozen = git rev-parse HEAD
$study = 'research/experiments/E352-marginal-actions'
node --test --test-concurrency=1 "$study/*.test.mjs"
& "$study/replay.ps1" -Stage main -Revision $frozen
& "$study/replay.ps1" -Stage replay -Revision $frozen
~~~
