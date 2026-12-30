# E294 · Decisive mistakes and repeat beginners

2026-12-30. [Plan](plan.md) · [Matched analyses](supplement.md)
· [History check](history.md) · [D014](../../datasets/D014-beginner-triplets/README.md)

## Data and comparison

The [Lichess open database](https://database.lichess.org/) publishes
CC0 games. We collected 24 consecutive frames from a previously
unused range of the registered August 2026 archive to find players
with multiple games close together. This expands sampling within
the approved period. It cannot measure seasonal drift. Of 343,825
complete records, the sampler retained the first three eligible
games from each of 229 players with different opponents, at the same
time control. All 916 accounts were absent from the earlier panels.

59 players started below 800, compared with three in E293. We
kept the shortfall against 120. All other quotas filled. Games
are standard rated Lichess blitz with normal terminations and
opponents within 200 points. The targeted mix and short period
limit generalization. Each method uses the same 687 games.

A **drop** is a nonforced decision where engine expected points
fall from at least 0.35 to 0.10 or less. This is a fixed-budget
engine judgment. A beginner may still win. The proposed adjustment
weights later decisions at one quarter while the best move
offers at most 0.10, ending the episode at 0.25 or more. The
mistake keeps full weight. No additional engine calls are needed
for the arithmetic. This study does not time the browser extension.

For each build, [both reference scores](train.json) were computed
from 2,850 D004 training games and 300 D010 reference games.
6,300 sides per build matched the earlier numerical scores exactly.
Moves only uses the D004 reference below 2500 without the player's
rating. With rating uses E292's condition weighting, including
the expanded beginner sample. Each variation is ranked against
its own reference. Higher percentiles mean stronger game performance.
The comparison is between research methods. No shipped SF18
depth-based percentile was evaluated.

## Status

Sampling and both reference runs complete. Search in progress with
up to 12 workers, registered inventory pending. Both 12-game pilots
passed. Projection 12.64 minutes of search, 10,466,556 checkpoint
bytes. See D014 for pause and recovery. Once the observations are
locked, run scoring and independent replay before review.
