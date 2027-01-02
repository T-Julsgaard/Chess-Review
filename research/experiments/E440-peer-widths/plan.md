# E440 · How much can a shorter transition recover?

2027-01-02. June diagnostic. [E439](../E439-peer-transition/RESULT.md)
withdrew 33 of 79 useful lows at 1000–1399. Test a fixed quarter-length
transition. Also determine whether the tradeoff applies to every
integer linear transition around 1000 within the stated range.

## Inputs and fixed comparison

Use E281 training permission. Verify E381 and E439 frozen code,
metadata, matched June outputs, and exact copies of the E439 cache.
Reproduce the E381 paired table and E439 results first. Same
2,317 players, 6,951 games, tactical contrasts, weights and frozen
percentiles. No source games needed. No new fits or July access.

Preserve the original E377 support, highs and neutral results.
Only consider its low flags. Require both blended percentiles at
or below .10 with tolerance 1e-12. For pregame y use E381's beginner
distribution through 1000 then linearly return to E377 by 1100.
Report E381 paired changes in the combined directional net and
repeated lows, retention of original useful lows and support.
Use E381's paired June resampling, seed 381, 5,000 draws.
These uncertainty limits are only for the fixed 1000–1100 rule.
Compare against starting bands as in E439. A cleaner game is a
relative tactical comparison, not independent human judgment.

## Range and safeguards

For all integer starts 800 to 1000 and ends 1000 to 1400 inclusive,
one through start and zero from end, evaluate exactly 80,601 rules.
If both equal 1000, require beginner agreement strictly below 1000.
Include 1000–1001 as the opposite endpoint convention. Reproduce
E439 at 1000–1400. Report selected round widths, including transitions
entirely below 1000 and centered at 1000. Compare all rules, those
starting at 1000, ending at 1000 and those at most 400 points wide.

Measure necessary conditions for further testing. In each beginner
band preserve at most the E439 count of cleaner lows. In both
intermediate bands require nonnegative change vs E377 in net.
Within each band the weights are constant and highs never change,
so the sign is determined by cleaner lows removed less other lows
removed. Repeated lows can only decrease. Require at least 90%
of the original useful lows below 2000 by design weight. Also test
a stronger screen requiring no loss of net in either beginner band.
Report maximum retention, widest transition and smallest peak for
each subset, breaking ties by first start then first end. These are
descriptive limits, not selected models. No commercial or production
use. No claim of safety below 800 with 38 pairs. Conditions omit
full feasibility, matched-volume and independent confirmation.

Every original low that fails the full beginner check can change
once from neutral to low as y increases. Find its first retained
integer by binary search. For each width count the largest number
of games that could change across one common adjacent rating step
if all games were evaluated there, and the first such upper boundary.
Separately count observed games whose decision could change after
raising or lowering the pregame rating by one, and games that differ
if the starting rating is fixed throughout. A broad hypothetical
stress test and a local change rate answer different questions.

## Verification

Run `./research/experiments/E440-peer-widths/replay.ps1 -Revision <full freeze hash>`
from the repository root with the E281 verified checkout and E439
cache pair from run `c97bf9c4b9b54b3492afa4f7e65217d7`. Two independent
clean exports. One logical CPU, 6 GiB heap, 900 s and under 4 MiB
per run. Stop on mismatched inputs, tests, receipt, outputs or
normalized records. No downloads, engine or extension changes.
