# Finding Great moves without requiring an opponent error

**Recommendation for a trial** — use the same gap for every player and
position. Require the played move to be first in a completed depth-16
two-line search and the runner-up to cost at least **15 percentage points
of expected score**. Keep the existing Excellent, forced-move, opening,
mate and Brilliant rules. Use the existing first-pass scores and check
the remaining candidates after the board opens. This is a research result.
The extension is unchanged.

## Why change the definition?

We reused the [two-line study](../2027-01-02-two-lines/README.md) sample
of 100 public Lichess blitz games, 7,091 half-moves and 20 games per
rating band. All comparisons use the same scoring evidence and the
Brilliant rules at `3a04f1af`. The current rule awards 113 Great moves
after verification. This differs from the earlier 115 **initial** awards
before the separate sacrifice checks.

| Required gap | Uniform Great total | New vs current | Old awards removed | If all old awards retained | New defensive saves |
| --- | ---: | ---: | ---: | ---: | ---: |
| 5 points | 707 | 594 | 0 | 707 | 78 |
| 10 points | 451 | 353 | 15 | 466 | 78 |
| 15 points | 316 | 233 | 30 | 346 | 78 |
| 20 points | 260 | 194 | 47 | 307 | 71 |

These are full-depth references. The 15-point rule is the largest tested
gap that retained all 78 new defensive saves in this sample. In this
report a save means the best move lands within half a pawn of equal and
the next move leaves the mover at least two pawns down or facing mate.
A positive gap can also indicate a unique way to convert a win. The
calculation uses the extension's Stockfish 19 expected-score curve,
clipped at ±5 pawns. A drop from 50% to 35% is 15 points. This is not a
fixed centipawn difference or a claim about a person's winning chances.

- Of the 30 awards removed by the uniform rule, 16 still left the mover
  more than a pawn ahead with the runner-up. None met the save definition.
- 111 of the 233 additions recaptured on the same square immediately after
  a capture. Excluding them all would discard 40 of the 78 new saves.
  A recapture is a description, not a judgment of difficulty. The additions
  also included 62 quiet moves without capture, check or promotion.
- The uniform rule still awards 20 moves where the best move left the player
  more than a pawn down, and 14 where the runner-up left the player more
  than a pawn ahead. A relative gap alone cannot guarantee an absolute
  winning or drawing outcome. Review those cases before choosing a cutoff.

## How to avoid a full second pass

The number of Great candidates increased from 194 to 4,002. We reran
4,007 distinct game/position pairs including sacrifice candidates.
The first 15 games had every searchable alternative from the original
study. Replaying all 948 of those positions produced the same labels
as loading only the eligible candidates. The other 85 games had a
depth-16 reference for every decision reaching the expanded rule.
They did not have unrelated positions exhaustively searched.

1. Complete numerical scoring as today. Open the board immediately.
2. Keep the current Great and Brilliant checks at full quality. The old
   Great check now only affects which candidates get priority. Its
   preceding-error condition has no role in the uniform final verdict.
3. For each additional candidate, start **one** cold two-line search to
   depth 10. Examine completed, coherent pairs at depths 8 and 10. If
   either stage picks the played move with at least a five-point gap,
   or either stage is missing or invalid, request full verification.
4. Confirm with a fresh, cold depth-16 search. Only the completed pair
   can certify a Great. Keep probes separate from panel lines, move grades,
   accuracy and rating evidence. Always let a verified Brilliant take
   precedence.

The screen made 3,789 probes and selected 733 new positions for full
verification. Another 218 positions were protected, including sacrifice
checks. For the 15-point definition the screen retained all 233 new
labels, including 107 in games 1–50 and 126 in games 51–100. The
uniform replay matched 316 of 316 full-depth Great labels. The
alternative preserving old awards matched 346 of 346. Neither schedule
changed a Brilliant, accuracy or calibrated scoring input. We tested the
latter through the classifier with previously unscreened lines added
afterward to simulate navigation.

| Screen on the additional candidates | Depth-16 searches | New labels missed at 15 points | Saves missed | Extra search work vs checking all new candidates |
| --- | ---: | ---: | ---: | ---: |
| Check all | 3,789 | 0 | 0 | 100% |
| Require a match on the primary search | 2,152 | 1 | 0 | 54.3% |
| Depth 10 alone, two-point gap | 955 | 1 | 1 | 27.1% |
| Depth 10 alone, five-point gap | 627 | 2 | 1 | 19.0% |
| Depth 8 or 10, five-point gap | 733 | 0 | 0 | 22.1% |
| Depth 10 or 12, five-point gap | 719 | 0 | 0 | 29.1% |

Work here means engine nodes, including a complete restart after a
positive probe. Including protected positions, two-line work went from
76 million nodes under the existing schedule to 434 million with screening
or 1,696 million without screening. Primary scoring, optional navigation
and separate 200,000-node sacrifice verification are outside these sums.
This is about 5.7 times today's two-line search work. The additional work happens
after the first save. The same shortcut missed 73 new labels with a
five-point final threshold and six at ten points. Do not assume it works
equally well for every definition.

