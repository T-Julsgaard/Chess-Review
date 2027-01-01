# E394 · Does a real third line preserve the first two?

2027-01-01 UTC · Preregistered synthetic engine study

## Decision and previous work

[E390](../E390-line-upgrade/RESULT.md) allowed an exact extension of a trusted two-line annotation. Even a one-centipawn shift failed that exception. What fraction of actual panel replies preserve both lines when the requested width changes? Could the rule accept an entire game, and do different replies change move categories or grades?

A review of the study index, dataset records, benchmark plans and scripts found no matched whole-game 2→3→2 comparison of both installed engines at the same depth and history. E276 and E280 used three-line searches in other case-specific protocols. E382 used two then one. E390 scripted its replies. No external PGNs, live accounts, previously reported games or model fitting inputs are used. Only the four explicitly listed local synthetic controls are permitted. No production modification.

## Controls and bound

[Fixture definitions](source.mjs) use E385's two synthetic 20-ply standard opening lines and invented ratings, an 18-ply tactical opening with an offered bishop, and E367's eight-ply setup with four rook offers. The scripts replay every legal move, require at least three legal alternatives at every decision and verify a nonterminal last position. No choice or substitution based on results.

* Use **all 66 decisions** in the four controls per build at depth 10, selectable in the application. Also repeat the setup's eight decisions per build at the default depth 16. Keep depths separate. Setup results neither characterize ordinary whole games at depth 16 nor establish playing strength.
* Pin both bundled single-thread JS and WASM pairs by [the calibration engine registry](../../../tools/calibration/engine.mjs). Verify each handshake and observed name. Use the actual [browser UCI wrapper](../../../engine/uci.js) with the local calibration CLI bridge replacing Worker transport as in E326. No browser, profile, external site or thread pool. Use one engine child at a time and await exit. Refuse fallback or another engine identity.
* Ten build/game/depth combinations, 46 sequential worker passes. One primary per combination, 158 positions including the ten terminal array entries, 444 ordinary panel requests and 108 explicit-clear requests. Primary requests include additional restricted searches as needed. Plan for several minutes per run and under 25 MB per run. Machine speed and search complexity can change the total. The first fixture doubles as smoke and remains part of the frozen analysis. Pause at pass boundaries. Start no new engine pass beyond 270 seconds per invocation. Interrupt the active worker at 330 seconds and bound every startup and position call at 45 seconds. Never discard a timeout or silently change its depth. Preserve the directory, diagnose and resume on the same revision.

## Search protocol

[Primary scoring](engine.mjs) uses the application’s [calibrated coordinator](../../../lib/calibrated-search.js), one line and maximum skill. Use the shipped calibration and book. Use the default context setting and actual application rating search planner, PGN ratings where present, 16 MB configured hash and the fixture depth. SF18 primary uses this depth and hash. SF19 Lite retains its fixed 20,000-node, 32 MB protocol. Honor separate fixed rating evidence if the SF18 planner requests it. Include the final board for complete scoring. Require legal best moves, complete scoring evidence and applicable rating observations. Keep the primary and numerical scoring fixed for each comparison.

