# E450 · Why do the two builds cross the severity threshold differently?

2027-01-02 · [E449](../E449-deeper-feedback/RESULT.md) · D025 June diagnostic

## Hypothesis

E449 observed 267 SF19-only and nine SF18-only severe decisions.
A difference in best move is one possible explanation. The two
engines can also score the same move differently. Decompose the
observed discrepancy without selecting a threshold or declaring
either engine better. All 1,318 cases were selected using SF19 at
20,000 nodes, so asymmetry is expected even with similar strength.

Verify E448 event and E449 proof cache pairs and source bindings,
reconstruct selection, verify original scores, full history, legality,
deduplicated query keys, restricted moves and configurations for
both builds and reproduce both aggregate results. No new searches.
Use the same 250,000-node searches, criteria and June populations.
Report unweighted counts, separated by sample, starting band, and
E448 tactical corroboration. No inference to unselected games.

## Diagnostic decomposition

For each crossing, name the build meeting both 0.30 criteria the
passing build. Report same and different recommended moves. Determine
which test the other build misses, the common 0.5-per-pawn logistic
curve, engine WDL expected score, or both. Count near cases reaching
at least 0.25 on both scales. Report the two scales' individual
decisions across the entire sample.

Substitute the passing best evaluation into the failing pair, holding
the played evaluation fixed. Separately substitute just the passing
played evaluation. Keep both scales of each endpoint together.
Report cases where only one substitution suffices, either works or
both are necessary. Split the latter two equally for an order-averaged
accounting of the threshold changes. For each endpoint report the mean
difference in the direction that increases loss, in expected points
on both scales and in centipawns when both values are comparable
numeric scores. Include mate scores at their expected-point endpoints
only. A hybrid calculation does not represent a search or a causal
effect. Emphasize same-move comparisons. No promotion, probability
calibration, or adjustment of rating or severity.

## Verification

Run `./research/experiments/E450-severity-crossings/replay.ps1 -Revision <full freeze hash>`
from the root with E281_SOURCE, E448 run
`17219c7e51c247f89f6f024f4d0c82ba` and E449 run
`95a7d1938fab41a8b83b416edf41533b` attempt
`2b914a0fb5f441508c5f8d5a69642d77`. Two independent sequential exports,
one logical CPU, expect 1–2 minutes each. Stop on failed synthetic
checks or mismatch of proofs, results, normalized records or receipts.
Allow 900 seconds, 6 GiB heap and 4 MiB per JSON per pass.
