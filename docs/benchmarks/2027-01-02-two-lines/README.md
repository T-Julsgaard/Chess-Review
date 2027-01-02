# Stockfish 19 Lite two-line review timings

**Keep the depth 16 default for now.** None of the three node limits met
the 50% speed target after accounting for incomplete lines. A promising
fast mode would use depth 14 for ordinary positions and depth 16 whenever
the classifier needs alternatives to decide a Great label. That protected
the labels in this replay, but it changed one or both suggested moves in
357 of 941 positions with a choice. Validate the consequences for the
Engine panel, move grades, Advanced statistics and later Brilliant
verification before considering a rollout. No production settings changed.

This local benchmark used 100 public games across five focal rating bands,
7,091 played half-moves and 194 potential Great decisions. Depth 16 marked
115 moves Great. For timing and panel comparisons the sample was 15 full
games, 937 played half-moves and 948 searchable positions. We tested 1,120
distinct game/position pairs in total. The second depth 16 run returned
identical results for all 1,120. Primary accuracy and rating inputs were
held fixed. No inference about rating quality follows from these results.

## Fixed-depth follow-up

With four workers, every timed game finished its second pass faster at
both lower depths. Speed figures below are median **elapsed time saved per
game for the second pass**, excluding scoring. The full-game sample
contains 941 positions with at least two legal moves.

| Depth | Median time saved | Great retained | Extra Great | First move agrees | Both agree |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 16 | Reference | 115/115 | 0 | 948/948 | 941/941 |
| 14 | 60.8% | 114/115 | 7 | 728/948 | 577/941 |
| 12 | 87.5% | 112/115 | 8 | 655/948 | 456/941 |

Across the 15 games the second passes took 274.9, 67.0 and 36.6 seconds
in total at depths 16, 14 and 12 respectively. Load varied substantially.
One depth 16 game alone took 77.3 seconds. Use the paired medians above
for planning. At depth 14 per-game savings ranged from 47% to 92%.
Depth 14 kept 99.1% of Great moves, but only 94.2% of its Great labels
matched the reference. Depth 12 reached 97.4% and 93.3% respectively.
Every fixed-depth search returned valid final lines.

### Protecting Great decisions

The classifier can identify potential Great decisions using the existing
first pass before it needs the two alternatives. The targeted simulation
sends those positions directly to depth 16. There were 22 such positions
among the 948 full-game searches. Both mixed policies kept all 115 Great
moves and added zero across 100 games. This follows from using the same
reference search at every deciding position. It doesn't establish that
the Great definition is correct.

| Ordinary depth | Median second-pass work saved | First move agrees | Both agree | Critical positions lost / added |
| ---: | ---: | ---: | ---: | ---: |
| 14 | 58.2% | 731/948 | 584/941 | 13 / 15 |
| 12 | 82.1% | 658/948 | 463/941 | 20 / 24 |

These mixed results use the sum of each worker's measured search times
within each game. They are estimates from replay, not separately timed
browser runs. Protecting Great alone leaves other alternatives less
stable. A practical next test would compare a speed option with a way
to request full-depth analysis for the position being inspected. Check
tactical disagreements against a stronger reference before deciding how
many changes are meaningful.

## Node limits

Only 8, 14 and 49 of 948 searches respectively met the extension's
current depth and validity checks. Keeping that requirement and paying for
every retry would **increase** second-pass work by 5%, 11% and 19%.

For a more favorable comparison, accept a complete pair at any depth from
four up. Retry invalid pairs at depth 16. The table shows worker time saved
in the second pass. Matching the two panel choices means both ranked moves
agree, across 941 positions with a choice.

| Nodes | Usable on first try | Retries | Second pass saved | Great retained | Extra Great | First move agrees | Both agree |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 20,000 | 356/948 | 592 | 28.7% | 114/115 | 2 | 813/948 | 727/941 |
| 40,000 | 324/948 | 624 | 17.7% | 115/115 | 1 | 828/948 | 751/941 |
| 80,000 | 336/948 | 612 | 10.7% | 114/115 | 3 | 845/948 | 777/941 |

At 20,000 nodes, 258 of 948 positions had two lines at different depths.
Others failed for reasons such as a score bound or a mismatch with the
final best move. Stopping at a node count can interrupt an iteration even
at a higher budget. Counting only the cheap first attempt would show
94.5% less work at 20,000 nodes. Discarding invalid results without retry
would retain only 36 Great moves and leave holes in the panel. This is a
diagnostic counterfactual, not a finished review.

Even with retries the 20,000-node estimate has uncertainty. Recall was
99.1% (game bootstrap interval 97.2–100%) and precision was 98.3%
(95.5–100%). Only three games changed Great labels. Overall classification
agreement alone would hide those differences. With the primary pass
included, the summed work saving was 24.8%, and the median simulated
four-worker end-to-end search saving was 18.8%.

