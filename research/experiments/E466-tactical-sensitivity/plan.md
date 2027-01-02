# E466 · Can one disputed event change the benchmark?

2027-01-02 · D025 June development · [E465](../E465-train-all-pairs/RESULT.md)

## Why

With the original tactical audit a miss or an avoidable material
drop can be adverse even if the opponent never cashes in. A sacrifice
can also look adverse. Measure the sensitivity of the comparison
itself and test the original displays on different legal events.
No label replacement or tuning. Inputs and scoring are the E452–454,
E460 and E462 June replays with the same held-player exclusions.
E465 failed and is not under consideration here.

## Sensitivity

Keep every player, including players with no qualifying pair.
E293 selects the largest absolute rate difference of at least
.05 minus 1e−12 and E324 retains the E314 exceptional subset. Each
game counts a nonforced move at most once as adverse. For every
game independently consider changing the adverse count by +1 or −1
within [0,n]. Recompute its rate with n fixed. Change no other count
or feature. This exhausts the possible one-label changes to the three
rates. No probability of mislabeling is implied. Measure the number
of histories where any single change can do each of the following.

* Create eligibility in an originally ineligible history, or
  eliminate it entirely in an eligible one.
* Make the original ordered pair fall below the required gap, tie
  or reverse order, or lose its E314 exceptional status. Keep the
  original pair orientation when checking these events.
* Change E324's pair choice with some pair still eligible. Separate
  changes possible even when editing only the third game.

For the original chosen cohorts (all, E377 incomplete and E314
exceptional), retain the original comparison as primary. Report
subgroups where its **ordered gap** always remains eligible or can
fail, where selection always returns the same ordered pair, and
where the worse game's realized-drop count divided by its n would
still beat the cleaner game's full adverse rate by at least .05
minus 1e−12. A retained gap need not imply retained pair selection.
Preserve the exact chosen E460 and E462 counts and effects in all
original cohorts. No robust subset can rescue the earlier failures.

## Separate legal events

Using every three-game history, take E324's first actual mate
with neither a missed nor an offered mate versus a game with either
a missed or an offered mate. Separately take the first zero-adverse
game versus one with an actual clean material reply under E294,
using E315 first in chronological iteration order without E324's
same-result restriction. No game result is required or inferred
from the cached evidence. Report overlap with the original selected
pair in either orientation, and counts for players without an E324
comparison. These are additional checks that can share players,
games and labels. Actual replies do not prove a sacrifice was bad.

## Scores and limits

Keep the three samples and four starting bands separate (two for
extra beginners). For each contrast report display order with
half credit for ties. Compare the E460 half and E462 pooled with
RMS Peers and their account-free percentiles with the corresponding
RMS percentile. Include current SF19 Peers vs RMS and current SF19
Moves only vs E315 Direct as contextual comparisons. Strength scores
are not intended to predict performance. Report the two general
samples combined descriptively without supplements. Use E452
5000-draw paired player intervals for all original pairs, robust
ordered gaps, vulnerable ordered gaps and both additional legal tests.
Use successive seeds from 466 in report order and omit intervals
below 40 or for degenerate limits. Show cells with no evidence.
Flag a mismatch for further investigation when the change versus
RMS is positive on the original contrast but negative for actual
mate or realized material in both general samples in a band, or
vice versa. Require at least 40 players in each of the four cells.
This is a directional diagnostic. Never infer that a single event
explains a full game's performance or that sparse data are a pass.

## Execution

Run `./research/experiments/E466-tactical-sensitivity/replay.ps1 -Revision <full freeze hash>`
from the root with E281_SOURCE and ignored E453 run
`b1f95b5282274b1f90f5eb205f6b0f7c`. Two independent clean exports,
one logical processor, 6 GiB heap, inherited pilot under 180 seconds,
1800 seconds per pass. Estimate 2–4 minutes each and under 4 MiB per
tracked file. Restart interrupted runs from scratch. Require matching
normalized records, receipts, scores and targeted checks. Reuse
all observations. No additional searches or runtime edits.
