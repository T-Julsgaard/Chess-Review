# E385 · RMS Peers in a full review

## Decision and scope

[E342](../E342-browser-peers/RESULT.md) exercised a small browser adapter. Can [E337](../E337-peer-runtime/runtime.mjs) consume completed reviews from the actual application, including saved games and a rating-mode change? Can a response arriving after a game switch inadvertently display the old player's estimate?

This is an isolated developer projection. It uses actual packaged engines and the shipped review calibration on original controls, with a **synthetic peer reference**. No prior research games, fitted peer artifacts or external services. The synthetic estimates have no interpretation as playing strength. No claim about improved ratings, real reference suitability, user experience, throughput or latency follows. The projection deliberately adds no UI to the working extension.

## Boundaries

Freeze the study first. Reuse the [E382](../E382-full-reviews/plan.md) stock application and private Chrome pipe protocol at `42175aab308a0f1b3081d053a723e958d4d1659c`. [Packaging](source.mjs) checks the source tree, E337 runtime and codec, E342 adapter, study sources and the generated files. Use E382's storage-only test manifest and isolated app export. No background service, content scripts, host permissions or real profile. No remote or loopback reporter. The packaged workers and application assets stay local. Desktop Chrome runs headless on one logical CPU. Each complete run owns a new profile and retains its local package and diagnostic trace.

[Assembly](assemble.mjs) reuses the actual analysis page and full E382 instrumentation, controller tab transport, scheduler monitor, settings and library helpers. It adds a reset notification at the beginning of the application's [game reset](../../../analysis.js#L9908). The opt-in [view](gate.mjs) receives the application's current objects with a shallow copy of the settings selecting peer-rms. It never writes that selection. Ordinary controls use the real developer setting, current. E337 modules load on explicit selection through the E342 adapter. The test developer host is in the page already. This is not a production settings entry or a rendered rating panel.

Generate [30,000 synthetic rows](reference.mjs) deterministically in original order, plus a 32-row earlier support control. The E337 codec emits 300,649 bytes. Require the exact SHA-256 baked into the disposable module before ranking. Use the actual shipped SF19 context support test and 10-decision minimum. Rejection by any control means no number for that side.

## Prespecified sequence

All [fixtures](games.mjs) use invented header ratings. One tab at a time, default review protocol for SF19 Lite, one worker, depth 8 for SF18. Only fully settled reviews enter the test.

1. Complete 20 plies under SF18 and a six-ply standard game under SF19. In both, require explicit unavailable status and no reference request. An explicit unsupported selection may import the developer code.
2. Complete the second 20-ply SF19 game with ratings 1200 and 1750, then the original E382 game with both ratings 1500. Require both sides available on both games. Keep the saved records for the later library switch.
3. Repeat the first game's projection, then use the real settings dropdown to switch Moves only to Use recorded rating. Expect one application mode save and zero additional engine searches. Require the developer result to stay identical, including the recorded account rating. Reuse one reference in this page.
4. Reload natively after the one-shot handoff has been consumed. Require a restored SF19 review with no new primary, ordinary developer path still inactive, and exact parity on first selection in the new document.
5. Reload again for a cold race. Hold the first reference after local I/O. Click the library row for the second 20-ply game. Require restoration, an abort at reset and no implicit load during the switch. Project the second game on demand before releasing the held bytes. The old promise must resolve only as superseded. No late refresh, counter change or result drift is permitted. Recheck the second game, then switch to the short review and require unavailability without another request. This models late delivery even when the underlying reader ignores cancellation. Synthetic tests separately interrupt import before any reference request.

The [independent calculation](independent.mjs) replays each legal PGN with Chess, checks first moves, derives nonforced decisions and opportunity from saved primary scores, computes weighted RMS directly, then uses public contextualRating with the in-memory synthetic rows. It shares the public move-quality and contextual support definitions. It does not consume E337 ranks, the decoded bytes, application move arrays or displayed estimates. Require exact agreement on both sides for account, quality, percentile, effective support, raw and softened values and rounded estimate. Check current game ID, exact PGN, account, build and canonical primary evidence against storage before projecting. These are fixture checks. E337 alone has no game-switch lifecycle or proof of arbitrary saved provenance.

