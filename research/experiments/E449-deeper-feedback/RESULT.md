# E449 · Large losses usually persist, but their severity changes

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Receipt](train-receipt.json)

**Do not advance the severe-loss rule.** All 1,318 moves were selected
by SF19 Lite at 20,000 nodes. At 250,000 nodes neither build named
any of them best. Both builds still found at least 0.20 expected-point
loss on both scales in 1,283 cases (97.3%). Only 960 (72.8%) still
cleared 0.30 everywhere. The 0.20 result is a secondary diagnostic.
No change to the original threshold or production behavior.

## Paired stability

Counts describe the selected cases across samples. They do not
estimate rates for the extension population. SF19's selection
advantage, shared code and correlated scores make this unsuitable
as a head-to-head strength test.

| E448 selection | Moves | SF19 ≥0.30 | SF18 ≥0.30 | Both ≥0.30 | Both ≥0.20 | Either <0.10 |
|---|---:|---:|---:|---:|---:|---:|
| Immediate tactical corroboration | 271 | 261 | 252 | 246 | 267 | 1 |
| Without that corroboration | 1,047 | 966 | 717 | 714 | 1,016 | 5 |
| All | 1,318 | 1,227 | 969 | 960 | 1,283 | 6 |

The legal audit in [E448](../E448-early-feedback/RESULT.md) catches
an especially stable subset. Most of the other moves still appear
costly at greater search budgets. That alone cannot establish
the right teaching label or whether a specific reply was forced.

| Sample | Rating | Both ≥0.30 | Retained, 95% limits | Both ≥0.20 |
|---|---|---:|---:|---:|
| Calibration | Below 800 | 19/29 | 65.52% | 28 |
| General fit | Below 800 | 20/25 | 80.00% | 25 |
| Supplement | Below 800 | 28/33 | 84.85% | 32 |
| Calibration | 800–999 | 77/94 | 81.91% [73.40, 89.58] | 90 |
| General fit | 800–999 | 59/89 | 66.29% [56.32, 76.14] | 87 |
| Supplement | 800–999 | 84/112 | 75.00% [66.96, 82.61] | 110 |
| Calibration | 1000–1399 | 108/129 | 83.72% [77.27, 89.84] | 124 |
| General fit | 1000–1399 | 290/411 | 70.56% [66.18, 74.88] | 401 |
| Calibration | 1400–1799 | 41/61 | 67.21% [55.00, 78.69] | 58 |
| General fit | 1400–1799 | 234/335 | 69.85% [64.88, 74.56] | 328 |

At 800–999 without immediate tactical corroboration the corresponding
joint 0.30 counts were 56/72, 46/74 and 56/83. The first two lower
limits were 67.14% and 50.68%, short of 75%. Counts on the cleaner /
worse games after the deeper checks were 11 / 31, 9 / 23 and 10 / 41.
Direction and the secondary 0.20 check passed. Primary severity and
intermediate retention failed. Intervals use 5,000 whole-player draws
conditional on selection, withheld below 40 contributors. No independent
panel, human validation, new downloads or production changes.

## Reproduction and restart

At `b27c41cb`, eight single-threaded workers ran one build at a time.
Per pass each build used 2,582 distinct queries, with 54 shared requests.
There were 29 exact-score recoveries for SF19 and 27 for SF18.
Five synthetic tests passed per export. A deliberate pause after 417
completed SF19 queries preserved them all. The resumed main needed
2,165 fresh SF19 queries and 2,582 SF18 queries. Replay searched both
builds from empty caches. Main took 199.15 seconds from restart,
excluding the interrupted attempt. Replay took 214.58 seconds, including
about 110 and 72 seconds in the respective search phases.

Both passes produced identical receipts, normalized records, results
and compact proofs. Four JSON files total 127,382 bytes. The two
471,340-byte compressed proofs and per-query checkpoints remain ignored
under `research/runs/E449/95a7d1938fab41a8b83b416edf41533b`. Successful
attempt `2b914a0fb5f441508c5f8d5a69642d77` contains both exports.
[Rerun or resume](plan.md#reproduction-and-restart) from E448.

Next separate the 267 SF19-only and nine SF18-only severe decisions.
Check how often the best moves actually differ, which probability
scale controls the boundary, and whether centipawn offsets for best
or played moves explain the asymmetry. Reuse the paired proofs.
Do not infer that either engine is stronger from this selected set.
