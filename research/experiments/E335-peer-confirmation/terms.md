# D026 · Independent confirmation of Peers

2026-12-31. Reverified the [Lichess open database](https://database.lichess.org/)
and its CC0 release of the standard game archive. Use only the
registered 2026-07 URL after D001 D002 collect admission and pinned
source approval. No new origins or private records.

The [E330](../E330-peer-quality/plan.md) primary candidate failed
but its diagnostic emphasizing large quality losses had better
ordering below 2000. It needs a separately registered test.
Start at 92.911% of July, after the last byte of D024 (92.424%).
Use the E325 verified range and continuity checks. Pilot a single
frame, then at most 384 contiguous frames including that pilot.
Skip up to six exact registered frames. Stop on partial overlap or
unmatched source hashes. Expect 1.7 GiB compressed and 10–25 minutes
of transfer plus range probes. One request at a time, 3 GiB cap on
compressed frames. Preserve per-frame hashes and resumable cache.

Keep the new selection separate from all known players and opponents
through D025, including unscored histories, and exclude all previous
game IDs. Freeze acquisition and the protocol before collecting
memberships. No data are used to retune E330 or E325. Keep all
identifiers and raw history out of the report.
