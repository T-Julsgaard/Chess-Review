# E358 · Can an optional verification yield to a new review?

2027-01-01. Synthetic browser research only. Follow [OFFER-DELAY](../../../docs/benchmarks/2026-12-30-engine-retirement/OFFER-DELAY.md). That benchmark measured complete checks. Here the question is what happens when the user requests something else. No extension changes, real games, user profiles, networking, installations or defaults.

## Protocol

Reuse the four locked original synthetic prefixes and top/alternative moves, the probe's module bytes, WASM and Chrome version, production Engine and analyseCalibratedPosition. Verify all hashes against the probe and the frozen research revision. Keep the extension CSP, minimal isolated page, no permissions. Launch one local headless Chrome via private pipe with an empty disposable profile. Use one available logical CPU, one resident single-thread SF19 Lite worker, Hash 32, standard chess, Skill 20, WDL and full move history. Every search starts cold. No live engine or queue shares this worker. The coordinator changes only the supplemental outgoing node budget. Never expose or store its nominal 20k calibration metadata.

Each trial uses an actual completed 20,000-node position review and a visible page output before dispatching a separate 200,000-node verification on that same worker. An off-top move needs two searches per pass. These are position-level results on a small harness, not a full extension review. Proof of a painted frame is limited to a visible document, DOM readback and two animation frames.

Run each case once per prefix in each of two new profiles. Use a different prefix as the replacement 20k review. Keep all trials and traces.

- Complete both top and off-top verification controls without cancellation.
- On the first score line reporting at least 4,096 nodes during an unrestricted search or during the restricted played-move search, immediately invalidate the review generation and request the replacement. Require a live job and fewer than 200,000 reported nodes at the trigger. Never treat a stopped or incomplete result as a completed score. Check the generation before and after each coordinator search, including exact recovery, and again at publication.
- For each leg separately, send UCI stop and allow 50 ms for settlement. On expiry terminate the worker and cold-start another. Separately test a 1,000 ms drain probe and a forced immediate termination after stop. The long window observes how the worker actually handles stop. It is not a proposed user delay. A bestmove following stop can reflect natural completion. Record the last reported node count and classify an early response only below 90% of the requested budget. This is evidence from worker reports, not a measurement of CPU cycles saved.
- Hold a genuinely completed 200k result before publication, finish a new review and only then release the stale continuation. It must not publish. No stop is necessary once the engine has finished.

## Gates and interpretation

Reject missing/extra commands, wrong options, malformed histories or resets, incorrect trigger legs, concurrent searches, unexpected worker loss, incomplete shutdown, stale publication or differing completed evidence. Verify each completed control, replacement and completed first leg against the probe including PV, score, WDL, depth, nodes and exact-recovery status. Check worker creation/termination and empty queues, plus Chrome's page-attached worker lifecycle. Browser exit alone does not count as successful worker shutdown.

Record time from cancellation request to search settlement and to replacement publication, new worker handshakes, trigger nodes and final observed nodes. Report stopped and terminated counts per leg and grace. Distinguish a stop acknowledgement from evidence of early termination. Keep new-review times separate from the optional check's normal completion. Flag grace overruns beyond 100 ms of scheduling slack or a replacement above 2 seconds for investigation. These are engineering budgets on one host. JavaScript timers and background browser scheduling do not supply a hard real-time guarantee. This exercise cannot validate shared live analysis, saved review behavior, release UI responsiveness, other browsers or hardware, or move-label quality.

## Run and replay

From repository root, use a fresh PowerShell process. Run the synthetic tests first. The browser steps require a locally frozen revision and the already installed Chrome and create separate ignored directories under research/runs/E358. Keep raw logs, traces and profiles local. Plan roughly one minute per profile with a three-minute browser-phase watchdog, one process at a time. Two clean profiles must pass replay. Compare invariant outcomes, not elapsed times or scheduling-dependent stop classifications.

~~~powershell
(Get-Process -Id $PID).ProcessorAffinity = 4
$rev = git rev-parse HEAD
$dir = 'research/experiments/E358-cancel-check'
node --test --test-concurrency=1 "$dir/*.test.mjs"
node "$dir/run.mjs" $rev
node "$dir/run.mjs" $rev
# Substitute the two new relative run directories printed by the launcher
node "$dir/check.mjs" research/runs/E358/run-XXXXXX research/runs/E358/run-YYYYYY
~~~
