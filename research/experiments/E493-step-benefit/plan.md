# E493 · Decide each 50-point step separately

2027-01-02 · D025 June fit · research only

[E420](../E420-switch-limits/RESULT.md) ruled out a common monotone
weight on the E418 benefit score. [E435](../E435-veto-budget/RESULT.md)
measured the cost of vetoing whole switches. Test a new action on
every eligible history. Predict the value of the next display step
from rank R toward history H and stop at the first nonpositive step.
No other player's prediction is required at scoring time.

## Design

Use E418 eligibility, H displayed below both R and three-game mean
B. Compare plain and timed rank with clock-free fallback. Score all
10,000 general June histories, predicting exact rating before game
three. For each of five held folds use the other four as training.
Within training fold j use the [E489](../E489-training-stability/RESULT.md)
forecasts omitting both j and the held fold. Those ranks and E418
scores were trained without either group. For evaluation use the
original E418 held ranks and protected scores. Keep E418's timing
support population for training both models. Check that held labels
cannot change predictions, verify E489 omitted folds and compare
both original switch baselines with frozen E418.

For each eligible player build one row per downward 50-point step
between displayed rank and history. Target the reduction in absolute
error divided by 50. Subtract one if the current step begins at or
below target to penalize cutting an already-low estimate. Divide
the player's weight equally between their steps. Use the existing
E418 standardized ridge solver with penalty 0.05.

* Primary uses the E418 half population, half equal-band weights.
  Inputs are unrounded B, R, H, the R to H gap, the step boundary,
  distances from B, R and H to that boundary, fractional progress
  at that boundary, the protected E418 benefit fraction and its
  interaction with progress. Use unrounded distances. Timing enters
  through the two upstream estimates, with separate models.
* Controls use only the step boundary with the same weights, the
  full inputs with one equal vote per player, and full inputs with
  the E418 fraction and its interaction removed.
* Stop at the first nonpositive predicted benefit, even if a later
  step would score positively. Evaluate every eligible player,
  including original nonswitches. Apply the accepted fraction of
  the displayed gap to the exact raw R to H gap. Keep exact endpoints
  for no steps and all steps. Assert the displayed step count.

## Decision

Report mean absolute error improvement against B, R and the E418
protected switch on raw and displayed scales. Count full and
partial changes, original nonswitches receiving decreases and
original switches canceled, already-low and rounded-tie cuts,
and severe losses. Decompose already-low B reductions into those
inherited from R and newly introduced, and count cuts from a low R
independently. Use E386 paired player intervals against E418 for
the primary display, fixed forecasts with 5,000 draws within bands.
Require E418 average protections including retaining half of the
positive H gain versus B in each beginner band, both intermediate
bands no worse than R, zero further or rounded-tie reductions from
either B or R and 100 players per band on both scales. The known
sparse below-800 group prevents promotion on these results alone.
No selection on July or changes to performance ratings.

## Replay

Run ./research/experiments/E493-step-benefit/replay.ps1 -Revision
with frozen hash, E281_SOURCE and ignored E415 and E489 paired caches.
Reuse E492 admission and verify both receipts, normalized records
and results across two clean exports. One processor, 6 GiB heap,
target under two minutes per pass with a 15-minute limit. Restart
from verified caches. Aim under 4 MiB of tracked JSON. No engine
searches, downloads or production changes.
