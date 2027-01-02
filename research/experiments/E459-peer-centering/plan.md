# E459 · Who contributes to a Peers comparison?

2027-01-02 · D025 June development · [E458](../E458-perfect-response/RESULT.md)

## Question

A Gaussian weight can give many distant games an adequate effective
count. Measure their actual ratings and whether the same mechanism
pulls beginner comparisons toward stronger players. Test a single
way to center the reference on the recorded rating without changing
the formula for move quality or the final score conversion. Earlier
grouped references changed E377 flags. This targets the conditional
distribution for the full RMS and learned performance scores.

## Reference and geometry

Reproduce the E452–454 aggregate hashes and all five held-player
exclusions. Use the existing public SF19 Peers reference only for
geometry. For June use the complete 30,000 sides grouped into 10,000
consecutive three-game histories, checked against E453. Current
reference player grouping is unavailable. Use the public bandwidth
for each model and unit game weights for June. At headers 400, 600,
800, 900, 1000, 1200, 1500, 1800, 1950, 2200, 2500, 3021, 3022,
3200 and 4000 report weighted mean rating, effective sides, effective
June players after summing each triple's weight, number and normalized
weight of sides within 200 points, and observed limits. Use inclusive
boundaries. Check the original weights against public contextPeers.
No claim of rating equivalence between sites.

## Centering experiment

For each pregame rating and reference fold, shift the center of the
200-point Gaussian until its normalized mean rating equals the game
rating. This is equivalent to multiplying existing weights by an
exponential in peer rating. Use bisection on grouped ratings and
verify the recomputed mean over individual sides to 1e−6. Allow
a mathematical kernel center outside observed ratings. Never move
the recorded rating used in the public conversion. Withhold a
centered estimate for targets outside or on the observed extremes,
fewer than 20 effective players, or less than half the weight within
200 points. Report these separately. For like-for-like ordering use
the original scores on withheld queries, withhold advancement if
more than 5% of queries in any general band rely on that fallback.
Retain existing midrank, side-count shrinkage and E313 softening.
Do not apply centering to Moves only or attach new numerical ratings
to its percentile.

For all 29,385 June games starting in histories below 1800 compare
original and centered peer mean drift, percentile means and empirical
distance from a uniform rank distribution (mean absolute cumulative
error at decile boundaries). Uniform ranks are a calibration diagnostic
for a representative exchangeable sample, not a goal for an individual
game. June is a selected population of repeated blitz players. Count
display movements up or down, same-account buckets and movements by
at least 300 points. Validate predictions against existing RMS and
learned baselines at every original anchor. Verify comparisons use
the same account-free percentiles as E454.

## Prespecified decisions

Evaluate separately for general fit, calibration and extra beginners
in the usual bands. E324 orders one contrast per eligible player,
half credit for a tie. Report strict gains, losses and paired changes
for all, incomplete and exceptional pairs. Use E452 draws (5,000 replicates, each
drawing the observed number of players with replacement), seeds starting
at 459 in report order. Withhold intervals below 40 or for degenerate
limits. For each curve separately require reduced absolute mean
percentile bias from 0.5 in both beginner bands in both general
samples, no worse decile error in either intermediate band,
nonnegative point changes in all, incomplete and exceptional
comparisons in all four bands, and ≥95% coverage as above. Report
small cells. No cue from extras can rescue failure. Even a pass is
only for independent follow-up. No change to production or account
strength.

## Verification

Run `./research/experiments/E459-peer-centering/replay.ps1 -Revision <full freeze hash>`
from the root with E281_SOURCE and ignored E453 run
`b1f95b5282274b1f90f5eb205f6b0f7c`. Restart from scratch on
interruption. One logical processor, 6 GiB heap, two independent
clean exports. Expect two to five minutes per pass with E454's pilot,
a further 180-second cap on the first centering fold and 1,800 seconds
per pass. Require passing tests and matching results, receipts and
normalized records. Keep tracked aggregate files below 4 MiB each.
No new engine work or later-month data.
