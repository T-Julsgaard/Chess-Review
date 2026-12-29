# D005 · E283 follow-up

Derived from the same registered CC0 June–August 2026 Lichess frames as
[D004](../D004-rating-prefix/README.md). No additional downloads. Use the
E281_SOURCE snapshot and D001 D002 guarded preflight described there.
The [selection code](../../experiments/E283-performance-review/fresh.mjs)
reruns all exclusions. Its register argument is for the original one-time
manifest only. Confirm all 420 games and 840 distinct accounts before
scoring. Primary and enriched cases must be reported separately.

The collection uses the E282 exact engine protocol, E282 raw cache with
its registered inventory digest, and the same compact score decoder. Raw
recovery files are under research/runs/E283/search. Run collect.mjs from
the experiment via Node from the repo root after collect preflight.
Arguments pause and status operate on that folder. After a clean pause,
verify admission again and use resume. No automatic startup or production
changes.
