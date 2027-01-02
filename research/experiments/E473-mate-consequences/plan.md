# E473 · What happened after an immediate mate was missed or offered?

2027-01-02 · D025 June fit and calibration · Diagnostic

[E472](../E472-additional-highs/RESULT.md) found missed or offered
mates among apparently strong games. Audit the full June sample,
including players starting at 1800 and above. Do not equate any
missed mate with a lost win. Keep E471 and E472 predictions fixed.
No threshold selection, July evidence, extension changes or new searches.

## Legal and score evidence

Reproduce the E471 and E472 reports and bind both E453 observations
and E467 corrections before attributing outcomes. Check all D025 June
memberships, E325 chronology, colors, decision counts, SF19 collection
and game hashes. Replay the E294 audit on all 38,286 games. Match
the archived tactical facts, E467 corrections and per-decision quality
below 1800. Apply the same legal verification of a capture bypassed by
a mating move to the remaining games. Do not remove earlier errors.

Map nonforced decisions to actual plies, accounting for forced moves
and the focal player's color in each game. Check available immediate
mates, the played move and avoidability of each offered mate against
the legal moves. Verify the last board, including forced mating moves.
For each kind use the first event per game. Keep overlapping games and
multiple events visible. A missed mate means forgoing mate in one.
An offer means an avoidable immediate mating reply. Keep the actual
reply separate from any later outcome, and report no recorded reply
separately. Do not infer a played mate from a win by result. Record
later verified mates and recorded wins, draws and losses, including
possible disagreement with the final board. Check first five versus
later nonforced decisions, and whether any later offer ended the game.

## Consequence screens

Use the original search rows in the mover's perspective. Compare
engine WDL and the E371 half-per-pawn expected points curve. A legal
mate in one fixes the best value at one. A played move allowing mate
in one fixes the played value at zero. For missed mates, distinguish
a positive mate score on the played move, other continuations worth
at least .95 on both scales, a drop of at least .30 on both scales,
and the remaining cases. For offers, separate a drop of at least
.30 on both scales, best value at most .05 on both scales and the
remainder. Use the actual legal endpoints when both events coincide.
Record engine agreement with the known immediate mate and actual
game outcomes. A positive mate search score is not a verified proof.
These correlated screens cannot independently validate game quality.

## Reporting

Material-clean means at least 20 nonforced decisions and no corrected
adverse material events, as in E472. Report all games and material-clean
games, by sample and starting band, combining general fit and calibration
only for descriptive totals. Keep extra beginners separate. For third
games below 1800, match the E472 original highs, additional highs and
original lows. Check both the marker and the corresponding material-clean
subset. Investigate whether an automatic veto of every mate event would
also exclude games with winning continuations. No automatic adjustment.
Store aggregate summaries and a hash-bound, ignored compressed record
of ordinal decisions, outcomes and consequences without names or PGNs
to permit subsequent checks. No independent sampling claim for games
sharing a player. No changes to the strength model.

## Reproduction

Run `./research/experiments/E473-mate-consequences/replay.ps1 -Revision <full freeze hash>`
with E281_SOURCE and E472 inputs, plus D025 June games and cached
SF19 rows. Synthetic positions, 60-game pilot, two sequential clean
exports, one logical processor, 6 GiB heap. Estimate 10–20 minutes
per pass with 3600 second limit. Budget 1 GiB for exports, 16 MiB
per compressed diagnostic and 4 MiB per tracked file. Check matching
normalized records, receipt, diagnostic and aggregate hashes. Start
a new export after interruption. Engine searches remain reusable.