## Waiting time

In the first 15 complete games we included the visible starting position,
the primary pass and alternative searches. Full preparation needed 948
depth-16 searches. The existing schedule needed 38. The expanded schedule
needed 581 without a screen, or 115 plus 543 depth-10 probes with one.

| Schedule | Median total search work saved vs two lines everywhere |
| --- | ---: |
| Existing priority | 82.3% |
| Expanded, no screen | 34.1% |
| Expanded, screened | 73.9% |
| Same screen with separately timed probes | 73.0% |

These are modeled medians of paired per-game sums of worker search time.
For the main estimate we scale each retained root's time by the ratio of
probe nodes to full nodes and charge the full cold restart when needed.
The sensitivity check uses independent probe timings from a separate
four-worker run. The two pools ran under variable loads. Neither estimate
measures CPU energy or the elapsed time until the board opens.

### Same-game Chrome check

One 29-ply game in a disposable Chrome 159 extension copy on an i7-14700K.
We ran the uniform rule with and without the probe. Desktop used four
primary workers. The slow stress profile used one, 4× renderer throttling
and an additional wait of three measured search durations on each engine
reply. Both used one background worker. This can compound slowdown.
It is a stress simulation, not physical laptop evidence.

| Profile | Screening | First usable review | All Great checks complete |
| --- | --- | ---: | ---: |
| Desktop | Off | 1.3 s | 16.6 s |
| Desktop | On | 1.2 s | 10.9 s |
| Slow simulation | Off | 12.0 s | 60.2 s |
| Slow simulation | On | 12.4 s | 45.8 s |

Times are measured from initialization until the first save call and
until the background queue and visible panel were both ready. One
observation per cell under variable load. The prior default on this same
game finished its checks around 33–34 seconds in separate runs. Use the
counts to understand the difference. The old rule found one Great.
Both expanded runs found the same four, preserving the original scores,
accuracy and the first requested variation. Screening needed eight
full-depth positions including the visible board, down from 13. It also
needed nine cheap probes. The timing prototype runs to completion on an
idle visible page. Its temporary queue modifications do not implement
persistence, cancellation or user interaction during the probe.

The first exploratory run missed the injection of the screening step.
Its cache count exposed the problem. The retained harness normalizes
line endings, asserts the injection, checks both cache counts and verifies
the same four awarded moves. Only the reruns with the uniform rule and
these checks are shown.

## Reliability and limitations

The [plan](PLAN.md) selected the two-stage screen after inspecting 35
games. The first 50 games were the development slice. The second 50 served as
a replication slice for that choice. Prior exposure, rating quotas and a
single time control limit generalization. The uniform threshold was
compared alongside an approach preserving old awards. The uniform
recommendation is exploratory. Zero observed misses does not prove that
every future tactic will survive screening.

- The cold depth-10 check matched both root moves, scores and node counts
  on all 543 probes. Two full continuations differed beyond the first
  move. The screen only consumes the first moves and scores.
- The separate depth-18 check sampled up to one new label per game per
  recapture group in the first 50 games, in fixed hash order. All 58
  still picked the same best move. Only 54 still cleared the gap, including
  30 of 32 recaptures. This checks stability using the same engine.
  There was no independent human review.
- Before a rollout, validate on fresh games, especially close calls,
  recaptures and already decided positions. Test on physical laptops.
  Confirm queue cancellation, stale search rejection, retries, resuming
  partial games, pending counts and quiet CPU use during navigation.
  Preserve routing decisions across saves so merely visiting a move does
  not change an award. Keep Advanced's full calculation independent.
  The normal UI progress callback is throttled. Capture both complete
  iterations inside the engine adapter without raising the UI refresh rate.

## Reproduction

Use Node 26 and the prerequisites from the [review scheduling study](../2027-01-02-review-priority/README.md#reproduction),
including the verified D001 preflight and the retained input evidence.
The scripts read the pinned product from Git and use ignored scratch
directories. Run from the repository root.

```sh
node scripts/bench/open-great-collect.mjs --pilot
node scripts/bench/open-great-collect.mjs
node scripts/bench/open-great-extract.mjs
node scripts/bench/open-great-check.mjs
node scripts/bench/open-great-replay.mjs
node scripts/bench/open-great-report.mjs
node --test scripts/bench/open-great.test.mjs
```

Collection uses eight workers, with cold 16 MiB hash, skill 20 and full
move history. Independent checks use four workers. Checkpoints resume
by game under `scratch/open-great/`. The report reads all 100 game records,
verifies linked evidence digests and prints the [aggregate](results.json).
Timestamps and elapsed costs can change on rerun. Use a fresh scratch
directory when changing collection parameters. The optional Chrome test
also needs the earlier desktop and slow full-game browser records.

```sh
node scripts/bench/open-great-browser.mjs
node scripts/bench/open-great-browser.mjs --unscreened
```
