# E284 · Secondary peer diagnostic, 2026-12-29

Added after freezing the moves estimators, before any D006 test metrics.
This diagnostic does not change model selection, primary outcomes or
release rules. No additional engine runs. Use only the E282 SF19 D004
training reference and frozen peer settings, and the shipped SF19 context
model. Evaluate on D006 nodes19 with the E282 WDL quality definition.
Report all-side CRPS (lower is better), mean percentile, proportions
in the lowest/highest decile, effective support below 20 and E283
comparison availability. Include all outcomes even when the display
would abstain. Group by ordinary games, 2200+, 2200–2499 and 2500+.
Quantify exact-to-one-point and within-50 movement for the shipped
context route, separating any moves fallback. This measures responsiveness,
not future predictive power. A conditioning rating cannot validate itself.

The SF18 contextual model uses depth-16 accuracy. The collected nodes18
data cannot answer that question. For both engines check the shipped
support and hypothetical maximum quality at 2200, 2500, 2800 and 3200,
with 30 decisions. Report unsupported values as fallbacks. Treat all
these checks as descriptive. They cannot establish 3200 strength.
