# E457 · Can multiple scores safely separate tied performances?

2027-01-02 · D025 June development · [E456](../E456-relative-performance/RESULT.md)

## Objective

E456 showed that changing the entire Peers display gives few net
improvements and introduces reversals. E324 found mixed evidence for
a single percentile. Test a narrower use of the bundled scoring idea.
Leave both numbers and all existing strict comparisons unchanged. On
a tied Peers display only, ask if separate account-free score families
agree on an order. This diagnostic needs two games. It cannot change
a rating or resolve the original single-game bot report by itself.

## Evidence and comparisons

Require E452–454 aggregate hash parity, all six fold exclusions,
and paired E453 observation caches as in E454. Use the same one
E324 tactical contrast per eligible player. Primary baseline is the
50-point E335 RMS Peers display. Also examine current SF19 Peers
and the E454 learned curve without treating them as rescues.
Report four starting bands in June calibration and general fit
and two extra beginner bands. Show all, exceptional, incomplete and
both estimates matching their own rounded pregame rating. Separately
count ties across all three games, labeled or not, and whether any
two games can be distinguished. No other months, new engines or
rating changes.

For ties the primary rule requires a strict common direction in
both E454 account-free percentiles (RMS and learned, whole points)
and both Moves only estimates (shipped SF19 and E315 Direct, nearest
50). A split or any tie leaves that comparison undecided. The rules
have no access to the legal label, result or chronology. As controls
show each vote alone, the two percentiles, the two estimates and the
two independent-of-account displays RMS percentile and shipped Moves
only. These signals share inputs and are not independent reviewers.
E315 is a benchmark, not an approved performance score. Verify
antisymmetry, preservation of every strict baseline order and no
directed cycles within each history. Avoid treating abstention as
an equality for sorting.

## Screen

Measure correct, wrong and unresolved ties. Keep all unselected pairs
at original order. Report change in half-tie agreement over all
eligible contrasts and accuracy conditional on a decision. Show
pooled counts as diagnostics only. For the primary rule use E381
generator seeds from 457 in report order, drawing the same number
of players with replacement 5,000 times for overall change, and
resampling resolved pairs for conditional accuracy. Use limits
125 and 4,875. Withhold limits under 40 players or degenerate draws.
Require at least 40 primary resolutions and conditional lower limit
above half in each general 800–999 sample, resolution of at least
one quarter of its ties, and no more wrong than correct resolutions
below 800 or in either intermediate band on all, exceptional and
incomplete pairs. Also show the ceiling if every available tie were
resolved correctly. No deployment, supplementary rescue or selection
of alternatives. Sparse results are insufficient evidence.

## Reproduction

Run `./research/experiments/E457-tie-consensus/replay.ps1 -Revision <full freeze hash>`
from the root with E281_SOURCE and ignored E453 run
`b1f95b5282274b1f90f5eb205f6b0f7c`. Restart from the beginning
on interruption. Two independent clean exports, one logical processor,
6 GiB heap, about one minute each. Keep the E454 pilot, total cap
1,800 seconds per pass. Require passing tests and matching normalized
records, results and receipts. Limit each aggregate file to 4 MiB,
apart from inherited local copies.
