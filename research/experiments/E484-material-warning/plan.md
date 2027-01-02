# E484 · A same-move warning before the opponent replies

2027-01-02 · D025 June development only

[E483](../E483-deeper-material/RESULT.md) found five substantial
drops in 72 selected realized losses at higher depth. Test how
much a single-analysis warning would actually cost. These selected
outcomes are already known. Do not optimize the threshold or call
the comparison independent validation.

## Rules before measurement

Use the full E479 midpoint additions after E480's immediate-mate
veto. Keep every earlier E377 high, low and abstention fixed.
Examine both methods and separately their disagreement subsets.
Apply the following to every eligible game including those without
a high flag and without an actual capture.

1. Primary warning requires an avoidable material exposure under E289
   and a decline of at least 0.10 on both existing expected-point
   scales at the very same decision. Use only a position's legal
   moves, played move, and original 20,000-node scores.
2. Controls use the exposure alone or that score change alone.
   No further thresholds or rules. Waiving a flag does not lower
   the numerical estimate.

An exposure requires a legal clean capture worth three or more net
units after the played move and a legal alternative avoiding such
captures. Recover indices by checking legal replies without the
actual reply. Verify agreement with the original definition at
each possible exposure and confirm that all E481 realized losses
are included. A separate audit compares the frozen warning to
actual replies and to E483. Never feed these outcomes, later moves,
or the other games to the warning.

## Evaluation

Replay E474, E480, E481 and E483 aggregate hashes and exact query
selection before joining deeper results. Check each frozen engine
proof by history and restriction. Match every deeper label to the
exact game and decision. Record flagged and unflagged event counts,
same-move catches, collateral removals from unrelated warnings,
missed opportunities, and removals in games with no realized loss.
Require all five substantial events to be caught at the decision in
Peers and all corresponding events in Moves only. Require zero
same-move vetoes on the 67 other deeper cases. Count changes to the
12 target Peers flags individually and retain them all.

Keep every original pair denominator. Require the E476 screens and
no net decline relative to the original post-mate additions within
each 800–999 and intermediate main sample, and show individual
improvements and regressions. Use the stratified E476 player
bootstrap on full pairs, 5,000 draws and seed 484 onwards. Show
supplement and below 800 separately. The tactical ordering proxy
also uses exposure, so agreement with it is not independent evidence.
Report the original raw adverse counts even when the deeper engines
disagree. No changes to production, engines or rating.

## Reproduction

Run ./research/experiments/E484-material-warning/replay.ps1 -Revision
with frozen hash, E281_SOURCE and ignored E473, E474, E480, E481
and E483 input pairs. One processor, 6 GiB heap, target under six
minutes per pass with an hour limit. Reuse paired saved searches.
Store only ordinal exposure indices in the ignored compressed mask.
Match records, hashes, masks, aggregates and receipts across clean
archives. Keep each tracked JSON under 4 MiB. Restart interrupted
passes in fresh exports. No new searches or July access.
