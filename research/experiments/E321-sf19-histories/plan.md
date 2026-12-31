# E321 · Learning strength from three games

2026-12-31. Research only. [E318](../E318-sf19-bands/RESULT.md)
found an advantage to pooling evidence, but very few naturally occurring
beginners to calibrate on. Learn directly from three games and measure
the incremental contribution of [tactical mistakes](mistakes.md). The
target is the focal player's first recorded pregame Lichess blitz rating.
This experiment cannot judge whether a particular game was exceptional.
It changes no runtime, engine binary, account adjustment or accuracy score.

## Source and sample

Use the [registered July 2026 window](terms.md) with D001 D002 admission.
Block every earlier game and participant through D023. E317 eligibility
and ordering with seed 321. Standard rated blitz, normal finish, no bot
titles, both ratings below 2500 and within 200 points, 20–400 plies and
at least ten choices each. Sort candidate account, month and clock groups
by hash. Take three eligible games in increasing UTC time with distinct
opponents, no account shared anywhere else in the sample. This favors
active players with close matches. It does not represent extension traffic.

Alternate the first 16,000 histories between calibration and independent
test. Fail on general shortfall. Afterward take up to 120 additional
below-800 test histories, with no top-up on shortfall. Reserve all accounts,
including unsearched ones. Freeze and independently replay registration.
To spend CPU on beginners, score **all** general histories below 1000.
In each half use a second hash to sample up to 250 at 1000–1399, 200
at 1400–1799 and 150 at 1800–2499. Restore each general stratum by
weighting by its full count divided by its sampled count. Exclude extras
from general rates, calibration and precision. Show actual counts, weight
sums and effective sizes. Audit sensitivity and errors below 800 separately
with and without supplements. These are sample estimates. A rare false
positive outside the sampled higher bands may be missed.

8,000 per half gives 100 expected cases at 1.25% prevalence, roughly
±10 percentage points for a proportion near one half under simple sampling.
For rarer groups accept a shortfall as inconclusive. Require 100 observed
natural positives per half per threshold for a supported probability claim,
and 100 effective test alerts for precision at that scale. Report smaller
cells for diagnosis. Fixed-mix player resampling cannot measure all
uncertainty in the rates or compensate for a sparse sample.

## Models and evaluation

Use only D017 development folds 0–3, first three games per focal account,
plus the D022 training-only supplements below 1000. Keep labels, identities,
sampling weights, declared results and clocks out of the features. Use E315
clock-free per-game features, aggregate into a history, and compare with
and without tactical features. Use identical fitting players for a control
trained on single games then averaged. Retain the average of three frozen
E315 direct estimates as the main reference and report shipped moves-only
averages. Fit boosted trees with depth four and 240 rounds. Fit separate
below-800 and below-1000 classifiers and calibrate at history length
using the weighted calibration half only. Freeze the detailed rules and
implementation before fitting. Commit replay-matched models before testing.

Primary outcome is change in mean absolute error in rating points.
Report signed bias, displayed errors, counts helped and hurt and cuts to
estimates already at or below target, raw and displayed. Use 5,000 paired
player bootstrap draws within observed strata with fixed weights, including
the census strata for descriptive player variability. Positive gain favors
the new method. Check gains against the main and matched averages and
isolate the extra tactical features. Require positive lower 95% limits in
both beginner bands, no error increase overall or in any higher band, at
least 100 test players per band and zero further cuts to already low
estimates before considering replacement. Treat secondary contrasts as
exploratory. For alerts at 50% require precision ≥50%, recall ≥20% and
false positive rate ≤1% within each intermediate band, plus the support
requirements above. Show 20% for diagnosis only. No automatic promotion.

## Cost and reproducibility

Use SF19 Lite single-threaded, 20,000 nodes, full prefix, unrestricted
and actual move as needed on focal choices. Reuse matching prior scores
through D023. Twelve workers maximum, checkpoint each game and project
from twelve games before proceeding. Stop above three projected hours
or 256 MiB of checkpoints. Expect around 1.1 GiB compressed source,
under 7 GiB RAM per registration, tens of minutes for two parallel
registrations, roughly 6,000–10,000 scored games and under an hour for
the fit and evaluation. Use separate committed exports for registration,
training and test replay. Preserve hashes, admission receipts, aggregate
results and run metadata. No player examples or invitations.
