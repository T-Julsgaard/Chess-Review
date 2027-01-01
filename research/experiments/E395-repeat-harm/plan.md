# E395 · Do the same players lose out repeatedly?

2027-01-01. Retrospective diagnosis only. Freeze before testing.
[E393](../E393-default-migration/RESULT.md) counted further cuts on a
development set. [E316](../E316-rating-spread/RESULT.md) compared one
and three-game averages without a current SF18 control. Neither tells
us whether the same people suffered repeated downward changes when
comparing the default with the SF19 model.

Use guarded D001 D002 test permission and the D018 histories from
[E299](../E299-independent-ranks/RESULT.md). Match E355 archives and
coverage for both 20,000-node builds. Check legal histories, restricted
moves and repeated queries, order and clock, earlier artifacts, roles,
training receipts and E316 published means. One focal side only.
These July players were excluded from E315 training. This panel has
been examined before. No new searches, fitting or July selection.

## Paired outcomes

Take all three games, using **each game's own exact pregame rating**
as the reference for that game. The unit is a player. Count 0, 1, 2
and 3 occurrences of each event for each transition. First report
rounded 50-point displays. Repeat without rounding. A further cut is
a decrease from a number at or below the exact rating. The primary
comparison is at least two such cuts for SF18 current to SF19 E315
direct versus SF18 current to SF19 current. Include the paired cross
table (new, persistent, resolved, neither). Also isolate SF19 current
to E315. A display tie to the rounded header is insufficient if
the actual rating is lower than that display.

Also count improvement, harm, harm of 100 or more in absolute error,
further rises when already high or tied and fewer estimates above
the target by 300 or more. Check for repeated 300-point overestimates
under each model, even if a smaller miss than before. Report mean
absolute error for the individual games separately from the estimate
obtained by averaging all three raw scores, rounding only at the end
and comparing to the first rating as in E316.

Primary is the unstratified sample below 2000. Secondary groups are
the whole general sample and all histories in each starting band
below 800, 800–999, 1000–1399, 1400–1799, 1800–1999 and 2000–2499.
The latter include targeted players. Never sum overlapping groups.
Describe counts and denominators only. Repeated errors merit review.
They do not establish cause, future performance or the probability
of harm among extension users. No conclusions about Peers or strength
from one exceptional game.

## Reproduce

~~~powershell
$d = 'research/experiments/E395-repeat-harm'
node --test --test-concurrency=1 "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

Two independent clean exports. One logical CPU, 6 GiB Node heap.
Estimate 1–5 minutes per export. Pilot 36 games per build and stop
if projected execution for a build exceeds 30 minutes. Cap study at
one hour per export, aggregates under 8 MiB. Resume via the printed
run ID and `-Resume` at the same revision. Completed stages recheck
all hashes, interrupted stages restart in a separate directory.
Require identical proofs, receipts, scores and aggregate hashes.
No per-player output, downloads or production changes.

## Admission amendment · 2027-01-01

The first export at `c884abb9` stopped before scoring during the
D018 roster check. It lacked the E297 exclusion cache. As in
[E384](../E384-recent-comparison/replay.ps1), copy the pinned local
`research/runs/E297/prior.json.gz` into each clean export after
test preflight. The original guarded roster loader must still verify
the cache. Restart both stages from scratch. No other change.

At `f106ad69` the roster check proceeded and source validation then
stopped before scoring because E299 frame zero was absent. Supply
the complete local E299 frame cache as in the same transfer script.
Keep frame verification and cohort reconstruction intact. No
acquisition or new evidence. Restart both stages.
