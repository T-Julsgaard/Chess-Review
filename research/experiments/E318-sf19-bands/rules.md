# E318 · Frozen scoring details

2026-12-31, before training or examining test results. The E318 plan
governs selection, blind splits and evaluation. E319 is an independent
six-game development check on board evidence. Its outputs do not enter
this model.

* Fit four separate E282 boosted trees to targets 0 and 100. Thresholds
  are strict below 800, 1000, 1400 and 1800. Divide predictions by 100,
  clamp to [0,1], project to nondecreasing cumulative values by pooled
  adjacent violators. Difference consecutive values including endpoints
  0 and 1 to obtain five nonnegative masses summing to one.
* Compare the same estimator with and without D023 extra fitting rows.
  Retain both raw and calibrated predictions for each. Calibration fits
  four logistic maps on the logit of the projected scores clipped to
  [0.005,0.995]. Use full-batch gradient descent, 1,000 steps at 0.1,
  mean logistic loss plus 0.001 times squared distance from identity
  on both coefficients, slopes constrained nonnegative. Reproject.
  Use only the 1,000 D023 general calibration rows. Include an intercept
  control with half-count smoothing per class. Reliability and precision
  estimates for rare events may have low support.
* The primary model uses added beginners and calibration. Threshold
  alerts fire at cumulative mass at least 0.50. Include an exploratory
  curve at 0.05, 0.10, 0.20, 0.35, 0.50 and 0.70 to expose tradeoffs,
  without choosing a new threshold from the test. Report ROC area
  within the general sample, and versus each adjacent group separately.
  Rank ties earn half. Report Brier loss per threshold, mean across four,
  binned reliability, five-class log loss with numerical floor 1e-12
  and exact-band accuracy. Use the largest mass, higher band wins ties.
  Show a confidence label only if the largest mass reaches 0.65.
  Record availability and accuracy among shown predictions. Include
  a sixth abstain column in the selective matrix. Population summaries
  use general players. Band summaries include their general members.
* Compare against the displayed shipped SF19 and E315 estimates rounded
  to 50 points. These are point estimates with no trained probability
  output. A binary alert compares that displayed value to the threshold.
  Separately assess whether a downward-only overlay on E315 helps.
  Cap at 750 on a below-800 alert, otherwise 950 on a below-1000 alert.
  Keep lower values unchanged. Evaluate this rule with the raw and
  calibrated models. Count drops versus E315 and prior underestimates
  including ties both raw and rounded. Report 20,000-resample paired
  player bootstrap intervals for MAE gain. Require the lower bound above
  zero in both beginner bands, no deterioration elsewhere, no additional
  cuts to already-low estimates and both alert gates for the primary rule.
* Record general alert precision and recall with Wilson 95% intervals.
  The gate checks recall in the corresponding true band, including all
  players below 1000 for the second cumulative threshold, with a separate
  check for 800–999. General rare counts and enriched diagnostics stay
  distinct. No extrapolation to other sites, time controls or game quality.
  This study does not alter a score in the extension.
