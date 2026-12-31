# E331 · Cost and agreement of a targeted sacrifice check

2026-12-31. [E329](../E329-brilliant-depth/RESULT.md) found 11
ordinary exits and eight entries in the exposed D024 shortlist.
The result crossed its follow-up threshold. Does an extra paired
200,000-node query on a small shortlist improve agreement with a
further 1,000,000-node check, after accounting for the new searches?
Reuse the same 265 selected cases. No appearance of new human
labels, no production changes and no further tuning on this set.

## Scope

* Start from [E327](../E327-brilliant-offers/RESULT.md) and E329.
  Guard D001 and D002 test admission, E321 panel, D024 scores,
  E327 observations and E329 input, replay and proof checks. Require
  matching member, engine, case order, game and restriction digests,
  actual move, legal roots, side and prior classifications. Reuse
  all 20,000- and 200,000-node observations. Use exactly the maintained
  single-thread cold SF19 Lite E329 protocol at **1,000,000** nodes.
  One engine per run. Full prefix, actual move restricted if needed.
  Validate raw search info. Keep compact deterministic queries,
  PV digests, node counts, depths and recovery indicators.
* Eligibility is passing the ordinary or decisive pre-verification
  screen as in E329. Maintain identical board logic. Changing the
  quality shortlist cannot settle final Brilliant awards, which also
  depend on the opening book, voluntary offers and other winning
  alternatives. Count switches between ordinary and decisive among
  remaining candidates. Repeat the comparisons after excluding
  E328's local removals using the in-check candidate.
* Compare (a) original 20k only, (b) recheck only currently eligible
  offers at 200k, (c) recheck only ordinary offers at 200k, and
  (d) also check the entire registered near-miss set, totaling 265.
  Use the 200k classification on every checked case and 20k
  elsewhere. In particular a candidate receiving a winning-alternative
  check cannot stay ordinary just because it was ordinary before.
* Use the million-node combined screen as an **imperfect reference**.
  Report true and false positives and negatives against that reference,
  repairs versus new disagreements, exits and entries, their separate
  contribution to the net change, early top-choice status and sample
  sizes. Include all, starting below 2000, general-only and original
  classes. Count each case once and show distinct games and players.
  Show mixed good and bad changes in one player. No hypothesis tests
  or population error rates. Sampling conditions on the baseline and
  leaves potential misses outside the window unmeasured.

## Work and decision

For each policy count selected queries, exact-recovery overhead,
positions, games affected, and 200k node requests relative to D024's
stored 20k unrestricted and restricted queries. Use requested budgets
including extra recovery passes for the new queries and the recorded
compact query count for the denominator. The latter omits any cache
reuse or recovery in the original run. Report extra requested nodes
per focal game, median, 95th, 99th and maximum across **all** 2,631
focal games, including games with no selected offers. Do not double
those values or turn them into browser delays. Report reference
engine wall time separately, never charge it to the proposed check.
No original scores would be overwritten by this diagnostic.

A policy merits an independent study only if it reduces disagreements
overall and below 2000, fixes at least twice as many as it introduces
overall, does not increase either type of disagreement overall,
has positive net gain after the in-check change, and adds at most
5% requested work across all focal games. Also require no more
than two extra target positions at the 99th percentile. Report all
policies. No selection on the new reference even if several pass.
Any deployment needs independent data, end-to-end delay, book,
multi-line and human review.

## Replay

No cached million-node pair set exists for these D024 cases. Run
two sequential independent checked exports. Pilot the first 12
cases before each complete run. Stop above a projected 90 minutes
per run or 16 MiB compressed proof. Expected approximately 400
single-threaded calls, about seven minutes per export plus admission.
Bind all code, controls and configuration to the exact revisions.
No tuning, seed or parameter estimates. Require exact agreement
of output and proof hashes. Retain the operating environment and
timings separately from deterministic evidence.
