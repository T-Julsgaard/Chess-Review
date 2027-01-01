# E382 · Two full review tabs and one saved game

## Decision

[E379](../E379-retry-flow/RESULT.md) established that delayed writes from an older review can undo a newer analysis. [Earlier restart tests](../../../docs/benchmarks/2026-12-30-engine-retirement/RESTART.md) exercised a direct retry collision across tabs. Here the actual extension opens two independent analysis pages. Can a settings edit undo a confirmed change of engine, can a stale tab load the replacement, and can a previously scored SF18 game remain readable if SF19 becomes preferred?

This is a storage and application acceptance screen. No score accuracy, rating quality, search latency or probability of user impact is inferred. No change to production or the installed extension.

## Fixed inputs and isolation

Freeze the study in Git before either run. The [source check](source.mjs) compares the exported inputs with revision `8d078eb12dc798e7bda7364b9acf5f5246e2b3c5`, verifies study files and prepares a fresh extension under the ignored run directory. Use the complete analysis page, stylesheet, application module, default book, calibration, packaged SF18 NNUE and SF19 Lite workers. No external games, learning data, developer data, account, installed profile, external site or loopback server. A test manifest retains storage permissions and permits extension-local fetch and workers. It omits the service worker, content scripts and host permissions. Chrome runs headless through the existing private debugging pipe, with background networking disabled and external names blocked. Review pages count external CSP violations. The controller rejects requests outside this extension. No page evaluation commands.