## Side effects and gates

[Each projection window](actions.js) begins after the engine queue, storage writes, first layout and coach typing have settled. Compare worker starts, UCI go commands, primary passes, save attempts and outcomes, mount count, selected review state, all extension-local storage and top-level review document markup before and after the call. Require zero DOM mutations and storage change events through a short observation turn. Exclude intended navigation, actual mode selection and independently computed results from these windows. This does not inspect canvas pixels, nested coach documents, arbitrary unobserved application properties or delayed writes beyond the observation window.

The [offline oracle](oracle.mjs) checks six ordinary starts, ten scored-or-abstaining views, the interrupted operation, exact request and refresh counts and no remaining review or worker targets. Compare two complete runs for the same packaged inputs, Chrome, machine, decisions and numerical summaries. Keep the original trace for any failed gate. No fallback to the current account number, softened tolerance, substitute games or cross-run averaging.

## Reproduce

Use the repository root and a fresh PowerShell process. Before freeze only run the synthetic prechecks, which require no engine, browser or fitted data. After freeze run both profiles sequentially. Browser watchdog 180 seconds per profile plus packaging and offline checks. The checkpoint is a completed profile with result.json. Pause between profiles or interrupt with Ctrl+C and restart only the unfinished profile on the same frozen revision. Keep both printed paths for the checker.

~~~powershell
(Get-Process -Id $PID).ProcessorAffinity = 4
$d = 'research/experiments/E385-live-peers'
node --test --test-timeout=20000 --test-concurrency=1 "$d/study.test.mjs"
$rev = git rev-parse HEAD
node "$d/run.mjs" $rev
node "$d/run.mjs" $rev
node "$d/check.mjs" research/runs/E385/run-XXXXXX research/runs/E385/run-YYYYYY
~~~

## Amendment 1 · 2027-01-01 UTC · Diagnose three remaining targets

The first Chrome run at `09e0663186f801df64514ff7156ad133c0c54695` began at 20:28:33 UTC and **failed** the final zero-target assertion with a count of three. Keep `research/runs/E385/run-Gu95Dh` as incomplete diagnostics. The events.ndjson SHA-256 is `4583f2f09e171f43b96846f8c8c00ba68bfc6b20a95dff321ba5a44c927209cf` and the plan.json SHA-256 is `d2191994b8e8e59adadfccf776fe6129d41e4dde244de1a51231d92a098a8fb6`. No result.json was produced.

The four trial events were emitted after awaiting each chrome.tabs.remove request and checking that the controller's open set was empty. Each fresh game recorded one Stockfish worker and respectively 68, 9, 31 and 29 UCI go commands. The application [terminates the batch engine](../../../analysis.js#L9735) before the primary save. The original trace lacked independent removal events, worker termination calls and target identities. The count combined every worker-like target and every target with the review URL, including non-pages. It cannot establish whether a tab, worker, cached document or unrelated target remained.

Diagnostic-only replay with [verifyTrace](oracle.mjs) found no additional discrepancy. Six ordinary starts and ten projection checks matched, including seven ready views and three abstentions. The delayed response was superseded after one cancellation. These observations cannot establish acceptance.

Before any rerun, add [lifecycle evidence](lifecycle.mjs). Record Chrome's target discovery events, an initial inventory, and each terminal inventory before browser shutdown. Preserve IDs, types, subtypes, attachment flags and coarse routes without full URLs. Require the original union to reach zero within the original five-second polling window. Do not ignore preexisting or non-page matches. Independently require removal notifications and absence from the final tab query for all four owned IDs. Record termination requests per Stockfish worker and check the four primary documents. Calling terminate is distinct from observed target disappearance. Bind lifecycle.ndjson by SHA-256 in the result and recheck it offline. Keep the 180-second browser deadline and every numerical, availability and side-effect gate unchanged. Require two complete fresh profiles from the amended freeze.
