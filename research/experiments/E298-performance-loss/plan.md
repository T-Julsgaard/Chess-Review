# E298 · Can large mistakes still matter in one-sided positions?

2026-12-30. Research on local main after `6a5b3a2d`. No isolated
research branch or checkout available. [E296](../E296-protect-strength/RESULT.md)
found an automatic tactical contrast useful but could not confirm
the recovery adjustment in either ranking method. Expected points
can change very little once a position is lopsided. Test a bounded
centipawn component as evidence of decision quality there. Serious
errors in an already-lost position cannot change the result, so
check the cost to ordinary games and reversals separately. No
comparison to a personal best or claim of human agreement.

## Development only

[D017](../../datasets/D017-longer-history/README.md) already supports
the [E297](../E297-longer-history/RESULT.md) engine-free strength
analysis. It has no paired engine observations. Use exactly the
first three games in every six-game group, 6,645 games by 2,215
players below 2500. No result or score selection. 1,500 unstratified
players plus 715 supplemental. Report general players separately
and each starting band including general players. Keep the same
13,290-game D017 inventory. No new enrollment. This screens
performance only. No new fit or confirmation for rating reductions.

Same fixed 20,000 nodes, complete histories, cold single-thread
Stockfish 19 and 18, exact played restrictions and legal verification
as E296. Check all compatible previous histories through D016 and
share identical prefixes. Twelve workers maximum. One observation
per game per engine, atomic verified checkpoints. Expect 100–145
minutes for search plus 10–20 minutes admission and final checks.
Allow 256 MiB checkpoints. Pilot first 12 games per build and stop
if projected search exceeds three hours or checkpoint cap, or free
space below 4 GiB. Keep checkpoints and use the explicit pause
file for shutdown. Commit protocol and collection before search,
comparison code, reference and observations before scoring. Replay
from frozen inputs in a clean export. No changes to the extension.

## One candidate

Control is the E288 mean of the per-move nonnegative losses on
Stockfish WDL and calibrated expected points, averaged equally.
For the candidate, clip each centipawn evaluation at ±800 and
map signed mate to the corresponding endpoint. Subtract the
played score from best, ignore the first 20 centipawns and scale
linearly to one by 300 centipawns, clipping to [0,1]. Average this
component and control loss equally for each nonforced move.
Equal weight across decisions. A delayed winning mate with both
scores at the endpoint incurs no extra penalty. Always preserve
the previous control and E295 comparisons for context. Rebuild
the reference using exactly the 6,300 training sides from E295,
including 924 eligible performances below 1000. Require numerical
identity for existing scores. No result, tactical audit or clock
values enter the new loss. Moves only ranks against the global
training distribution below 2500. With rating uses the frozen
E292 local distribution. A rank never changes recorded strength.

## Checks fixed before search

One primary contrast per player. E293 largest gap in the E289
adverse opportunity rate across three games, at least five
percentage points. This legal-move diagnostic finds missed clean
captures or avoidable exposure. It can misread sacrifices and
ignores strategy. Do not feed the labels into performance scores.
A lead or reversal requires ≥20 percentile points. Net is the
clear lead fraction minus reversals. Require ≥75 eligible players,
≥3 percentage points more net than control with strictly positive
lower interval, reversal rate increase ≤2 points, cleaner game
in bottom fifth and worse game in top fifth each no more than
three points worse overall, in general and per band with ≥30 pairs.
Apply four contrasts (two builds × two methods) with 20,000
paired player bootstrap replicates, seed 298, 98.75% two-sided
intervals for a 5% Bonferroni family. Related builds share games.

Also report same-outcome subset, E294 event-free versus event
pairs, effects on global and peer extremes, changes on the general
set, exact top moves and cross-build stability. Check how often
substantial material losses are mostly invisible on the original
curve and whether this concentrates in lopsided positions.
Report wins ranked low and losses ranked high as disagreement,
not correctness. As a secondary check, real-game shipped SF19
context display versus rating. Never substitute fixed-node scores
for the separate SF18 depth route. No individual Elo calibration
or human inference. Confirm promising changes on new accounts
and blind judgments before considering deployment.
