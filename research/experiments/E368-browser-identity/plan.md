# E368 · Browser verification identity and fallback

2027-01-01. Follow [E367](../E367-verification-identity/RESULT.md) in disposable Chrome profiles. [E366](../E366-browser-queue/plan.md) tested post-startup crashes with a worker label unrelated to the two builds. E367 added identity checks, feedback from panel rendering and a longer four-offer queue in a VM. E368 tests whether real browser workers, errors and scheduling reproduce those paths. No player data, games, profiles, installed extension, trained models or production edits. There are no new chess searches.

## Separate handshakes and fault tests

Use one logical CPU and one local headless Chrome via private pipe. Use a new, empty profile for each run. Load two permission-free temporary Manifest V3 extensions, separately packaged and hashed. The [assembler](source.mjs) locks the bundled assets against engine/checksums.json, verifies source at the study revision and binds production code, prior studies and engine assets to 9ced9b345738ba26a86d13c34579dbf2a0c94ee8. Use only extension pages, no web origin, local server or existing user profile. Disable background networking, updates, sync and hostname resolution. Reject external page requests. The handshake extension allows local resources. The fault extension forbids connections.

1. In the [handshake extension](probe.js), load the two actual committed build pairs under the original UCI wrapper and E367's exact reported-name check. Start 18 then 19 on separate pages. Permit only uci, isready and quit, once each in order. Never send a position, option, analysis request or game. Record each full reported name. Require one name with the correct major before uciok and readyok, completed shutdown and Chrome worker detachment before the next page. This establishes what these binaries report on this Chrome host. A name alone does not authenticate a worker.
2. In the fault extension, omit all engine binaries and loaders. Use an actual dedicated worker running a [script](peer.js). All go commands in its trace address only that script. Supply the same invented four-rook position, artificial scores and toy calibration as E367. Keep its actual application excerpts for parsing, classification, scores, rendering-to-request flow and build labels, the UCI wrapper, scheduler and verification receiver. A small output element renders the name returned by activeEngineName. Save calls record snapshots in memory. The full UI and persistence are outside this harness.

## Gates

Run 17 scenarios in both the stock and pinned arms, alternating the leading arm. Add the E366 bounded arm for failure at every root, startup failure on recovery after one successful verification, and stop before a failed handshake. The 37 trials use one worker owner at a time. Each job uses native page timers, real message delivery, and fresh module state. The browser must independently reproduce E367's expected worker paths, exact commands, histories, ownership, cached and published evidence, initial and saved numerical invariants, fallback state, same-context navigation and stop outcomes. Verify every synthetic interim line, terminal move, fault and stop signal, and the final displayed build name separately. Require no exceptions outside intentionally scripted worker errors.

Use the [fixed scenarios](source.mjs) covering healthy controls for each build, transient and persistent startup errors, recovery of the preferred build after fallback scoring, wrong or absent names, a name changing or changing back mid-search, no available build, multiple transport faults, a restart after a valid first result and cancellation. The intentionally delayed failure emits a control signal before handshake so the page stops the scheduler first. If still alive the worker throws on resume. This replaces E367's 60-second virtual silence with a controlled startup error. The reference differs only in the scripted boot failure category and scenario name. Do not infer the browser's real timeout behavior. The virtual generation-only and inconsistent-root controls remain in E367.

Require both healthy controls to complete identically under both policies. No mismatched path, key, declared identity, repeated announcement or partial result can justify an award in the pinned arm. Keep honest unresolved counts when identity fails or the three-start cap exhausts recovery. The cap can defer later work. Observe whether a stale fallback indicator survives a successful preferred restart, and whether an earlier award becomes unusable after fallback in the bounded arm. The [oracle](oracle.mjs) compares complete application traces against the previously frozen [VM runner](../E367-verification-identity/study.mjs). No VM results are provided to the page. A changed failure pattern requires investigation. Reject missing or extra Chrome worker lifecycles. Expect 2 handshake and 69 scripted workers per profile, ending with no remaining workers.

## Freeze, run and replay

Use two new, sequential profiles from one local frozen revision. The launch phase has a 180-second watchdog. Budget roughly one minute and 100 MB per profile. No random seed. Keep logs, disposable packages and profiles locally in ignored research/runs/E368. Replay reads synthetic event and lifecycle records, verifies hashes, rechecks both handshakes and requires all application events to match across runs except elapsed times. Compare Chrome version, CPU and runtime, and require distinct lifecycle IDs and non-overlapping run windows. The pre-freeze tests mock all handshake replies and worker transport, with no browser or binary execution.

~~~powershell
(Get-Process -Id $PID).ProcessorAffinity = 4
$dir = 'research/experiments/E368-browser-identity'
$rev = git rev-parse HEAD
node --test --test-timeout=20000 --test-concurrency=1 "$dir/*.test.mjs"
node "$dir/run.mjs" $rev
node "$dir/run.mjs" $rev
# Use the two newly printed directories.
node "$dir/check.mjs" research/runs/E368/run-XXXXXX research/runs/E368/run-YYYYYY
~~~

This is a browser mechanism check. It cannot determine the frequency of worker failures, assess moves, establish UI responsiveness or validate historical annotations, full game switches, real scoring, browser lifecycle suspension, other browsers or hardware. Explicit cancellation with an unchanged, visible game is a controlled boundary case. No production decision follows automatically.