Sending every possible Great directly to depth 16 and using 20,000 nodes
elsewhere preserved all Great labels by construction. It saved 28.0%
of second-pass work. Trying the three budgets successively when a result
was invalid saved 28.6% with that same protection, while ordered agreement
fell to 626/941. The retries add complexity for little return.

## How to read the comparison

The question is how much faster the *second pass* can finish while retaining
its behavior. Here, a Great move is a label the extension gave at the first
completed review. An engine's preferred move isn't necessarily Great. The
extension also checks the previous mistake, the quality of the reply and
whether there was another good move. A line change doesn't necessarily mean a
worse move. Depth 16 is a reference for consistency, not a proof of correctness.

The two measures of Great agreement answer different questions. Recall is
the fraction of the original Great moves kept. Precision is the fraction
of new Great labels that depth 16 also assigned. Whenever the candidate
preserves the reference at a particular position by retrying, that counts
as agreement and the full cost of both searches is charged.

### Controls

- The source was frozen at `29a0c881` in a local snapshot to keep concurrent
  UI work out of the replay. The [plan](PLAN.md) predates the full run.
  The [follow-up](FOLLOWUP.md) describes the two exploratory comparisons.
- The [D001](../../../research/datasets/D001-public-baseline/README.md)
  public Lichess blitz panel was already used in development. Its original
  parser differs from the current product parser. The existing pinned D001
  copy passed preflight, and the same guarded loader used by the engine
  migration benchmark checked the input files. Only training games were used.
  The retained rating features alone don't contain the necessary search lines.
- In the app test harness, use the shipped opening book, calibration, default
  thresholds, full move histories, skill 20 and isolated cold searches.
  The real UCI parser processes the bundled single-thread WASM through its
  Node host. One fixed primary pass supplies the same best/played evidence
  to every comparison. The only modified acceptance rule in the node
  simulation is a hypothetical minimum depth of four instead of sixteen.
  A valid result still needs exact scores, a matching best move, legal,
  distinct moves and equal depth. One legal reply needs only one line.
  No streamed preview is promoted to a completed result.
- The first 15 games include every searchable position, including nonterminal
  final boards. The other 85 include every position where the initial classifier
  called `onlyGoodReply`. The replay checks that this set of positions stayed
  fixed across budgets. Excluding the other positions from the timing and line
  comparison avoids biasing those figures toward tactical positions.
- Comparing the two displayed moves means comparing the first move of each
  ranked variation in order. It excludes forced replies. The critical-reply
  check compares whether an alternative was good enough, even outside Great
  candidates. It doesn't reproduce the Advanced tab's separate eligibility
  filter. Results precede the delayed sacrifice verification queue.
- Timing uses an i7-14700K under variable load. For node tests the ten workers
  rotate all four budgets at each position. Savings use sums of paired elapsed
  search times across workers, including retries, rather than a stopwatch on
  the browser. The four-worker simulation assigns each next position to the
  first free worker. Fixed-depth tests separately time four real workers on
  each full game's second pass, rotating the order of depths. Startup, page
  rendering, data loading and library saves are excluded.
- Percentile intervals in the retained summary resample whole games 2,000
  times at a fixed seed. A null interval indicates no spread or denominator.
  Exact agreement by construction cannot establish future reliability.

## Reproduction

Use Node 26 with the project's installed dependencies. The E284 data loader
requires the verified D001 source tree at revision
`8be6edde5a84eddf6988c477613e068e11af0277` with its original files.
Set `E281_SOURCE` to that absolute path. From that tree, run
`npm run research:preflight -- D001 --purpose analyze` before using the data.

Use the product files from the pinned revision above and copy
[the benchmark](../../../scripts/bench/engine-two-lines.mjs) and
[metrics](../../../scripts/bench/two-line-metrics.mjs) into its
`scripts/bench/` directory. From that tree run

```sh
node scripts/bench/engine-two-lines.mjs --pilot
node scripts/bench/engine-two-lines.mjs
node scripts/bench/engine-two-lines.mjs --depths
```

Append `--replay` to either full command to recompute summaries without
launching engines. Each run checkpoints complete games in the ignored
`scratch/two-line-budgets/` directory. The pilot has its own output path.
The manifest retains the permission receipt and input hashes. Repeating a
command reuses matching records. For new measurements use a fresh output
location. The node collector ran before the reporting functions and follow-up option were added. The plan revision in the manifest identifies the host repository at launch. Product code came from the pinned snapshot above. The aggregate [results](results.json) retain the original evidence hashes and round reported measurements to six decimals. Fixed-depth figures omit combined estimates based on mixing worker pools.

Run the metrics tests with
`node --test scripts/bench/two-line-metrics.test.mjs`.
