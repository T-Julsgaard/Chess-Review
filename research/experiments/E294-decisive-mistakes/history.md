# E294 · Optional history experiment before opening scores

2026-12-30. Added during blind engine collection after freezing
the 59 / 70 / 60 / 40 group counts. No test scoring yet. This
exploratory check leaves the original four tests unchanged. No
selection among settings, training, promotion or rating input.

[E289](../../findings/F033-beginner-validation.md) reduced beginner
error at an intermediate cost. [E291](../../findings/F035-error-direction.md)
found little room for protected gains from the same game's features.
E293 showed large individual swings. Here ask whether a correction
supported by two separate games is more selective. This requires
history, which a single review cannot supply.

Use E284's three-game average as control. Compute the existing E289
augmented deductions per game from the clock-free predictions. Only
apply the correction when the three-game mean plain estimate is at
most 1200 (the full-weight boundary in E289) and at least two of
the three deductions are ≥50 points (one display step). In that
case subtract the median plain deduction from the three-game mean,
floor at 400. Use identical deductions with and without clocks. Also
report the unconstrained mean E289 adjusted prediction for diagnosis.
These are model signals, not population probabilities. Neither
the recorded rating nor game results enter the calculation.

Target the pre-first recorded Lichess rating. Report signed bias,
MAE, >300 misses, fraction triggered, below-800 outputs and absolute
error change by starting band. For a promising lead require ≥30
points reduction for ≥50 players starting below 800 with lower
bound >0, smaller absolute bias and positive no-clock gain. Use
20,000 player bootstrap draws, seed 294, two-sided 98.75% intervals
as for the performance tests, descriptive only. Allow ≤10 points
MAE harm in each other band and ≤3 percentage points additional
below-800 outputs separately in both intermediate bands. This
targeted sample cannot check ordinary-traffic safety. A positive
screen would need untouched representative games before action.
