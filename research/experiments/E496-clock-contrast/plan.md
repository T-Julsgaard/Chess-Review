# E496 · Can the clock distinguish useful new decreases?

2027-01-02 · D025 June fit · research only

[E494](../E494-step-reach/RESULT.md) identified 573 new partial
reductions under the timed E493 step model. [E430](../E430-vote-limits/RESULT.md)
studied binary votes on whole switches. Test a signed contrast between
plain and timed rank on these new partial cases. Does clock evidence
consistently raising the rank estimate distinguish changes to avoid?

## Prespecified comparison

Reconstruct E493 and E494 from the same paired E415 and E489 inputs.
Use all 10,000 general June histories, exact rating before game three.
B is the average of three E315 forecasts, R timed E414 rank, H history
and T the E493 primary timed step estimate. A new partial decision
kept R under E418, then moved partway toward H. Leave all other
decisions unchanged.

For each of four paired E489 fits excluding the player and one
additional fold compute timed minus plain rank before rounding.
Use the median (mean of the middle two). When positive on a new
partial decision, keep R. Otherwise use T. With missing clocks keep T
and check that the plain and timed estimates coincide. Compare with
the same veto using just the original timed minus plain rank and
a control that undoes every new partial decision. No thresholds
learned, fitting or selection on outcomes. The refits are diagnostic,
not proposed for shipping.

## Check the signal

Within clock-supported new partial cases match those with positive
versus nonpositive median shift on identical fold, displayed R, T
and H. Require original protected E418 benefit fractions within
0.10 and raw B within 100. Greedily pair without replacement by
summed distance divided by these limits then input indices.
Do this before looking at outcomes. On pairs where one cut helped
and one hurt displayed error, measure the fraction where the
positive shift identified harm. Require 100 discordant pairs and
a lower 95% limit above half from 5,000 pair draws, seed 496.
Keep tied outcomes and other pairs separate.

Report raw and displayed error by band versus B, R and T, numbers
restored and their effect, low and tied cuts, new and inherited
harm and severe losses. Use E386 paired player draws within bands
for the primary display versus T (5,000, seed 322). Require E418
average gates, both intermediate means at least as accurate as R,
no further or rounded-tie cuts against R or B, support of 100 per
band and the matched criterion. Measure which intermediate losses
are unavoidable if only new partial decisions may change, by keeping
the better of R and T per such player on each scale separately.
This last control uses hindsight for an upper bound only.

## Replay

Run ./research/experiments/E496-clock-contrast/replay.ps1 -Revision
with frozen hash, E281_SOURCE and ignored E415 and E489 paired caches.
One logical CPU, 6 GiB heap, target under three minutes per export
and 15-minute limit. Require identical receipts, normalized records
and results across two clean exports. Aim below 4 MiB tracked JSON.
Restart from saved inputs. No engine work, downloads, July histories
or production changes.
