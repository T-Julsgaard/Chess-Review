# E303 · Independent single-game evidence and strength uncertainty

2026-12-30. Research on local main after cea878bf. No isolated
research branch or checkout present. [E302](../E302-zero-opportunity/RESULT.md)
needs a separate test, especially for beginners. [E299](../E299-independent-ranks/RESULT.md)
found persistent beginner overestimation. Do not lower estimates
based on one game. No production changes or external sharing.

## Separate players

Reuse [the approved July frames](../E299-independent-ranks/terms.md)
under the shared guard and [D018 inventory](../../datasets/D018-independent-ranks/acquisition.json).
No new acquisition. Exclude all earlier games and accounts through
D018, including opponents. Same event eligibility as E299, now one
game per focal player. Hash order by game ID using E303, independent
hash bit for the focal side before band checks. Both accounts unique.
First 1,200 general games, then up to 1,200 extra below 800, 800 at
800–999, 600 at 1000–1399, 500 at 1400–1799. Include general players
in reported bands. No topping up. No result or stability filter.
Single-game sampling can admit players missing from multi-game
panels. Do not equate this sample with extension users. Reconstruct
membership from the same raw frames in a clean export.

Reopen compatible caches through D018 only for exact query reuse.
Paired cold full-history Stockfish 19 and 18, 20,000 nodes, one
thread, exact played restrictions as E299. Twelve workers maximum,
12 pilot games each, per-game pause and restart. Expect about
60–100 minutes total. Stop if projection exceeds three hours or
256 MiB or available storage below 4 GiB. Freeze selection and
both observation archives before scoring. Lock the analysis before
opening any outcomes. Repeat results in a clean export.

## Confirmation of limited evidence

Use E302 measures unchanged, no refitting. Report every group.
Count strict and relaxed endings, recovery, disagreements, wins
and draws. For a useful SF19 contextual warning, require at
least 100 general and 75 below-800 strict endings with ten or
more decisions before the suffix. In each, require at least 90%
of qualifying estimates to rise by 100 or more when including
the suffix, median rise at least 150 and at least 20% crossing
from at or below rounded account to above. Report Wilson 95%
intervals for the rise fraction as descriptive uncertainty. Low
counts are unresolved. Do not apply a numeric correction or imply
a forced loss. Check the same games with Moves only and compare
SF18 fixed-node behavior separately. SF18 primary context is
unmeasured here. A frequency check cannot approve a UI change.

## How wide should a strength estimate be?

The published Moves only estimate and E284 with and without
clocks are all frozen. No player rating, result, score-sheet
identity or opponent rating as predictors. Compare errors against
recorded pregame Lichess blitz rating. Report mean absolute error,
signed bias and share at least 300 away. For each E284 route count
reductions where the shipped prediction was already at or below
target. Do not promote a model that further reduces such values.
With rating keeps recorded strength intact and must never be scored
as a prediction against itself. The contextual estimate is a
game-performance convention only.

Calibrate illustrative ranges on the first game per general D017
player, 1,500 disjoint development accounts. Never use D018 or
D019 for calibration. For each engine and estimator separately,
take absolute residual at sorted rank ceil(.90 × (n+1)), one-based.
Symmetric range around each raw estimate. Also compare the same
procedure within predicted bands below 1200, 1200–1599, 1600–1999
and 2000+, reverting to the global width below 100 calibrators.
Use the same frozen widths with D019. No clipping, no tuning.
Report coverage, width and misses by direction for all samples.
A range needs at least 85% coverage in the general group and
every true band below 1800 with at least 100 examples, at least
100 examples per such band, and mean width at most 800 everywhere
tested. These limits are screening choices. No unconditional
individual coverage guarantee. If ranges miss beginners or
are too wide, prefer direct decision evidence and show no precise
strength conclusion for a single game. Score improvement alone
cannot override the no-harm requirement.

One-game strength,
game performance, peer evidence and factual engine agreement
answer different questions. No human preference claim.
