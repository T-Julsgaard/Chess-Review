# E372 · Reopening saved verification

2027-01-01 · [Locked protocol](plan.md) · [Results and source hashes](results.json)

**Pinning a new worker alone leaves an old cache entry unchecked.** In
the four-offer fixture, both the shipped code and the worker-only
prototype displayed all four awards when the saved verification came
from the other build. Neither issued a new request. Validating the
stored evidence before classification and cache reuse held those
awards pending until the scoring build verified each move.

## What changed on reopen

| Saved condition | Shipped and worker-only | Validated prototype |
| --- | --- | --- |
| Correctly tagged 18 or 19, valid negative, or different legal winner | No searches | Same decisions, no searches |
| Only the header contradicts consistent scores and annotations | Four pending, no search | Four retained, no search |
| One mismatched build or major | Four awards reused | Rechecked only the affected root |
| Matching key but missing response, missing second line or mixed depths | Three awards, no pending request | Rechecked the missing decision |
| Four untagged legacy entries | Four awards reused | Four checks on first open, none on second |
| Two finished, then interrupted during recovery | Only root 6 needed on second open | Same recovery |
| Mixed primary builds | Restore declined | Restore declined |

When the preferred worker was unavailable during recovery, the
shipped path ended with just the two later awards. Both pinned paths
kept the first two, left the others pending and checked only those
two on the next healthy open. The validated arm kept updates in an
in-memory companion record bound to the exact original snapshot.
All restored cases preserved the primary scores and numerical
outputs. No scoring rerun was attempted on rejected input.

## What the library knows

The classifier's pending list describes unresolved automatic
verification in the open review. A library record stores the awards
known at save time. The existing [backfill test](../../../lib/brilliant-moves.js#L20)
asks only whether an array is present. Both four verified negatives
and four entirely unchecked offers saved an empty array. A partially
checked review saved two awards. All three arrays skipped backfill.
Opening the review could still rediscover the missing work.

For a separate copy missing its award list, the [saved-game helper](../../../analysis.js#L9279)
returned zero of four previously recorded awards under another
workspace's build and depth. Its empty result would also skip later
backfill. This tested the helper and array predicate only. No library
write or UI change occurred. Keep verification status separate from
the award count, and use the saved review's own context.

## Cost and next check

The [current receiver](../../../analysis.js#L6452) stores no explicit
verification build. Requiring it would make existing untagged
checks eligible for new background work. Limit this to affected
moves in the opened review, retain proven replacements across opens
and avoid an automatic sweep of the library. Skip building a history
key when there is no extra to validate. If SF18 is retired, keep
its scoring tag readable and mark any needed SF18 verification
unavailable. An SF19 reanalysis should be a separate explicit choice.

[E365](../E365-extended-verification/RESULT.md) observed one
secondary search over 15 seconds among 105 fresh searches on replay,
with a maximum of 30.84 seconds. That research timing cannot predict
typical browser delay or how many old reviews need work. Next,
measure time to a usable board separately from final annotation
time on short and long synthetic archives in disposable Chrome.
Include interruption, reopening, stale writes from another tab
and an unavailable historical engine.

## Scope

Two one-CPU runs at `04d8d996` on Node 26.13.0 matched the full
trace digest `349cefb91d779ff1d9578b9344e57e10ce67451fb5e4e1a88bf6e176835d8f01`.
The 20 synthetic cases compared three policies with scripted
workers and fresh VM state. Labels follow fabricated score lines.
The guard checks legal first moves, declared major and matching
metadata. It cannot authenticate a binary, replay full continuations
or certify score ordering. No browser, real engine, user archive,
durable migration or production change was involved.
