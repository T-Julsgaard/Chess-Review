# E499 · Compare the cost of each alternative to keeping rank

2027-01-02 · D025 June fit · research only

[E498](../E498-two-cutoffs/RESULT.md) ruled out two common cutoffs
on the E497 step scores. [E423](../E423-joint-restoration/RESULT.md)
predicted repairs after a switch. Change the training objective and
choice set together. At each player compare raising, lowering and
keeping the rank directly. Penalize harmful intermediate changes
during training only. Do not select thresholds on these outcomes.

## Learning the choice

Use the 10,000 general June histories, exact pregame rating before
game three. Verify E493 and E497 forecasts. Start from E414 rank R.
Offer all E497 path positions above R toward three-game mean B when
B > R, including the single raw step on display ties. Offer all
E493 steps down toward E321 history H when H displays below both B
and R. Preserve raw endpoints and interpolate as before. Score each
complete alternative directly against R. The two directions compete
with one another and with keeping R, worth exactly zero.

* For each candidate take the mean raw and displayed absolute error
  reduction compared with R. For someone rated 1000–1799 double
  negative gains separately on each scale. Divide by the mean
  of raw and display movement sizes to fit a normalized target.
  Use raw alone if display movement is zero. Multiply the predicted
  normalized gain by that same movement at inference. Take the
  highest positive expected net points. Ties favor staying at R,
  then the smaller movement, then the higher forecast.
* Use B, R, H, their gaps B−R and R−H, candidate raw and display,
  midpoint to R, position along the path, movement size, the H
  eligibility indicator and E418 protected score (zero when absent)
  with its interaction with position. No rating, band, sample flag
  or decision using held outcomes enters scoring.
* Fit separate E418 standardized ridge models per direction and
  clock branch with penalty 0.05, half population and half equal-band
  weighting within training folds. Divide each player's weight
  uniformly among their actions in that direction. Include every
  feasible action regardless of benefit. Use E493 extraction and
  E489 forecasts excluding each training player's fold as well as
  the held fold. Train on supported clocks and use plain fallback.
  Check serialization, held-label invariance and endpoint identity.
* Prespecified controls remove the extra intermediate penalty,
  replace band weighting with unit player weights, or allow only
  upward or only downward actions from the primary fit. Timed primary,
  plain secondary. A weight multiplier of two is a fixed diagnostic
  choice, with no tuning planned on the held results.

## Scoring and attribution

Report raw and displayed gains versus B, R and E497, changes by
direction, both-direction eligibility, further cuts from low or tied
forecasts, severe losses, and inherited versus new cuts. Use E386
5,000 paired player draws within bands against the unpenalized
control on display. Require E418 average gates on both scales,
both intermediate means no worse than R, no further or rounded-tie
cuts versus R or B, and 100 per band. Only 63 histories below 800
precludes promotion even if other checks pass.

For the primary and unpenalized policies compare displayed gains
versus R to exact expected reassignment of their own displayed
decisions among players with the same held fold, clock availability,
displayed R and identical feasible displayed moves. Include holds,
preserving count and size of each displayed movement within group.
Report by true band only after assignment. Require 100 changed
players in variable groups for interpretation. This conditional
comparison tests targeting within groups and cannot attribute
between-group effects or establish independent validation.

## Replay

Run ./research/experiments/E499-band-cost/replay.ps1 -Revision
with frozen hash, E281_SOURCE and ignored E415 and E489 paired caches.
One logical processor, 6 GiB heap, target three minutes per export
with 15-minute limit. Compare normalized records, receipts and
aggregate results in two clean exports. Aim below 4 MiB tracked
JSON. Restart from saved inputs. No new searches, downloads, July
evaluation, performance marker or production changes.
