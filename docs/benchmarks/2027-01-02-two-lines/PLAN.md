# Two-line review budget benchmark, 2027-01-02

Compare the second pass at 29a0c881 with cold MultiPV 2 searches at
20,000, 40,000 and 80,000 nodes, using the same bundled Stockfish 19 Lite,
full history, skill 20 and Hash 16. Keep the actual 20,000-node Hash 32
calibrated scoring pass. No shipping changes. The reference is depth 16
agreement, not a human or deeper-engine ground truth.

Use the engine-retirement benchmark's pinned, guarded D001 loader for
an exploratory replay. The main checkout's chess parser has changed.
Use only training games, sorted by game ID in each of five focal bands,
interleaved by band. Take the first 20 per band. Run every searchable
position (including the last) in the first three games per band. In
the remaining games run alternatives at every call to onlyGoodReply
during initial classification. Check that the gate is stable across
all four passes. Report whole-game timing and line agreement only on
the complete panel. Measure Great recall and precision, including lost
and extra labels, on the larger panel. Check initial labels before
separate delayed sacrifice checks. Do not mix in other game sources.

For node runs, report how often the existing depth gate passes. Also
test a hypothetical relaxed depth floor keeping all other final-line
checks, with a cold depth 16 retry for invalid results. No provisional
PV substitutions. Test a targeted policy that also retries every Great
gate at depth 16. Account for all retries. Measure first and second moves,
ordered pairs, only-good decisions and resulting Great labels separately.
Use independent cold searches in rotating order, aggregate worker time,
and report typical per-game changes. Do not infer browser latency from
CPU work. Run a small pilot first. Keep resumable observations locally.

The target is at least 98% point agreement on both Great recall and
precision with at least 50% less second-pass time. Report uncertainty,
panel tradeoffs and limitations even if a policy clears these thresholds.
This benchmark alone cannot authorize an engine change.
