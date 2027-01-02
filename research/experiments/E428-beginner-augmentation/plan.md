# E428 · Do more training examples help at a fixed population mix?

2027-01-02. Development sensitivity only, as specified by
[E325](../E325-population-histories/plan.md). The June fit panel has
76 additional histories selected below 800 and 369 at 800–999.
Earlier E344–349 studies used them, while E414 and E418 did not.
Test the extra information separately from increasing beginner weight.
Do not increase evaluation counts with these players.

## Data

Use verified E281 D001 D002 training permission, D025 June fit only.
Reproduce E418 admission, all earlier controls and E418's cache and
full result. Check the original 10,445 histories for disjoint games,
players and opponents. Require original general E410 timing cache.
Reconstruct the twelve timing inputs for the 445 supplements only,
following E410's alignment, legality, time and score checks on
existing registered local frames. Use the same SF19 Lite 20,000
node observations. No new searches or acquisition. No calibration,
July or August inputs. Keep invalid timing cases under the identical
E414 training exclusion and held plain fallback.

## Matched design

B averages E315 direct forecasts, H is E321 history. R is E414 rank
and S is E418 weighted choosing R or H. For every model, evaluate only
the original 10,000 general June histories, using the exact rating
before game three. Keep E404 cell assignment from rounded B, rounded H
and time control, also for supplements. Exclude every held fold's
general and supplemental observations from every rank and conversion
fit, including nested switch training. Validate unique players, no
split cells, serialization and independence from outer evaluation
labels. No rating, sampling status or account identifier at inference.

Compare four training designs on identical inputs and folds.

* Original. Require exact agreement with E414 and E418 forecasts.
* Fixed mix, primary. Include supplements in rank training. Within
  each starting stratum below 800, 800–999 or at least 1000, give every
  supported player weight equal to the original general count divided
  by the total augmented count. Recompute counts inside each fit.
* Expanded. Give all supported players including supplements unit weight.
* Reweighted. Use the original general players only, weighting each
  stratum up to the corresponding expanded mass.

In every arm define the percentile target from the same supported
general training ratings, including half the mass at ties. Evaluate
supplemental labels on this distribution. Fix the B reference and
conversion population to the same general training players in every
arm. Convert each model's own inner held predictions using E414 knots.
This prevents a change in the distribution of B from explaining the
result. Use E418 weighted ridge with its existing 0.05 penalty.
Require the unit general fit to reproduce the original rank model.

Each arm's E418 switch fits use only supported general players and
their nested out-of-fold estimates. Reuse models only for identical
training folds within an arm. Verify that label changes in an outer
fold cannot affect predictions there. Compare plain and timed R and
weighted S. Do not select among controls or tune from the results.

## Decision

Primary is fixed mix timed S versus original timed S. Also compare
fixed mix R versus original R, expanded versus reweighted at both
stages, and all arms vs B and original rank. Report mean absolute
error reductions by E418 group, raw and displayed, with paired 95%
limits for display changes vs original and expanded vs reweighted
using 5,000 fixed-mix player draws. Track worsened displays, losses
of at least 100 and further reductions from low or tied B and R
estimates. Improvements at the same mass estimate the effect of
the changed training examples conditional on this June sample.
Call a change promising only if both beginner gains over the
corresponding original are positive on both scales with positive
display lower limits and neither intermediate mean regresses.
Keep the earlier stronger gates for advancing a rating proposal.
Require at least half the positive H gain and a positive gain in
each beginner band over B, preserve both intermediate means versus
B and original R, preserve 1800–1999, under 2000 and overall vs B,
no further low cuts or tie cuts from B or original R and at least
100 evaluation players per band. Report the support failure separately.

## Reproduction

~~~powershell
$d = 'research/experiments/E428-beginner-augmentation'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision <registration-commit>
~~~

Two separate clean exports, one logical CPU and 6 GiB Node heap.
Estimate 4–10 minutes per run, 45 minute limit including a 36-history
timing pilot. Allow 12 MiB output per run including ignored timing
and held caches. Interrupt and restart from the pinned revision.
E428_CACHE can supply an identical E410 timing cache. Reuse the
registered local D025 frames. No production changes.
