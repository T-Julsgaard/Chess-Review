# F026 · A steeper penalty did not improve held-out accuracy components

2026-12-29. [E281](../experiments/E281-paired-accuracy/RESULT.md) failed the
joint practical and uncertainty gates on both production engines. Keep the
published model. The isolated replay matched exactly.

SF19 Lite's outcome slope was already close to the fitted value. On both
engines a larger penalty made scores lower while failing the primary choice
test and worsening the separate all-legal-choice comparison. Both improved
secondary choice Brier scores, so the evidence does not show that every
predictive property worsened. More agreement between engines is not a target
in itself. The proposed change also increased full-game disagreement.

These observations apply to the registered blitz samples. Reuse the
observations for development only. Seek independent whole-game quality
assessments before changing the display transform or averaging rule.
