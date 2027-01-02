# E497 · Reconsider both downward stages in 50-point steps

2027-01-02 · D025 June fit · research only

[E496](../E496-clock-contrast/RESULT.md) ruled out restricting repairs
to newly introduced partial reductions. Earlier work [E423](../E423-joint-restoration/RESULT.md)
predicted an upward fraction of a final adjustment. Here start
at the higher of three-game mean B and E414 rank R and decide
each downward step in order. Separate withholding a B-to-R reduction
from allowing a further move toward E321 history H.

## Forecast

Reproduce the exact [E493](../E493-step-benefit/RESULT.md) forecasts T,
which move from R toward H only if H displays below both B and R
and the successive steps earn positive predicted benefit. Keep this
component fixed. If B is at or below R keep the original R increase
and apply T. Otherwise score the path from B down to R. Only after
accepting that entire path apply T. An unsupported step stops the
whole sequence at the previous value. This allows correction even
when T never left R. R and T remain available as separate controls.

* For B above R use the displayed gap in 50-point steps. Interpolate
  proportionally between raw endpoints, preserving the exact B
  and R. If both round to the same display include a single raw
  decision to allow avoiding a small downward change. Check that
  each interpolated raw value projects to its intended display.
* Each step target is the mean of raw and display absolute error
  improvements divided by the corresponding step size. Average
  the two normalized gains. Subtract the mean of indicators that
  the step starts at or below the exact target. On a zero display
  gap use raw alone. Features are B, R, H, B−R, R−H, raw midpoint,
  distances from B, R and H to it, fractional progress, an indicator
  of H eligibility, the protected E418 benefit fraction (zero when
  unavailable), and its interaction with progress.
* Use E493 held player extraction including the E489 forecasts
  omitting the evaluation and training player's folds. Fit timed
  and plain models on clock-supported training histories, with
  plain fallback. E418 standardized ridge 0.05, total player weight
  half population and half equal-band as in E493, split evenly over
  steps. Apply the same rule to the entire population. Confirm held
  label and JSON serialization invariance.
* Controls include equal player weights, omitting the extra penalty,
  and always accepting a same-display B-to-R gap with the original
  primary fit. Also stop the primary model at R without any further
  step. No fitting or selection on the evaluation months.

## Assessment

Use all 10,000 general June histories, true rating before game three,
50-point display and raw scale. Compare with B, R and T by band.
Split further cuts from B into inherited still present, removed and
new. Count further cuts from R independently. Report severe losses,
ties at target, and gains and harms from raising R versus allowing
further cuts. Decompose the primary difference from R through the
stop-at-R control using the entire band denominator. Also stratify
by original B > R and E418 switch status on both scales. Report
5,000 paired within-band player draws versus T with forecasts fixed.
Require E418 average gates including half the positive H gain in both
beginner groups, both intermediate means no worse than R, zero
further or rounded-tie cuts from either B or R and 100 players per
band. Timed primary, plain secondary. A sparse band blocks promotion.

## Verification

Run ./research/experiments/E497-joint-steps/replay.ps1 -Revision
with frozen hash, E281_SOURCE and ignored E415 and E489 paired caches.
One logical CPU, 6 GiB heap, target three minutes per export, 15-minute
limit. Restart from caches. Require identical receipts, normalized
records and results in two clean exports. Aim below 4 MiB tracked
JSON. No new searches, downloads, July inputs or production changes.
