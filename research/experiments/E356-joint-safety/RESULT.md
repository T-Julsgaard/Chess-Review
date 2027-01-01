# E356 · Joint safety signals

2027-01-01 · [Locked design](plan.md)

## Admission correction before analysis

The first main export at `94035848` stopped at study.mjs line 60
during provenance verification. The checker required E344's
training record to contain the E336 danger model. Neither forecast
was fitted using the other. The failure preceded calibration
forecasting, intervention or scoring. No analysis results were read.

Verify the complete parent set of each record independently. Both
use E325 features and E321's baseline. E344 also uses E325's
residual. Check each forecast's own compressed and decoded archive
against the corresponding matched training record. A regression
test rejects missing, additional and mismatched dependencies.
Keep the original design, sample, decisions and gates unchanged.
Repeat both stages on new exports.
