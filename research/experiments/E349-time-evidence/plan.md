# E349 · Does time allocation help identify beginner play?

2027-01-01. Development only. No engine searches, production code, reviewer contact, new acquisitions or July or August evaluation. June calibration outcomes have already informed our research. A passing result could motivate a separate locked replication.

## Why

[E282](../E282-rating-models/plan.md) modeled pace, reserve and coverage. [E284](../E284-high-ratings/plan.md) required valid clocks for the timed route and separated a player's own timing. Both omitted first-move elapsed time. [E325](../E325-population-histories/panel.mjs) stored a clock vector only when the number of recognized tags equaled the number of plies. [E315](../E315-moves-recognition/model.mjs) explicitly masks clocks in its game estimator.

On D025 June, compare the same three-game histories and same SF19 Lite decisions under three conditions. The first uses no player timing. The second adds speed and pressure summaries. The third also measures whether the player spends unusually little or unusually much time on the decisions where they make costly mistakes. Perform this comparison twice, once on E344's 198 features (P, primary) and once adding E346's 12 held-out legal-choice summaries (A, required independent contribution check). The A comparison uses the same players and is not an independent sample. No search for other hyperparameters, cutoffs or winners.

## Admission

Use the E281 historical source, D001 D002 train preflight and E336 guarded June loader. Require E325 source reconstruction, D025 manifest, June fit and calibration roles only, exact game order, first-rating labels, triplet grouping and original membership. Verify E325 feature and collection records, exact SF19 protocols, ordered game digests, raw and decoded artifact hashes, role, mask, legal played and best moves and all original nonforced decision counts. Recompute E311 game measures from frozen SF19 pairs and require exact equality to E325 features. Reproduce E346 control tables from its matched models, including B, H, shipped, P, A and both partial rules. Bind both E346 fits and its E321, E325 and E344 dependencies. Keep ratings only for binding, group reports, training targets and inherited calibration. No opponent clocks, account information, ratings, completion time or result are added to predictors.

### Availability

Use only a complete three-game history with the same simple positive-base integer seconds plus nonnegative integer increment. On a second pass over the same hash-verified June frames, check one clock tag per mainline ply to rule out shifted tags. Use only focal clock values. The inherited D025 vector itself requires complete tag counts for both colors. This can affect coverage, even though no opponent time value is used. Reject missing arrays, malformed or duplicate labels, position-count disagreement, nonfinite or negative own readings, gains over the increment or an initial own reading outside (0, base + increment]. Require at least one positive computed elapsed time on eligible decisions per game. Numeric arithmetic tolerance is 1e-8 seconds. Report coverage by role, rating band and increment, plus invalid reasons.

Elapsed seconds = previous own post-move reading + increment − current own post-move reading. Skip each player's first move because timing may not have started. Keep forced moves as clock boundaries but omit them from predictors. A recorded zero duration is possible at export precision. Missing readings are never zeros. Pressure uses the extension's strict pre-move threshold below max(10 seconds, one tenth of the base). No clock advantage calculation. Whole-second rounding, network compensation, premoves and plausible but false timestamps remain limitations. The study cannot establish wall-clock think time, behavior outside the observed blitz data or coverage for imported PGNs generally.

### Frozen features

Pool timed focal decisions over the three games. Use mean and standard deviation of log(1 + elapsed seconds), mean of that quantity before and from ply index 20 separately (zero for empty), shares with exact zero seconds, at most one second, under five seconds, at least ten seconds, and pressure, mean pre-move reserve as a fraction of the base capped at two, fraction of games with pressure, and range of game mean log seconds.

For alignment, center each timing quantity at its own game mean. Average its product with each decision's error indicator (expected-points loss at least 0.10 with 1e-12 tolerance) for log seconds, zero time, at most one second, at least ten seconds and pressure. Similarly pair continuous nonnegative loss with centered log seconds and pressure. Zero variation gives zero covariance. These seven measures describe associations. Hard positions can independently cause both long thinking and mistakes.

## Estimation and safety

Use all 10,445 June fit histories for availability and all 2,317 calibration histories for evaluation. Fit on supported training players only, at unit weight. Reuse E344 P and E346 A directly as no-timing controls if all training players qualify. Otherwise refit their identical E322 residual boosters on the common supported subset. Fit the speed-only and full variants on that same subset using the same parameters and y − B targets. No second choice-policy training. If fewer than 500 fitting histories qualify, leave all candidates at B and record insufficient evidence. No fitting on calibration labels.

Use E344/E346 five-fold partial calibration (P_mixed_1, seed 344) separately for each proposed tree. Preserve the same folds and player weighting, including unsupported histories with proposal B and zero move. No proposal or calibrated action can move an unsupported history away from B. Also retain the full calibration rules for possible frozen replication. Compare raw and partial predictions to their matched controls and compare aligned versus speed-only partials. Report all-player and supported effects, counts and harm including further cuts and display, using E322 paired player draws (5,000, seed 322) for the all-player comparisons. Stratify support and pressure diagnostics without individual histories.

Require E346's E336 safeguards against B and H, including no further cuts, and the same displayed/raw protections for both intermediate bands against B and shipped. For each full arm also require positive raw under-2000 MAE gain versus its matched partial, versus the original corresponding unrestricted partial and versus its speed-only partial. Require both full arms and at least 25 supported calibration histories in each band below 2000 to justify another study. Otherwise select B. A partial-control win alone does not establish that the alignment features help.

## Verification

Freeze this plan and code before measurement. Run the synthetic tests, then the main and clean export per [replay.ps1](replay.ps1). Use one CPU each sequentially, up to 6 GiB Node heap and 90 minutes per pass. Check 36 games before scaling. Estimate admission plus both frame walks, remaining extraction and ten minutes for model fits and audits. Stop on excessive projection, unmatched dependencies, incomplete coverage of records, or artifact mismatch. Retain at most 64 MiB of compressed models, aggregate tables and run records per pass. Require identical scientific outputs and model hashes. Keep no new raw histories or per-move clocks. The parent records findings and deviations after the freeze.

Run from the repository root at a single frozen revision with the E346 evidence committed. Stop on any failure.

```powershell
$study = 'research/experiments/E349-time-evidence'
$env:E281_SOURCE = (Resolve-Path 'scratch/verify-d001-qJi4j5').Path
npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose train
if ($LASTEXITCODE) { throw 'Preflight failed' }
node --test --test-concurrency=1 "$study/*.test.mjs"
if ($LASTEXITCODE) { throw 'Tests failed' }
node --max-old-space-size=6144 "$study/study.mjs" train main
if ($LASTEXITCODE) { throw 'Main failed' }
& "$study/replay.ps1" train
```

In `results.json`, `support` describes unweighted sampled histories. `n` counts usable timed decisions and `errors`, `pressureErrors` and `quickErrors` count events on these decisions. `arms.P` and `arms.A` contain `all` and supported `subset` comparisons. A key without `Vs` compares to B. The suffix `Raw` denotes the uncalibrated tree. Within each audit `raw` and `shown` distinguish continuous estimates from 50-point display values. Gains are positive when error falls. Intervals describe paired variation among calibration players at the observed mix, conditional on the fitted models and rules. They omit uncertainty from retraining, fold dependence and previous exploration.
