# E393 · Compare the entire migration with today's SF18 reviews

2027-01-01. Development compatibility study. No new searches, fitting,
threshold choice or extension changes. Freeze before measurement.

## The question

[E310](../E310-engine-switch/RESULT.md) compared the two current builds.
[E335](../E335-peer-confirmation/RESULT.md) and [E387](../E387-account-matches/RESULT.md)
studied new formulas with SF19 held fixed. Neither comparison tells us
how much the **combined** transition would change an SF18 review.
For each side estimate both steps and the full change. A second step
can amplify or undo a first step. Never add absolute step sizes.

Use [D004](../../datasets/D004-rating-prefix/README.md) development input
only, guarded D001 D002 training preflight and E282 loader, train and
validation separately, then pooled. Recreate E310, requiring its exact
baseline tables, input hashes, receipts and both prior runs before
reporting new comparisons. Check E315 and E330 fitted evidence as in
E387. Retain the same SF18 depth 16 peer review and 20,000-node fixed
searches per build. Compare peers on the 1,276 games with all three
protocols and Moves only on all 3,750 games. Both colors count.
Report an identical depth subset for Moves only. Verify each game,
side, decision count, current published display and agreement of public
and E330 peer scoring. No test score files in either export.

## Outcomes

* The three steps are SF18 current to SF19 current, SF19 current to
  research and SF18 current to research. Compute signed and absolute
  shifts, tails at 100, 300 and 500, up, down, unchanged, strict
  crossings of the rounded account. All estimates use the 50-point grid.
  For shifts of at least 300 from SF18, count those present in both
  transitions, newly introduced, resolved, and those reversing sign.
  Separately count where the candidate moves closer to SF18 or farther
  away than SF19 current. These are risks for product review only.
* Use RMS Peers with the actual header and frozen 30,000 row June
  reference on common support. Require E330's support for current,
  E313 and June. No fallback or missing estimate counted as a match.
  Show availability and matches to the rounded account. Never evaluate
  accuracy of Peers by distance from its own input.
* Moves only uses E315 direct, no move clocks or account inputs.
  For each comparison, count helped, tied, harmed, absolute error
  increase ≥100, further reductions when already low or tied and
  the amount of those reductions. Use the exact pregame rating,
  including when evaluating rounded displays. Also report raw score
  errors and harms. Tabulate further displayed reductions against SF18
  persisting, appearing or disappearing under the complete transition.
* Main scope below 2500. Also show below 2000, below 800, 800–999,
  1000–1399, 1400–1799, 1800–1999, 2000–2499, 2500+ and all.
  Report empty groups explicitly. Any new large move or further cut
  requires review. No recommendation to change a default on stability.

The E283 input to E315 was fitted using E282 training rows and selected
on validation. Even validation is exposed. These errors measure impact
in the development sample only. The sample is restricted, two sides
can share a game, and no new player or performance inference follows.
Do not use the outcomes to tune the model.

## Reproduction

From the repository root, run the synthetic tests then execute the
two independent sequential exports at the registered revision.

~~~powershell
$d = 'research/experiments/E393-default-migration'
node --test --test-concurrency=1 "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

One logical CPU. Expect 3–8 minutes per export. Limit 30 minutes per
stage, 6 GiB Node heap and 8 MiB final results per pass. Check progress
at 36 games and every 500 within each split. The unit of recovery is a
complete export. Resume with the printed run ID via `-Resume`, verifying
the original revision and completed stages before reuse. An interrupted
stage restarts in a new directory. No row outputs. Require identical
code, input, receipt, estimate and result hashes. Stop at any mismatch.
