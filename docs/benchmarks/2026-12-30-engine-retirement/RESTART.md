# Forced browser restarts and discarded analysis tabs

2026-12-31 · Windows · Chrome 159 and Firefox 162 · [Earlier storage tests](PRESERVATION-STRESS.md)

**A stale retry replaced a newer saved review in two real tabs, and the replacement survived restarting the browser.** The [additional storage check](preservation-stress.patch) blocked that overwrite in both browsers. I recommend keeping this check in the migration candidate. A separate issue remains. An unsaved review waiting for a retry disappears when the browser process is killed.

The study used a pinned export of `1eba82fba4a7a5c7620d71c36dbd2e5eebd65c99` and synthetic games in new, disposable profiles. It included both bundled Stockfish builds. No application changes were deployed.

## What survived

| Interruption | Observed on both browsers |
| --- | --- |
| The browser was terminated during game two of a three-game library import, after one of six plies. | Only game one had been saved. Repeating the same import showed two games to analyze and finished both. Game one remained unchanged. The import did not resume on its own. |
| A simulated quota failure left a completed review in the retry queue with a warning. | No partial game appeared. After restart the retry queue was empty and its warning was gone. The user would need to supply that game again. |
| Two tabs opened the same 19 Lite review. The older tab queued a failed save. The newer tab completed and stored fresh 18 scores. The older tab retried. | With the E313 proposals the old 19 Lite analysis replaced the new one. With the additional check the retry reported a conflict, and the 18 result stayed intact. The browser was killed and reopened after each outcome. |
| A new 19 Lite result finished scoring but could not yet acquire the library lock. | The previous 18 review remained intact. The pending result did not survive. |
| The native extension storage write resolved. The test stopped the browser before the application could finish handling that success. | The stored analysis and library row matched the acknowledged 19 Lite write payload after restart. The test made no verification read before termination. |
| A real background extension tab was discarded through the browser API during reanalysis, after three of 20 plies. | Both browsers confirmed discard. Reactivating the tab restored the saved review without starting a worker. Chrome returned a replacement tab ID. Firefox retained its ID. |

The last three checks used the additional storage proposal. The first three ran with both variants. In every phase a separate 18 review with an incorrect 19 Lite header and a favorite flag stayed intact, as did a review missing a required scoring tag. Explicitly opening them after the first restart showed the correct 18 fallback label and the protection warning respectively, with zero worker starts.

## What the counts mean

| Variant | Browser | Launches | Forced restarts checked | Record comparisons after restart |
| --- | --- | ---: | ---: | ---: |
| E313 | Chrome | 4 | 3 | 16 |
| E313 | Firefox | 4 | 3 | 16 |
| Additional storage check | Chrome | 6 | 5 | 28 |
| Additional storage check | Firefox | 6 | 5 | 28 |
| **Total** | | **20** | **16** | **88** |

The 88 comparisons repeatedly check a small set of synthetic reviews. They measure whether a saved value survived, including when a stale writer had already replaced that value. The separate comparison immediately before and after the retry determines whether the correct writer won.

The controller keeps SHA-256 digests outside the browser for each complete serialized analysis and its library row, including the PGN, build, annotations and flags. Object keys are sorted. Library order is ignored. Every restart checks the same profile marker and extension ID and reads the inventory before opening another review. The controller checks for missing, extra or duplicated records. The post-write trial compares against the submitted payload. Other checkpoints compare against a storage read.

The browser is a child process owned by the launcher in a newly allocated scratch profile. The controller force-terminates that process at a named checkpoint and observes its exit before opening the same profile again. It does not terminate browsers by name. No real account archive, installed browser profile or customer game was used.

## Reproduce

Run from the repository root with its dependencies installed, Git, `tar`, an existing ignored `scratch` directory and the two browsers. Set `CHROME_PATH` or `FIREFOX_PATH` to override Windows defaults. Each command prints its own output directory.

```powershell
node scripts/bench/engine-restart.mjs --prior chrome firefox
node scripts/bench/engine-restart.mjs chrome firefox
```

The first command applies [build tracking](review-build.patch), [worker recovery](uci-reliability.patch) and [historical review protection](preservation.patch) to a disposable export. It intentionally expects the stale overwrite. The second adds [the check under the library lock](preservation-stress.patch) and expects the conflict to block that retry. The runner checks patch paths and whitespace and records hashes for both WASM builds, the patched application files before instrumentation, test sources and applied proposals. The extension sends its synthetic records only to an ephemeral loopback reporter.

Pass the printed directories to the offline checker. The recorded paired runs used one baseline directory and two separate candidate directories.

```powershell
node scripts/bench/engine-restart-check.mjs scratch/restart-v56CMW scratch/restart-fSfLFq scratch/restart-8RK6wi
```

[Launcher](../../../scripts/bench/engine-restart.mjs) · [Browser controller](../../../scripts/bench/engine-restart-client.js) · [Tab commands](../../../scripts/bench/engine-restart-tab.js) · [Offline checker](../../../scripts/bench/engine-restart-check.mjs)

The raw JSON logs and proposal copies remain local under ignored scratch. The larger disposable extension exports, archives and temporary profiles were removed after verification. The checker also rejected a separate negative control with an altered digest. A development run exposed numeric Firefox launch arguments during the profile ownership check. Another exposed Chrome's replacement tab ID. The final paired runs include both harness corrections.

## Remaining limits and decisions

- The processes were forcibly terminated on a running computer. Physical power loss, OS write caching and a failure inside an unresolved native storage write were not tested. The acknowledgement test includes a short loopback reporting delay.
- Firefox used a temporary add-on with its original extension ID and retained profile. Chrome used the debugging pipe to load the same unpacked path. The controller explicitly reopened reviews after restart. It did not test automatic session restoration, store upgrades, profile corruption or Edge.
- Quota errors and held searches were injected. The game review engines, extension storage, Web Locks, top-level tab identities, discard API and process exits were real. The two tabs need not have used separate renderer processes. The imports used the actual form and queue with synthetic archive responses.
- Keep the conflict message and give users a clear way to compare or save a separate copy. Explain that an unsaved review is local to the open tab. If durable recovery is required, test a small persisted import checkpoint before starting work, including what happens if even that write fails. The current recovery path is to repeat the import and skip completed games.
- Test the final single-engine package separately. These trials relied on having both engines available and cannot establish compatibility after removing the 18 worker.
