# E449 · Recheck each selected early loss with both packaged engines

2027-01-02 · D025 June development · [E448](../E448-early-feedback/RESULT.md)

## Why and what to recheck

E448 found an immediate tactical event for fewer than half of the
selected decisions at 800–999. An attack or strategic mistake may
take longer to reveal its cost. Check stability of **all 1,318**
selections, regardless of immediate corroboration. No changes to
the selection, extension, numerical estimate or feedback. Conditioning
on 20k SF19 losses precludes an engine strength comparison, estimating
missed losses, or treating the new engines as independent ground truth.

Reproduce E448's aggregate results from its two byte-matched event
caches under guarded D001 D002 training permission. Verify D025
June fit/calibration membership, related SF19 20,000-node evidence,
source protocols, legal focal decision ordinal, side, actual ply,
loss and played move for every selected case. No independent panel
access. No matching 250,000-node June observations registered. The
E329 and E333 offer checks used other budgets and populations.

Use the maintained single-threaded builds, SF19 Lite then SF18,
each at 250,000 nodes (12.5 times the initial search), MultiPV 1,
32 MiB hash per worker, no tablebases, full ordered prefix from
startpos, cold engine state for each query. Use exact-score recovery
as in the maintained harness. Search unrestricted then restrict to
the played move only when different. Verify legal and raw exact score
bindings, deduplicate identical requests within build and pass.
Keep compact ordered proofs with exact scores, move, depth, nodes,
recovery status and principal variation digest.

## Measures and screen

For each build take the smaller nonnegative expected-point loss on
the E441 scales. Count joint retention at 0.30 (primary), at 0.20,
loss below 0.10 on either build, becoming top on either build,
and which build alone retains 0.30. Report separate results by
starting rating, sample, E448 exact tactical confirmation, game
length of at least 20 choices, failed ten-opportunity test, paired
side and exceptional pair. Retain all repetitions. For total and
uncorroborated selections, resample entire contributing players
within sample and band 5,000 times with E381 generator, seeds 449,
549 and 649, advancing twice per band. Require at least 40 players
and distinct ordered limits 125 and 4,875 to report intervals.

To motivate validation, in both general samples require at 800–999
at least 85% retained by both at 0.30, lower 95% limit at least 75%
overall and among uncorroborated cases, at least 95% retained at
0.20 and no promotion to best. Require more joint 0.30 flags on the
worse game than the cleaner game there. Require no inversion below
800 or in either intermediate band, and at least 80% joint retention
in both intermediate bands. Supplements remain diagnostic. These
development gates do not lift E448's failed tactical gate or license
a strength downgrade. Human usefulness would require separate evidence.

## Reproduction and restart

Run `./research/experiments/E449-deeper-feedback/replay.ps1 -Revision <full freeze hash>`
from the repository root with the E281_SOURCE verification checkout
and E448 run `17219c7e51c247f89f6f024f4d0c82ba`. Record the printed
run and attempt IDs under ignored `research/runs/E449`. Use the same
command plus `-RunId <id> -Pause` to drain active searches. After it
exits, or following an interruption, use `-RunId <id> -Resume`.
Each attempt uses new clean exports and rechecks receipt and proof
bindings. Each completed query persists atomically under its own
revision, protocol, selection, history, stage and build identity.
Main and replay cannot share checkpoints. A run file handle prevents
concurrent writers. A completed main can be reassembled on restart.
Times on resume describe the successful invocation only.

Eight single-threaded workers on eight logical CPUs, one build at
a time. First check 32 evenly spaced selections per build and stop
above 3,600 projected or elapsed seconds per build or 7,500 seconds
per pass. Expect roughly 5–15 minutes per pass from prior searches,
up to 1.318 billion requested nodes per pass before exact recoveries.
Use 6 GiB controller heap, 16 MiB compressed proof and 4 MiB per
aggregate JSON file, excluding inherited verification copies and
restart files. Require passing tests and two sequential clean exports
with identical receipts, results, compact proofs and normalized
records. Retain per-position proof locally. No new game acquisition.
