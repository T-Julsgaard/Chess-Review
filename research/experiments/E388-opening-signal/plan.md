# E388 · Is there information in early choices beyond the existing strength score?

2027-01-01. Development diagnostic. [E346](../E346-choice-habits/RESULT.md)
studied geometric preferences over legal moves. [E373](../E373-expected-choices/RESULT.md)
considered the likelihood of an engine move. Neither measures how
players actually chose among continuations of a specific common move
sequence. Is there meaningful information about a prediction error
in those choices? How much can be seen in the **other** player's
choices as well, given enrollment required close matches?

## Sample and controls

Use June D025 fit only, D001 and D002 train permission on the pinned
source. Verify E383 paired records, feature archive, E315 and E321
model hashes and training digest, [E381](../E381-peer-tails/RESULT.md)
fit membership and the original D025 fit archive. Verify roster,
game and account separation, game order, rating and decision counts.
Reject signature changes. Ignore calibration rows by role before
feature decoding. Do not export calibration games or evaluation
panels. Never use July or August evidence. Reproduce the E383
first-game baseline and account bands exactly.

One first game per general fit player, 10,000 total. Keep the
five E380/E383 whole-person folds. No supplement contributes to
a reference, threshold or general estimate. Apply the all-general
reference to the first games of the 76 and 369 supplementary
players once, as a separate transfer diagnostic.

## Frozen information test

1. B is E315 direct, the one-game control. In the training folds,
   compute the signed residual (actual pregame rating minus B) for
   each focal player. Use the first eight plies from the standard
   start. No books, engine searches, position matching after
   transposition, later moves as opening inputs, account context
   at inference or game outcome.
2. Fit separate lookup tables for the focal and opposite side.
   For an exact prefix ending just before a move, compare players
   whose designated side chose this move to those at this prefix
   who chose any move. Require ≥100 people at the prefix, ≥20 on
   the move and ≥20 on alternatives. Every entry uses a different
   focal player within the cell. Shrink the difference of the two
   mean residuals by multiplying it by n/(n+50), where n is the
   number choosing the move. An unsupported slot contributes zero.
   Average over four slots, including unsupported slots as zero.
   Add this signed diagnostic to B. The opposite-side lookup uses
   the very same focal target and B. Never include it in the focal
   forecast. No post-selection, fallback tuning, additional
   predictors or propagation to historical estimates.
3. On held players compare focal to B, current SF19 Moves only
   and opposite-side control. Evaluate opposite alone versus B.
   Present coverage, distribution of supported slots, mean absolute
   movement, signed bias, raw and displayed mean absolute errors,
   changes from low or tied estimates, harm of 100 or more points
   and separate beginner and intermediate results. Use the existing
   E322 grid, unrounded error targets and 5,000 fixed-mix paired
   player draws with seed 322. Hold training tables fixed. Include
   both focal colors separately to expose first-move asymmetry.
4. To justify further study of focal information require ≥50
   general players and ≥50% with at least one supported focal
   move per band through 1999. Require at least 2 points MAE gain
   below 2000 over B and positive lower paired limits against
   both B and opposite. Require positive gains versus B for both
   colors below 2000. For a useful point change require at least
   10 points raw gain per beginner band vs B, positive lower
   limits in both, no loss in either intermediate band or beginner
   band on either scale vs B or current, and zero further cuts
   to low or tied estimates on either scale versus both baselines,
   including supplements. No alternate can rescue a failed check.

The opposite side is a contextual control. Its moves can be
predictive through matchmaking, the focal player's response or
opponent behavior. A preference for an opening is not a mistake,
and a statistical association would not justify penalizing a style
of play. This cannot identify causation or assign performance.
No change to the extension or recommendations to players.

## Reproduction

Freeze before measurement. Run
`& ./research/experiments/E388-opening-signal/replay.ps1 -Revision <full committed hash>`
in PowerShell. Two serial one-CPU exports. Require matching receipts,
input and fit digests and results. Expect under five minutes per
pass. Stop over 15 minutes per pass or 8 MiB aggregate output.
Retain only the hashes and summaries. No logs of personal choices,
positions, fitted tables or per-player scores. Restart in a fresh
directory at the same revision if interrupted.
