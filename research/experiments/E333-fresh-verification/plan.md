# E333 · Confirm the cost of checking likely offers and near misses

2026-12-31. Replicate the fixed [E331](../E331-verification-cost/plan.md)
comparisons on **all** [E332](../E332-fresh-brilliant-offers/plan.md)
ordinary and decisive offers and near misses in August. No depth
changes, new cutoffs or selection by final award. The wider check is
the sole prospective candidate. Other options remain diagnostics.

## Admission and procedure

Use D001 D002 guarded test preflight and E332 admission with exact
D025 and E325, E330 and E332 bindings. Reuse 20,000-node pairs.
No retained 200,000 or million-node searches on these disjoint
histories. Evaluate both budgets for each case with the E329 and
E331 hash-checked SF19 Lite protocol, one thread per engine,
full legal prefix, cold state and restricted played moves on
non-top choices. Deduplicate identical ordered queries at each
budget. Reuse compact evidence for deterministic replay. Verify
raw score, legal root, depth and restriction at all budgets.
No board filter changes. Keep cases with the original shortcut for
the primary comparison and repeat without unadmitted offers as in E331.
Record any changed details separately. No apparent misses beyond
the predefined window can be detected.

Apply E331's frozen checks to the independent panel. Compare the
combined eligibility screen against the million-node proxy at the
same positions. Report both directions of error, improvements,
new disagreements, people helped and harmed, gains below 2000,
counts per initial category and totals. Report work across all
12,270 focal games, including games with no checks, relative to their
full number of compact 20k queries. For repeated queries count the
additional work as if each game were reviewed separately. Counts
are unweighted as in E331. Report general-only diagnostics to expose
the contribution of the 34 additional beginner players.

Require **all** E331 gates for the wide policy, including positive
overall and below-2000 net, at least two repairs per new error, no
increase in either error direction, positive gain after the in-check
change, at most 5% extra requested nodes and at most two positions
at the 99th percentile. Additionally require positive lower 95%
limits for both net differences per sampled player (all and below
2000, unweighted, resample entire three-game clusters among players
with a screened case 5,000 times with seed 333). Report sample sizes.
A pass supports a prototype evaluation only. The deeper engine is
a correlated proxy, this is pre-book eligibility and no human
judgment, full-game delay or extension deployment follows.

## Timing and reproduction

Two checked runs with independent searches and exact comparison of
aggregates and compressed observations. At most four single-thread
workers each, eight engines total. Use balanced deterministic queue
order, 24 evenly spaced pilot decisions and up to two hours per
run. Based on E331, expect roughly 1,200 decisions, 4,000 searches
and 12–25 minutes per run with four workers, plus admission. Retain
under 64 MiB proof. Store validated incremental checkpoints in ignored
per-run directories. Fail on disagreement. Bind configuration,
source revision, receipts, output hashes, environment and seed to
both runs. No tuning on this panel.
