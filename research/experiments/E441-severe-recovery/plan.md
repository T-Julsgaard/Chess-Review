# E441 · Can repeated severe losses choose between two scoring rules?

2027-01-02. Freeze this June development study before observation.
[E440](../E440-peer-widths/RESULT.md) kept the intermediate means
and lost five net low flags at 800–999. Compare the original general
reference E377 with the fixed 1000–1100 protection E440. Use one
Stockfish 19 Lite analysis per game as in the stored observations.
A switch between the two rating policies needs no extra search.

## Inputs and split

Use the exact [E439](../E439-peer-transition/plan.md) training permission,
admission and reference checks. Replay the 6,951 June D025 calibration
games, verifying both reference pairs, membership and separation,
legal moves, scores, repeated keys, tactical comparisons and inherited
E377, E381, E439 and E440 outputs before using the results. No D026,
new downloads, engine work, extension changes or parameter fitting.

## Fixed switch

Only reconsider an original low suppressed by E440. Use E371 expected
points on the engine WDL and fixed centipawn scales. On each nonforced
choice take the smaller nonnegative loss across the two scales on
that same move. Count a decision as contested here when both best
scores are at least .10 and strictly below .95. Take the first ten
such decisions. If there are fewer, keep E440. Restore the original
low if at least two of these ten choices lost at least .30 on both
scales. Use E371 tolerance 1e-12 on inclusive boundaries. This
preserves the original high, missing and neutral flags. The decision
uses no game outcome, opponent evaluation, player identifier, future
game or tactical audit label. Both scales use the same search.

Compare to always E440, always E377 and four diagnostics for restoring
a suppressed low. They are any E371 severe loss (either scale),
the disappearance of a predicted positive mate, at least one joint
loss of .30 anywhere, and at least two joint losses of .30 anywhere.
Recompute and verify the E371 severe and mate indicators on every
game. Use E439's equal-volume comparison separately for each rule
and starting band. It uses no audit labels in selection.

## Decision and cost of choosing the wrong rule

On each E377 tactical contrast count cleaner-game restorations as
errors and other-game restorations as useful. Count missed useful
restorations too. Their sum with cleaner restorations gives the
shortfall from perfect hindsight on these contested flags. A player
can contribute both games. Preserve E440 bands, weights and original
selection of main and exceptional contrasts. Report raw counts and
E381 weighted effects with 5,000 paired, stratified player draws on
the primary comparison against E377 only. A positive net requires
more useful than misleading flags after accounting for the opposing
policy. The proxy does not establish a human's actual performance.

For the primary to advance, keep at least 90% of weighted useful lows
below 2000. In each beginner and intermediate band, preserve E440
cleaner-low counts, give up no net relative to either reference,
do not increase repeated lows relative to E377 and do at least as
well as the volume control separately on cleaner and other lows.
Require at least five restored other lows at 800–999 to offset
the prior net loss. Below 800 there are just 38 pairs. Even passing
all point checks would need new validation. No July release or
production approval follows from this analysis.

For diagnosis only, among the withdrawn 800–999 pair members,
enumerate all positive single cutoffs on each of the largest three
joint losses in the first ten contested decisions, the two largest
anywhere and the second largest among all contested choices. Ignore
unsupported scores. Include a no-restoration option and keep exact
ties together. Report maximum recoveries at zero cleaner cost,
minimum cleaner cost of five recoveries and maximum net recovery.
This is a hindsight limit for each score. Do not select a winning
threshold from this panel.

## Verification

Run `./research/experiments/E441-severe-recovery/replay.ps1 -Revision <full freeze hash>`
from the root with E281_SOURCE and the E371 and E381 caches specified
in E439. Two clean sequential exports. Require synthetic checks and
equal receipts, deidentified evidence, aggregate results and normalized
records. One logical CPU, 6 GiB heap, 900 s and under 16 MiB for cache
and results per run. Stop on mismatch. Keep per-game evidence local.
