# E469 · Does the July Peers result survive verified mating moves?

2027-01-02 · D026 historical July test · [E335](../E335-peer-confirmation/RESULT.md)
and [E467](../E467-mating-decision/RESULT.md)

## Question and limits

Audit the original independent E335 comparison after discovering in
June that a delivered mate can itself count as a missed capture.
This is a benchmark sensitivity check on already reported test data.
Use the same frozen RMS formula, training reference, peers and
SF19 observations. No June experimental fit, tuning, new searches,
strength inference, promotion or production changes.

## Procedure

Reconstruct E335 with its original checks including D026 membership,
exclusions, support and parity. Require the exact E335 aggregate
result hash before evaluating any revised comparison. Keep every
original score, decision count and prior mistake. As in E467,
replay each nonforced focal mate legally to its final position,
require the recorded event and confirm checkmate, an alternative
clean capture and no other adverse condition for each correction.
Remove that one adverse label and recompute its rate. Preserve all
other facts. Retain the edit mask hash in original July game order.

Reselect the five original comparisons. Report exits, entries,
reversals, switches and unchanged selections, separately for the
natural sample, under 2000, original bands and extra beginners.
Check unchanged mate selections per history. Require exact identity
of players, coverage, complete triples, game bins and mate controls
including both rating modes in every reported group. Material can
change if a game newly qualifies as clean.

Repeat E335's full report on revised labels with the same settings,
including 5000 whole-player draws and seed 324. Require its original
primary decision and both additional positive lower limits against
the shipped SF19 formula and the fresh reference for a surviving
pass. Report original and revised cleaner-game agreement and sample
sizes below 2000, by band and for exceptional contrasts. Ties count
half. Inspect direction for each band against the shipped formula.
No positive direction in a small cell constitutes a guarantee.

## Verification

Run `./research/experiments/E469-july-mate-audit/replay.ps1 -Revision <full freeze hash>`
from the root with E281_SOURCE, E297's verified prior and the
original D026 frames under research/runs/E335/frames. Retain the
existing read-only use of those frames through local hard links.
Budget 1 GiB for exports and evidence. Two sequential clean Git exports
on one processor, 6 GiB heap. Check synthetic tests and the original
36-game pilot projection (<7200 seconds). Expect about 15–20 minutes
per pass with cached observations, under 4 MiB per tracked file.
Rerun an interrupted pass in a new export. Require matching results,
receipts and normalized records. Retain no individual games or scores
in the tracked summary.
