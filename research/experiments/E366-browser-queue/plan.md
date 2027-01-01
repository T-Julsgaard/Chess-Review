# E366 · Does a dead verification worker strand the next offer?

2027-01-01. Synthetic browser reliability diagnostic. No production edits or game data. [E358](../E358-cancel-check/RESULT.md) timed cancellations of separate real 200k searches. [E363](../E363-verification-timeout/RESULT.md) forced two pending requests in a VM. Here the production classifier must independently request two checks. A real dedicated browser worker serves a script and raises a controlled failure. The experiment asks whether the surviving review continues in the same context. It measures no engine speed, performance improvement or incidence in ordinary games.

## Isolation and inputs

Use one logical CPU and one local headless Chrome at a time, via the repository's private pipe loader. Each run creates a new, empty profile and a minimal permission-free Manifest V3 extension under ignored research/runs/E366. No ordinary extension installation, sites, accounts, remote assets, network endpoints, imported games, stored reviews or trained model files. Deny page connections via CSP and external URLs via CDP. Disable background networking, updates, sync and hostname resolution. Never read a profile in replay. The packaged code has no network or data dependency.

[Source assembly](source.mjs) locks the runtime to 31582f73a3c858dc8b78103d635e07ec19ccad78. It checks files against that revision, the frozen study revision and local LF-normalized source. Both arms include the same extracted application functions for parsing, grading, numerical recalculation, panel requests, verification scheduling and engine creation. They import unchanged UCI, scoring and chess modules. Keep real page timers, visibility checks and worker events. Skip full application startup. Replace rendering with a primary-output sentinel and save calls with in-memory snapshots. Replace the worker script via a Worker subclass. No engine binary is included.

[Fixture](driver.js) invents a custom board with kings on e1 and e8, white rooks on b1 and g1, black pawns on c6 and f6, White to move. Play Rb5 cxb5 Rg5 fxg5. The supplied paired best and played scores are fabricated. The rook moves have one primary line at +650 cp each. The first black response is deliberately off top to make accuracy and toy contextual rating different by color. A toy reference of 24 equal-weight peers supplies distinct, non-null numerical outputs. No claims about real move quality or actual ratings follow. The unchanged classifier must initially mark both offers Best and request indices 0 and 2 naturally. Never inject pending indices or award labels.

The scripted peer receives each actual UCI command. Require Threads 1, Hash 16, Skill 20, MultiPV 2, ucinewgame before each position, the full initial board plus exact history and go depth 16. Return +650 and 0 centipawns for two legal lines unless specified. In a fault the page acknowledges receipt of both interim messages, then the worker throws before bestmove. Suppress only the expected scripted error's default reporting. The production UCI error handler must reject the pending promise. A partial result cannot be credited.

## Paired arms and gates

Use the order in [protocol.mjs](protocol.mjs), alternating which arm leads. The stock arm contains the original scheduler. The bounded arm changes only its handling of a rejected targeted search on a dead engine. Clear pending ownership, terminate and discard the failed worker, check cancellation and context, append at most one retry per failed index with at most two retries in the entire job, and retain foreground priority and idle throttling. Process other eligible indices before retries. Keep exhausted jobs from restarting on ordinary navigation. Preserve explicit reset as a recovery path. No new timeout, no change to depth or annotation acceptance. The bound covers extra retries after rejection. It does not bound total work on a long game, failed startup, ordinary interrupted searches or a worker that never rejects.

Each row below predicts first-job search order. A dash in the unresolved column means every check produced eligible evidence. Compare both arms with exact outputs at each search, save, first settlement, navigation and explicit reset.

| Script | Stock order | Bounded order | Stock unresolved | Bounded unresolved |
| --- | --- | --- | --- | --- |
| Healthy | 0,2 | 0,2 | — | — |
| First fault once | 0 | 0,2,0 | 0,2 | — |
| First fault persists | 0 | 0,2,0 | 0,2 | 0 |
| Every attempt fails | 0 | 0,2,0,2 | 0,2 | 0,2 |
| Later fault once | 0,2 | 0,2,2 | 2 | — |
| First secondary line depth 15 | 0,2 | 0,2 | 0 | 0 |
| First alternative +550 | 0,2 | 0,2 | — | — |
| Cancel after two interim lines | 0 | 0 | 0,2 | 0,2 |

A winning alternative must yield stored evidence but no Brilliant. The unequal-depth pair stays unverified. For noncancelled jobs, turn off faults and call the actual one-line panel request at index 2 with unchanged review context. Require the retained owner and zero additional searches. Then explicitly stop the old job. Where unresolved, request a healthy run covering only outstanding indices. After cancellation advance the generation before restarting. Verify every expected category, grade, stored line, cache key, prior score, WDL, accuracy, rating, save snapshot and worker command. The primary numerical output must be byte-identical throughout. Require no late or overlapping worker ownership. Chrome must report all 32 worker attachments and matching detachments per profile, with none left. Reject incomplete sessions or exceptions and retain failed attempts. A mismatch in the expected failure pattern is a diagnostic finding requiring investigation.

## Run and repeat after freeze

Use an isolated PowerShell process. Expect approximately 30 seconds per profile plus startup. The launcher requires a 90-second browser phase limit and leaves the disposable directories and synthetic logs local. Allow roughly 100 MB per profile. No random seed is used. Compare two sequential fresh profiles at the same frozen revision on the same Chrome build. Replay independently validates events and lifecycle against [the oracle](oracle.mjs) and requires identical full traces after removing elapsed times and ignoring browser-generated worker session IDs.

~~~powershell
(Get-Process -Id $PID).ProcessorAffinity = 4
$dir = 'research/experiments/E366-browser-queue'
$rev = git rev-parse HEAD
node --test --test-timeout=10000 --test-concurrency=1 "$dir/*.test.mjs"
node "$dir/run.mjs" $rev
node "$dir/run.mjs" $rev
# Use the two newly printed directories.
node "$dir/check.mjs" research/runs/E366/run-XXXXXX research/runs/E366/run-YYYYYY
~~~

Results apply only to this one-line targeted scheduler and scripted worker transport. This does not establish durable storage, actual UI paint, ordinary navigation through the full extension, cross-browser behavior, hardware timeout limits, engine startup fallback, or a release recommendation. Investigate consecutive failures on a long queue and fallback identity before considering production integration.
