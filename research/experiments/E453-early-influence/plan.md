# E453 · Early mistakes, later play and rating influence

2027-01-02 · D025 June development · [E452](../E452-rating-contrasts/RESULT.md)

## Question

E452 found different rankings when the only E448 warning occurred on
the cleaner game. E448 was confined to E377 abstentions. Recompute the
same early test on both games regardless of support. Measure whether
an isolated early mistake can account for a lost ranking and whether
the player subsequently handled difficult choices well. Keep the four
original scores fixed. No search, training, new month or runtime edits.

## Evidence

Reproduce the full E452 aggregate hash, fit exclusions and membership.
Use all 12,762 histories for verification. Restrict comparisons to
the same 9,795 players starting below 1800, one E324 tactical contrast
per player where available. Separate June calibration, general fit and
extra beginners, and the same four bands. Analyze each of the 29,385
games for the first of its first ten nonforced decisions losing ≥0.30
on both E448 scales. Verify all joint losses against E441 or E443,
all E448 choices and the tactical audit of every selected game. Include
selections on supported games. Call it isolated only if the entire game
has exactly one such loss. Count immediate material or mate evidence
as in E448. No inference about the opponent from focal-only scores.

Separately count lost positions (both played scores ≤0.10), later
return to best scores ≥0.25 on both scales, and retaining both played
scores ≥0.25 at that first opportunity. Evaluate the first ten later
contested decisions (both best scores ≥0.10 and <0.95) when available.
Define steady play by no loss ≥0.10 on either scale in that window.
Measure the separate legal adverse rate in that exact window. Report
lack of coverage, particularly in lost positions. Compare steady to
other complete windows on the same player's first discordant pair in
chronological index order, ignoring the E324 pair selection. Count
legal wins, ties and losses for steady. This is a within-player check
of a continuation, not a judgment about the overall game.

## Influence and protections

Count E452 strict wins repaired, lost and overlapping losses for
RMS versus current Peers and Direct versus current Moves only. Separate
no early selection, cleaner only, worse only, both, supported and
incomplete. Subdivide cleaner only by isolation, later play, return
and immediate evidence. Show each method's order. To measure leverage,
set the quality of the selected decision to perfect, preserving all
other decisions, weights, account and peer distribution. Recompute
RMS and the same softened display. Require monotone changes, no new
abstentions and identity on untouched games. This artificial upper
bound on forgiving a single move cannot describe the game history
that playing a better move would create. It is never a proposed score.

On all pairs, isolated only (only the cleaner game selected with an
isolated loss), and its steady subset, count strict repairs and losses
from this intervention and compare half-tie agreement. Report the same
for the worse-only counterpart. Separately test giving that credit
to every isolated steady game without using pair labels. Evaluate
whole-pair change with E452 paired 5,000 player draws, seeds from
453 in report order. Withhold limits for <40 players or degenerate
limits. For a numerical follow-up require positive lower limits for
this selective change at 800–999 in both general samples, no point
loss on all or incomplete pairs in either intermediate band in either
sample, no additional outright reversals from prior wins there and
no coverage loss. Report losses even on a passed average. Legal and
engine measures overlap and these are exploratory checks. No change
to the independent strength estimator based on tactical order.

## Reproduction and restart

Run `./research/experiments/E453-early-influence/replay.ps1 -Revision <full freeze hash>`
from the root. Use E452's pinned E281 source and E441, E443 and E448
paired caches. Repeat from the start on interruption. Expect about
five minutes per export on one logical processor, 6 GiB heap. Check
projection at 36 games per role against 1,800 seconds, stop above
2,400 seconds per pass. Require passing synthetic tests and identical
receipts, aggregate results, normalized records and compressed derived
observations from two clean exports. Store only aggregates and records
in Git (4 MiB each). Keep a reusable cache under ignored runs (64 MiB
per stage) containing game-level diagnostics, score inputs, peer fold
and local indices, without account identifiers or moves. Do not retain
new raw games. Keep only the focal decision statistics required for
subsequent scoring comparisons.
