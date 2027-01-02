# E475 · Does the rating advantage survive a stricter tactical check?

2027-01-02 · D025 June development · Sensitivity study

[E473](../E473-mate-consequences/RESULT.md) found avoidable king threats
in games labeled clean on material. [E474](../E474-alternative-mates/RESULT.md)
proved some missed finishes kept short forced mates. Test the effect on
both displays before interpreting the earlier performance comparisons.

## Frozen definitions

Replay E473 and E474 aggregate hashes from the matching pairs of
diagnostics and certificates. Join below-1800 games in original order
to E453 observations. Verify E467 corrected facts, moves per game,
samples, folds through the frozen observation binding, game-three
positions and the complete E467 agreement counts for the four scores
under review. Do not select or replace the widest material comparisons.
No engine evaluations, actual results or later decisions about ratings
may determine which king-safety test a pair meets.

* Baseline uses the original E467 choices on corrected material rates.
* Primary keeps the same ordered pair only when its cleaner game
  never offered an avoidable immediate mate and every missed finish
  in that game has a verified E474 alternative within the horizon.
  The other game is unrestricted. A failure to prove a finish leaves
  the pair out of this check, with no inference about the actual move.
* Symmetric control requires that same condition in both games.
  Additionally show pairs with no missed or offered mates on either
  side, and the excluded primary pairs split into offers and remaining
  unverified misses. Keep positions before and after the played move
  distinct. An offer takes priority if both reasons apply.

Report existing SF19 Peers, RMS, current SF19 Moves only and the
E315 direct estimate, monthly development data only. Compare the
shown scores for the same player, one pair at most per criterion.
Half credit for ties. Count agreement, cleaner display above its
rounded recorded rating, exact grid matches, ±300 crossings on both
games and joint opposite flags. Report all, incomplete and exceptional
cohorts separately for held general fit, calibration and extra beginner
bands. Combined general counts are descriptive. Use E452 paired
whole-player intervals (5000, seed 475 onward, suppress small and
degenerate cells) for the two within-method changes.

## Decision

Repeat the E452 follow-up test unchanged on the primary and symmetric
subsets. Require at least 40 incomplete pairs at 800–999, positive
lower limit there and no loss or new missing prediction on all and
incomplete pairs in either intermediate band in each general sample.
Check below 800 separately and never extrapolate from 800–999.
Inspect exceptional pairs and count losses against the original.
These are conditional proxies. Excluding threats could make a task
easier. No change to numerical scores or direct claim of strength,
no model choice on July results and no release decision.

## Verification

Run `./research/experiments/E475-king-safety/replay.ps1 -Revision <full freeze hash>`
with E281_SOURCE and ignored E453, E473 and E474 paired outputs.
Two independent clean archives, one processor, 6 GiB heap, inherited
synthetic tests first, estimate under two minutes per pass with an
1800-second limit, under 4 MiB per tracked file. Restart interrupted
runs in fresh exports. Require equal normalized records, receipts and
aggregate hashes. No new searches or individual records in the report.
