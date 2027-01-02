# E442 · Can patterns of severe losses separate two kinds of withdrawn flags?

2027-01-02. Freeze this June development diagnosis before observation.
[E441](../E441-severe-recovery/RESULT.md) found no single loss
threshold that could recover five useful 800–999 flags at zero
additional cleaner cost. Check joint patterns of evidence without
another fit. No new searches, downloads, July access or production work.

## Input and target

Use E281 training permission. Verify both E441 cache copies against
each other and the frozen hashes. Reproduce E381 paired metrics,
E439, E440 and E441 results before measuring. Same D025 June
calibration, 2,317 players and 6,951 games. Use the main E377
tactical comparison and only original lows withdrawn by the fixed
1000–1100 rule. Compute bands by first pregame rating. The two
game roles are cleaner and other (useful low), relative to an
automated tactical proxy. Focus on 800–999 and report each band
separately. These counts are unweighted within bands.

## Features and bounds

For each of n nonforced choices let d be the smaller nonnegative
expected-point loss across the WDL and fixed curve on that same
move. Compute peak, the fraction with d at least .30 (tolerance
1e-12), their product and the normalized spread
`((sum d)^2 / sum(d^2) - 1) / (n - 1)`, clipped to [0,1].
Concentration is one minus spread. All-zero games are unsupported.
A uniformly tiny loss can have high spread, so interpret it with
severity. No tactical labels, outcomes or identifiers enter features.

Primary vector is peak and rate. Also report each alone, their
product, peak with spread or concentration, and the primary vector
plus either spread or concentration. For a fixed vector, consider
all restoration rules nondecreasing in every component. Any cleaner
game at least as large in all components blocks a useful game,
including exact ties. Count all unblocked useful games. This is a
sharp upper bound at zero cleaner cost because the union of their
upper sets admits no cleaner game. It uses hindsight. Count unblocked
useful cases supported by another unblocked player's upper set and
useful cases with just one blocker. Report largest change in either
direction when deleting an entire player and recomputing the bound.

For sensitivity, for each player separately remove all their games
and then test whether the remaining cleaner observations block each
of their own candidates. This rule takes the largest possible region
avoiding all observed cleaner games in training. Record held cleaner
and useful counts. Nonzero held cleaner cost rejects this maximally
permissive rule only. Do not equate this stress test with an
independent validation or a bound on all possible fitted rules.

## Conditional comparison and next step

Match within starting band. Require at most a 1.5 ratio in nonforced
choice counts and no more than .03 absolute difference on each
E377 original percentile. Players contributing both game types are
paired internally when compatible or removed from matching. Pair
the remaining singles by maximum-cardinality bipartite matching,
using source order and augmenting paths. No player appears twice.
Report wins, losses and ties for ranking a useful restoration above
a cleaner restoration by peak times rate. Also report the four
component comparisons. No inference from alternate pairings.

Consider further development of this direction only if the primary
bound allows five recoveries in the 800–999 band, held-player
stress recovers at least five without a cleaner restoration, and
at least 20 pairs are matched with more product wins than losses. Secondary diagnostics cannot
override failure. The small number of cases limits inference.
Keep E440 as a research comparison. No independent panel is opened.

## Verification

Run `./research/experiments/E442-loss-patterns/replay.ps1 -Revision <full freeze hash>`
from the repository root with E281_SOURCE and E441 run
`b211172807c54478982e384a4fbdee54`. Two independent sequential
exports. Require synthetic checks, inherited proofs and identical
receipts, result hashes and normalized records. One logical CPU,
6 GiB heap, 900 s and under 4 MiB JSON per run. Stop on mismatch.
Retain aggregate results only.
