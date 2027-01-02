# E452 · Do the rating formulas already recognize worse games?

2027-01-02 · D025 June development · [E451](../E451-wdl-switch/RESULT.md)

## Why

E447 found that the E377 research marker often abstains on the
tactically worse game. E448–451 studied local feedback. Before adding
a rule, measure the actual gap for both rating methods. A mistake is
insufficient evidence of poor overall play. The comparison targets
within-player tactical order. It cannot certify strength or tell us how
a user would interpret feedback.

## Population and ratings

Use all 12,762 E325 development histories, independently check the
three game IDs, focal ratings, legal decisions, E311 summaries and
public SF19 Moves only scores against the frozen features. Use E325's
bound E315 Direct predictions unchanged. Verify all June general fit
RMS reference observations in E330 order. For general fit exclude
the focal player's entire E443 fold from RMS, otherwise use the full
general reference. Compare the public SF19 Peers formula to softened
E335 RMS, using actual pregame rating and, separately, holding each
game at that player's first pregame rating. Use E311 Moves only
fallback if shipped Peers has insufficient support. Treat unsupported
RMS as missing. Check cached Gaussian scoring against public math.
Use the E285 nearest-50 display throughout. These are frozen SF19
20k-node observations, not live browser runs.

Report starting bands below 800, 800–999, 1000–1399, 1400–1799
separately for general fit and calibration. Keep extra beginner
histories separate. Verify all 3,295 E448 abstentions from paired
E441 and E443 observations. Use only original E448 selections.
Do not score later months or fit any model.

## Diagnostics

For all games, E377 unsupported, original note and corroborated
note groups, count support, same displayed bucket as the recorded
rating, ≥300 displayed points above or below it, and mean absolute
distance to the exact recorded rating. Show histories with identical
displays across all three games. An account gap means different things
for a performance score and a strength estimate.

Use E324's fixed cleaner/worse tactical pair per player regardless of
E377 support. Report all, exceptional, supported, incomplete and
incomplete split by note location (neither, cleaner alone, worse alone
or both). Also show corroboration on the worse game. For each method
trace ordering, raw ties and visible ties, lost distinctions to rounding,
raw quality and fixed-account ordering for Peers. Report both repairs
and losses of strict wins. For joint support use half credit for ties.
Resample whole contributing players 5,000 times within each cell for
paired change in agreement, ordered limits 125 and 4,875. Use E381
generator, seed 452 incremented per comparison, withhold intervals
below 40 pairs or degenerate limits. Each pair represents one player.

Diagnostic only. A candidate warrants a follow-up on incomplete games
if in both general samples at 800–999 at least 40 paired comparisons
have positive agreement gain with a positive lower bound and both
intermediate bands have nonnegative point changes in all and incomplete
comparisons with no new abstentions. Report any losses even when gains
outnumber them. Never use these outcomes as an automatic penalty or
a deployment decision.

## Verification

Run `./research/experiments/E452-rating-contrasts/replay.ps1 -Revision <full freeze hash>`
from the repository root with E281_SOURCE and ignored E441, E443,
E448 paired inputs pinned in that script. Re-run from the start on
interruption. One logical processor, 6 GiB heap, no engine searches.
Expect several minutes per pass. Check projection from 36 games per
role against 1,800 seconds, stop above 2,400 seconds per pass.
Limit each aggregate record to 4 MiB apart from inherited local copies.
Require synthetic checks and two clean exports with matching receipts,
results and normalized records. No new game-level output.
