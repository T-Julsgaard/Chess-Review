# Great moves at first review with Stockfish 19 Lite

**Test a priority schedule on physical laptops before rollout.** It preserved
the initial Great labels and move grades we checked. It reduced time to the
first usable review by 73% on the slowest simulated profile in the short
public game. The price is a wait for unseen variations and one incomplete
Advanced statistic. No shipping code or settings changed.

## Time until the review appeared

Elapsed seconds in isolated Chrome for one 29-ply public blitz game.
Each cell is one observation. The primary scores and accuracy agreed.
Deferred showed zero Great moves at first save. Both other schedules showed
the same one Great move, with two lines ready for the current position.

| Profile | Deferred | Full two lines | Priority | Priority time saved vs full |
| --- | ---: | ---: | ---: | ---: |
| Desktop | 1.1 | 7.8 | 3.3 | 58% |
| Mid simulation | 3.3 | 24.3 | 9.2 | 62% |
| Slow simulation | 12.4 | 110.0 | 29.2 | 73% |

Priority had four of 30 positions cached in this game. All four requested
new positions returned the same depth-16 variations as full search,
including the scores and continuations. The board could move while the
panel was still calculating. These are elapsed times after first save.

| Profile | Median board update proxy | Median new lines | Slowest new lines | Revisit |
| --- | ---: | ---: | ---: | ---: |
| Desktop | 11 ms | 0.62 s | 1.72 s | 10 ms |
| Mid simulation | 21 ms | 1.25 s | 3.32 s | 6 ms |
| Slow simulation | 40 ms | 2.61 s | 7.21 s | 10 ms |

The five-ply tactical control also showed its Great immediately with both
two-line schedules. On the slow simulation it took 5.6 seconds with
priority, 10.0 seconds with full and 2.6 seconds with deferred.

A separate **175-ply stress case** took 5.3 seconds on desktop and
84.3 seconds under the slow simulation with priority. Primary scoring alone
took about 76 seconds on the latter. Both showed the same two Great moves
and five cached positions. This case had no full browser comparison.
It shows why prioritizing alternatives alone cannot guarantee short waits.

## Rapid navigation and CPU work

A separate run of the 29-ply game jumped four times with 75 ms pauses,
then requested the last position again and waited for its lines. Both
full and priority returned the same final lines as the sequential full
run. The test checks the final state, so it cannot exclude a transient
stale display during a jump.

| Profile and schedule | First review | CPU seconds to review | Burst through final lines | CPU seconds through burst and revisit |
| --- | ---: | ---: | ---: | ---: |
| Desktop full | 7.4 s | 30.4 | 0.36 s | 31.2 |
| Desktop priority | 3.3 s | 10.6 | 1.82 s | 13.9 |
| Slow full | 96.0 s | 148.0 | 0.69 s | 149.8 |
| Slow priority | 27.3 s | 42.6 | 7.16 s | 54.0 |

CPU seconds are deltas summed over Chrome processes in the isolated
browser, including rendering, engine workers and throttling overhead.
The samples bracket iframe creation, first observed completion and a
350 ms settling period after the cached revisit. Processes that exit
between snapshots may be missing. Compare schedules within each profile.
These counters cannot estimate laptop energy use.

## Quality and completeness

We replayed the [previous study](../2027-01-02-two-lines/README.md)
using its verified D001 public Lichess blitz training sample. These were
100 previously examined games, 20 per rating band, with 7,091 half-moves.
This measures agreement with the existing engine and classifier.
It gives no independent estimate of tactical correctness or rating accuracy.

- Across 194 decisions that needed an alternative to judge a Great,
  priority retained **115 of 115** initial Great labels and added zero.
  Deferred missed all 115 at first save. Move labels and grades agreed
  between priority and the reference. All three kept identical accuracy
  and calibrated scoring inputs. The primary evidence was shared by design.
- Only 15 games (937 half-moves, 15 Great labels) had every alternative
  available for comparison. In the other 85, the reference covered all
  Great decisions but lacked unrelated alternatives. Those games check
  replay consistency and cannot rule out every effect of skipping work.
