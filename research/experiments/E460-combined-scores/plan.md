# E460 · Can two performance formulas share one analysis?

2027-01-02 · D025 June development · [E454](../E454-paired-loss/RESULT.md)

## Why

E454's learned penalty improved average performance ordering and
lost a few beginner comparisons. E457 used consensus on tied
displays. Here both performance formulas see the same saved Stockfish
observations before rounding and can change any comparison. Earlier
history blends forecast strength. This study concerns a single game's
relative performance. It cannot change a search depth, a best move,
a strength forecast or an accuracy score.

## Comparisons

Reproduce the E452–454 hashes, player exclusions and two continuous
outputs of each penalty curve for all 29,385 games. For Peers use
the softened rating before rounding, for account-free performance
use the exact general midrank times 100. Verify both endpoints against
every E454 display. Blend the two ratings or the two ranks before
their respective rounding. Give the learned curve half weight as
the primary comparison. Also try a Peers rule with zero weight
through 800, full weight from 1000, and cubic smoothstep between.
Use each game's actual pregame rating. This checks whether protecting
the lowest band helps when ratings can cross boundaries. Account-free
ranks must never use a rating. Neither branch uses a game outcome
or a tactical label to select the formula.

For diagnosis only, count how many of the 100 common fixed weights
from 1% through 100% in whole percentage points satisfy the direction
requirements in both samples. No grid selection, interval search,
or claim about all real weights. Include exact RMS as control.
Record strict gains and losses and paired differences as in E454.
Count cleaner wins, ties and losses, same displays across triples,
matches to rounded account rating for Peers, and changes of 300+
points versus RMS. Count cases where both endpoint displays strictly prefer
the cleaner game but a blend fails to do so. A common fixed weight
on unrounded values can still produce display ties. A rating-dependent
rule can even reverse an order.

## Criteria

One E324 contrast per eligible player, ties count half. Use E454's
direction tests in general fit and calibration separately. Require a
strict gain at 800–999, nonnegative changes below 800, on incomplete
800–999 comparisons and on all, exceptional and incomplete comparisons
in each intermediate band. For the half and smooth rules also
require both lower 95% limits at 800–999 above zero, no new strict
reversal of an order correct on both endpoint displays, and no increase
in the aggregate number of flat three-game histories relative to RMS
across the two general samples. Use E452 paired player bootstrap
with 5,000 draws and seeds starting at 460 in output order. Omit
intervals below 40 or for degenerate limits. Include extra beginners
separately. No selection using extras. Even passing would only support
independent follow-up. Neither sample is a fresh test.

## Verification

Run `./research/experiments/E460-combined-scores/replay.ps1 -Revision <full freeze hash>`
from the root with E281_SOURCE and ignored E453 run
`b1f95b5282274b1f90f5eb205f6b0f7c`. Two independent clean exports,
one logical processor, 6 GiB heap, inherited pilot under 180 seconds,
1,800 seconds per pass, expected one to three minutes each and under
4 MiB per tracked file. Restart interrupted runs from scratch.
Require matching results, receipts and normalized records.
No new engine work, later-month data or production edits.
