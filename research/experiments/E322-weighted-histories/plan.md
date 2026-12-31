# E322 · Can the beginner gains survive protection for intermediates?

2026-12-31. Offline only. [E321](../E321-sf19-histories/RESULT.md)
halved errors below 1000 against the E315 average, but increased
errors for people at 1000–1799. Separate the effect of the 412
additional beginner histories from the rest of the training recipe.
Compare against an additive correction to the E315 mean and test
selective corrections designed to avoid lowering already low values.
Prioritize the sample's actual rating mix below 2000.

## Inputs and split

Use D001 D002 admission before every numerical stage. Reuse D017 and
[D024](../../datasets/D024-history-calibration/README.md) with the
same verified SF19 Lite 20,000-node searches, label, player exclusion,
E321 game grouping, calibration weights and general and supplementary
roles. No new searches. D024 evaluation is **exposed** from E321.
Treat it only as a diagnostic after freezing fits, including the
fallback when selection fails. Do not select thresholds on that split
or claim independent confirmation. A successful candidate needs
prospectively registered, disjoint players.

Build two reproducible feature archives with E321 code and provenance.
Use the 128 plain features only for history trees. Retain the single-game
E315 vectors, predicted values and E311 quality measures to support
matched checks and future Peers research without repeated reconstruction.
Do not include account IDs. Keep 1,772 D017 development histories,
412 D022 training supplements and 806 sampled D024 calibration histories
in one archive with explicit roles. Retain the 877 previously seen test
histories separately. First reconstruct E315 within each of the four
D017 development folds on both sides of games in the other three folds.
Verify participant separation, excluding fold 4. Use only these
out-of-fold estimates for residual training on D017. Use the original
E315 for D022, calibration and evaluation, all disjoint from E315
training. The target is pregame-one rating. Never supply the label,
weight, rating band, declared result or account identity to a predictor.

## Prospective comparisons

1. Hold features, examples and tree settings fixed. Try D022 absolute
   weights 0, 1/16, 1/8, 1/4, 1/2 and 1 while D017 stays at 1.
   E282 histogram boosting, depth four, 240 rounds. At weight one
   require parity with E321 plain. Zero excludes the supplements.
2. Fit additive residuals using the same weights and compare with
   both the unadjusted E315 mean and a weighted affine recalibration.
   Restrict the residual model to deployable evidence.
3. Test whether a selective rule protects intermediates. Develop
   conservative corrections with out-of-sample residuals or independent
   calibration. Labels may only measure errors and fit global parameters.
   Individual decisions must never depend on knowing a true band.
   Freeze exact variants and ranking before fitting. Include unchanged
   E315 as fallback and report failures, including very low coverage.

Use calibration only for selection. Primary screening requires at
least half the E321 plain improvement in each of the two beginner bands,
no higher mean absolute error in either intermediate band or below
2000 overall, and no further raw or displayed cuts where E315 was
already at or below target. Evaluate the screen against a separate
diagnostic split with both general-only and expanded below-800 results.
Report raw and rounded harm, including error increases of at least
100. Protect 1800–1999 separately. Report 2000–2499 and the original
combined upper band. Stratify paired inference by player band and
supplement status, 5,000 draws for principal comparisons. Conditional
intervals are descriptive and the expanded sample cannot establish
prevalence. Keep single-game performance separate.

## Cost and verification

Estimate 10–20 minutes per feature build, under 32 MiB retained per
compressed archive and under an hour for training and evaluation. Use
a small history smoke check and exact E321 input and membership checks.
Commit this protocol before extraction. Match two feature archives
by hash, use a fresh committed export for each repeat, commit the fit
before evaluation and preserve admission receipts and run records.
Register any deviations before proceeding. No extension changes.