Each arm runs in its own new profile and retains its local package, logs and trace. The [controller](client.js) starts with empty storage. It sends a one-shot launch for the [original synthetic 20-ply opening](fixture.js), taken verbatim from [the preservation fixture](../../../scripts/bench/engine-preservation-client.js#L6). Both recorded ratings are fictional. Use depth 8, 16 MB hash, one analysis worker and Moves only. Depth 8 keeps the SF18 smoke affordable. SF19 retains its production review protocol. All browser processes inherit one logical CPU. Panel and review workers may coexist.

Generate the SF18 seed through a real review. Reuse its exact saved analysis for distinct synthetic IDs and set the copied rows as favorites. The two tabs receive distinct launch IDs with the same game ID. Verify different Chrome tab IDs, require the session payload and consumed handoff, and activate each acting tab. The [tab script](actions.js) clicks real controls and reads state. It never directly calls analysis, save, restore or retry functions. Use DOM clicks and a form submission. No claims about physical pointer access, navigation by keyboard, CSS in other layouts or other languages.

## Candidate and controls

[Instrumentation](assemble.mjs) tags the six existing score save sites and records the outcome of every persistence attempt including retries. Both arms include counters and the same one-shot write fault injector. The existing path keeps its save decisions. The isolated [candidate](policy.js) compares the complete analysis originally opened with the record in storage under the existing library lock. Advance that tab's baseline only after an acknowledged write. A score-only fingerprint separately covers PGN, build, evaluations and full roots excluding optional annotation searches.

* Permit the first primary analysis when no saved row or analysis exists. In this narrow trial permit an existing review's replacement only for a matching, confirmed SF19 build selection bound to its opened document and consumed by the next primary run. A changed stored baseline still blocks the write. This deliberately does not define approval for every other reanalysis flow.
* Require settings, annotation and import saves to retain the score fingerprint and preexisting verifications. Reject a changed baseline even where another valid annotation might be mergeable. Genuine failed submissions stay retryable. A superseded snapshot clears only its matching pending entry. Show **Load saved review** to refresh via the native session reload path after pending saves clear. This action uses the saved preference and does not inject a new job.
* For the matching, fully scored SF18 fixture only, allow a read-only view with the original build label when the sole settings mismatch is preference for SF19. Block new analysis, panel work and saves for the archived view. Test SF18 still registered and separately remove the registry entry for the opened document. The binary remains packaged. This does not cover corrupt metadata, arbitrary archives, all live or helper features, or an upgrade with a physically missing executable.

## Prespecified trials

| Trial | Interaction | Required observations |
| --- | --- | --- |
| seed | Open the synthetic game under SF18 | Actual worker searches, complete game, SF18 primary saved. |
| recover | Reject one rating-mode save immediately before submission. Click Retry saving with the primary unchanged. Select two analysis lines, then one. | Retry persists the mode without new primary analysis. Panel search runs. Preserve scores and any additional saved verifications across reload. |
| mode | Both tabs restore SF18. B selects Stockfish 19 Lite and Continue. A changes Moves only to Use recorded rating. | B's replacement is confirmed and scored. A performs a settings-only save. Existing path can return SF18 to storage. Guarded path keeps B. |
| retry | A's mode save fails first. B replaces the review. A clicks the actual Retry saving button. | A retry against a superseded review must leave the new review intact in the guarded arm. |
| lines | B replaces the review. A selects two analysis lines, awaits the real panel queue and returns to one. | No primary reanalysis in A. Test the separate lines save and record which secondary save sites actually ran. |
| historical | Select SF19 and open the saved SF18 game. Reload with no additional job. | Existing path may analyze and replace the old review. Guard must show the saved SF18 review read-only without any worker start, score write or preference change. |
| removed | Repeat with SF18 absent from the document's engine registry | Same requirement. Check the registry independently of the visible label. |
| import | Open A before seeding another game with matching evidence. Use the normal library import form and an offline synthetic archive provider. | The stale list offers one game. The current storage lookup restores it. Require the existing [import save](../../../lib/library-import.js#L549) without another primary search. |

In each collision test, inspect storage **before** any reload. Clicking the current game row must be observed separately from refreshing. The [existing handler](../../../analysis.js#L9009) returns before any new analysis read. Require the guarded action to load B's review without reanalysis, then repeat using native reload. The existing path is expected to reanalyze after it encounters SF18 with SF19 selected. This can hide an earlier rollback.

The [oracle](oracle.mjs) verifies saved and displayed build, actual primary count, scores, failure status, same-row reads, post-reload state, library projection except savedAt, favorite retention, known IDs, and shutdown of review tabs and workers. Require observed primary, settings-mode, lines and cached-import save calls. The real engine decides whether a category changes and whether a dirty queue exits. Report immediate annotation and final flush coverage independently. Any unobserved site is untested. Do not claim that concurrent annotation-only changes were merged or that all callers are safe. A gate failure, timeout or missed required branch needs investigation. Do not count incomplete profiles as evidence.

## Run, pause and verify

Use a fresh PowerShell process in the repository root. Prechecks parse both complete generated application modules, validate the fixture and test the policy and offline oracle on synthetic values only. Browser runs require the frozen revision. Run one arm at a time. Each launch has a 240-second browser watchdog, in addition to package preparation and offline verification. Reserve space for two disposable Chrome profiles and two full app exports with their source archives.

~~~powershell
(Get-Process -Id $PID).ProcessorAffinity = 4
$d = 'research/experiments/E382-full-reviews'
node --test --test-timeout=20000 --test-concurrency=1 "$d/study.test.mjs"
$rev = git rev-parse HEAD
node "$d/run.mjs" $rev stock
node "$d/run.mjs" $rev guarded
node "$d/check.mjs" research/runs/E382/run-XXXXXX research/runs/E382/run-YYYYYY
~~~

The supported checkpoint is a completed arm with result.json. Pause between arms or interrupt with Ctrl+C and restart only the unfinished arm in a fresh directory at the same frozen revision. Retain the printed paths. An interrupted or timed-out directory is diagnostic only. The [offline check](check.mjs) replays both complete traces, verifies package and raw hashes, and requires the same build inputs, machine, browser and revision with non-overlapping sessions. Real searches need not be bit-identical across profiles. Compare each replacement to the actual baseline from that run.

## Amendment 1 · 2027-01-01 UTC · Observe queue completion

The initial stock run at `1efaef0de4d24e58c71d542ca527777e0961ff73` started at 20:11:57 UTC and stopped during **recover**. Preserve `research/runs/E382/run-P1oet9` as incomplete diagnostics. Its events.ndjson SHA-256 is `72e41b0f21e6f08b438bbd9fe5397d23af96d80ddbfa1c1315d4066fc56dca70`. The trace recorded the planned mode rejection, successful mode retry, successful lines save and successful final flush. The harness still timed out waiting for the panel.

The [scheduler](../../../analysis.js#L6481) retains its owner after completing a context. Its promise resolves with no value after [final cleanup](../../../analysis.js#L6544). The original polling condition returned that promise, so awaiting it yielded undefined on every poll. The [revised monitor](idle.js) observes settlement independently of the promise's return value. It follows replacements, distinguishes the unpublished timer stage, checks foreground ownership, retry and all active persistence calls, and leaves a settled failed snapshot visible to the retry control. Every polled condition must resolve to a boolean. Synthetic regression checks include the application scheduler's actual timer and cleanup code, with no engine and a simulated outstanding flush.

Restart both arms from the amended freeze. Keep the fixture, policy, trial order, expected outcomes, oracle, and 45-second per-condition, 65-second message and 240-second browser limits unchanged. No partial result from the interrupted run counts toward acceptance.