Use a fresh worker per width pass and keep it for all decisions. The app [background path](../../../analysis.js#L6516) starts one worker with 16 MB hash and skill 20. The [UCI wrapper](../../../engine/uci.js#L288) sends ucinewgame before each position. The panel omits the additional Clear Hash and readiness barrier. Preserve that behavior. Reconstruct the initial FEN plus **all** UCI moves for each request and verify emitted position, depth, width and reset commands. Use the primary review's queued offer indices first, then all remaining pre-move decisions in order, index 0 as the starting view. Freeze this order across widths. The extra terminal array entry has no played move and is excluded from panel counts.

1. Request two lines at each decision, then three, then independently search two again. The final pass is a repeatability control. Lowering the display count in the UI ordinarily reuses wider results.
2. On the tactical opening only, repeat all three passes with an additional Clear Hash and isready before every search. Compare ordinary and explicit-clear results at each width, independently of comparisons between widths. Fresh workers isolate passes. The matched histories, repeat and explicit-clear controls check for variability from prior requests. They cannot establish internal engine state, remove arbitrary ordering effects or separate the effects of the two additional commands.

## Outcomes and gate

[Application replay](review.mjs) extracts the shipped position, history, annotation admission, classification and statistics functions via E366. Replay each pass independently on the same complete primary, then recompute categories and grades. Preserve the actual book lookup. Ignore UI rendering, automatic save sequencing, foreground search interference and the final board's panel display. Any change to primary roots stripped of annotations, calibrated scoring or accuracy fails the run. There is no rating improvement endpoint.

[Paired comparisons](compare.mjs) use every scheduled decision as the denominator. Missing admitted annotations count as incomplete and cannot qualify. Require both searches to retain the complete ordered first two lines and result metadata after truncating the wider result. Report decision counts and games with **all** decisions compatible. Compare the frozen E390 policy on actual untagged replies and separately after attaching the observed matching build and engine name to both copies. Only this diagnostic copy receives a tag. Use the opened baseline and exact stored primary, change one index at a time, then test the full replacement. This measures eligibility for the exception with a hypothetical verified tag. A reported name alone cannot authenticate a worker.

* Partition outcomes into incomplete, exact, first two moves swapped, other top move change, runner-up change, score change with unchanged first moves, continuation change, or other metadata change. Additional overlapping counters record changed first or second moves, changed scores by rank, continuation drift for matched moves, ties and any inverted order across returned ranks. Compare centipawns only for the same move at the same rank with finite cp on both sides. For ordering only, prioritize faster winning mate above cp above slower losing mate. These diagnostics do not validate entire PV continuations.
* Count width differences on decisions whose two-line repeat matched exactly. Report repeated-width and explicit-clear differences separately. Report changed category, grade or either, including direction and whether the effect occurs anywhere in each game. A stable classification cannot be used to claim identical underlying evidence.
* A single structurally rejected full comparison with both widths available and identical reported identity is a counterexample to a universal exact-extension policy. With or without such an example this small panel cannot estimate incidence among real users. The current untagged status must remain explicit. No statistical tuning or promotion follows.

## Freeze, pause and verify

Use one logical CPU in a fresh PowerShell process. Before freeze use only the no-engine tests. After freeze the [runner](run.mjs) binds the study files, declared engine inputs, source revision, shipped JS and JSON files, synthetic fixtures, machine and settings. It writes one atomic JSON checkpoint per completed pass and prints the directory to stderr. Press Ctrl+C to cancel. Resume a paused invocation by adding its directory as the second argument. Completed checkpoints are hash-checked and consumed without launching their workers. Interrupted partial files are diagnostic only. Stop on a protocol error. Keep source inputs and HEAD fixed. Complete the first directory before creating the second.

~~~powershell
(Get-Process -Id $PID).ProcessorAffinity = 4
$d = 'research/experiments/E394-real-lines'
node --test --test-timeout=20000 --test-concurrency=1 "$d/study.test.mjs"
$rev = git rev-parse HEAD
node "$d/run.mjs" $rev
# If paused, resume with the actual printed directory
node "$d/run.mjs" $rev research/runs/E394/run-XXXXXX
# After completion, start an independent second run and resume as needed
node "$d/run.mjs" $rev
# Recheck both completed directories without launching any engine
node "$d/run.mjs" $rev research/runs/E394/run-XXXXXX research/runs/E394/run-YYYYYY
~~~

Require identical protocol outputs across both runs. The checker validates checkpoint hashes, reconstructs decisions from raw replies, and compares the two manifests and all decision summaries. It prints a compact aggregate including the paired digest, engine hashes and both run directories. Keep any mismatches and both original directories for investigation. No comparison across different revisions or selective reruns.