- Separate verification of 28 possible sacrifices upgraded 15 moves to
  Brilliant, including two previously marked Great. Both schedules agreed
  after verification. A first-save Great can still be promoted later.
  The replay shares verification evidence and excludes this work from
  first-save timings.
- In the complete sample, priority searched 38 of 948 positions for a
  second line upfront. **Only moves found** was ready for zero of 30
  player sides. Adding 892 eligible positions restored exact agreement for
  all 30. Showing a partial count as final would be misleading.

### Cost of requesting the missing statistic

For each of those 15 games we assigned the next search to the first free
worker within each sequential pass. Times came from the prior study's
recorded cold searches under load. These are modeled medians of paired
per-game savings, excluding browser overhead, navigation and later
sacrifice checks. Negative savings mean a longer wait.

| Workers | To first review | With Advanced filled immediately |
| ---: | ---: | ---: |
| 1 | 82.3% | 0.7% |
| 2 | 82.0% | −0.1% |
| 4 | 79.8% | −1.3% |

## Before changing the extension

1. Keep depth 16 for Great decisions, the visible position and requested
   lines. Show a loading state for a new position, cancel obsolete requests
   and cache completed results. Never show another position's line.
2. Offer a deliberate, cancellable full calculation for “Only moves found”
   with progress. Opening Advanced should not trigger it silently.
3. Persist partial coverage. At the pinned revision, reopening a saved game
   calls `missingReviewLines` and starts work on every missing position.
   Test reopening, interruption, changes of settings and multiple tabs
   before release. Keep a full-search option for users who want instant
   navigation through all positions.
4. Verify on physical entry-level laptops on battery and mains, with
   repeated short, typical and long games. Include thermal slowdown,
   actual power draw, background tabs and the upper tail of panel waits.

## Measurement details

The [plan](PLAN.md) froze the product at `77c8ffd6`. A temporary extension
copy ran Stockfish 19 Lite WASM in headless Chrome 159 on an i7-14700K.
The desktop profile used four workers. The mid and slow profiles used
two and one respectively. Chrome renderer slowdown was 1×, 2× and 4×.
We also held engine replies for zero, one or three additional measured
search durations respectively, since renderer throttling may affect
workers inconsistently. This can compound slowdown. These are stress
scenarios, with no mapping to a particular laptop. Waiting adds wall time
without simulating battery drain or sustained heat.

Full runs the normal foreground pass. Deferred skips that pass and keeps
the idle queue to approximate the earlier behavior. Priority observes
`onlyGoodReply` during classification after primary scoring and adds
potential sacrifices and the visible position. It filters the foreground
queue to those positions and requests other lines on navigation. All use
the same 20,000-node scoring pass and full skill. Priority preserves
cold depth-16, two-line searches with game history. The primary and
alternative hash sizes are 32 and 16 MiB respectively.

The browser timer starts just before main initialization and ends on the
first completed review's save call, before disk flush. The board proxy
waits for two animation frames after navigation. Panel timings poll for
available lines at 12 ms intervals. The foreground tab was visible,
animations disabled, and the order rotated across profiles. Sample sizes
are small. Differences in load and browser startup matter.

## Reproduction

Use Node 26, installed project dependencies, Chrome and the pinned product
commit in Git. Follow the [prior preflight](../2027-01-02-two-lines/README.md#reproduction)
for D001 and set `E281_SOURCE` to that verified tree. Point `TWO_LINE_RUN`
at the retained node run with its manifest and 100 game records. The
loader checks the receipt, fingerprint and original evidence digest.
A new timing run will have a different digest. This replay intentionally
requires the matching local evidence. Set `CHROME_PATH` outside the default
Windows installation.

```sh
node scripts/bench/review-priority-browser.mjs --pilot
node scripts/bench/review-priority-browser.mjs
node scripts/bench/review-priority-browser.mjs --cpu
node scripts/bench/review-priority-replay.mjs
node scripts/bench/review-priority-report.mjs
```

Browser cases and verification checks resume from ignored files under
`scratch/review-priority`. Use a clean scratch directory for fresh timings.
The report checks raw paired observations and writes `report.json`.
The [aggregate results](results.json) round values to five decimal places.
Run `node --test scripts/bench/review-priority.test.mjs` to check the
published results without the local input records.
