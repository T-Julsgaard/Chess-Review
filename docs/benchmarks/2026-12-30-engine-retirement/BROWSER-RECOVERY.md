# Browser recovery with the proposed build and worker changes

2026-12-31 · [Build tracking proposal](review-build.patch) · [UCI proposal](uci-reliability.patch) · [Wrapper checks](RELIABILITY.md)

**A conflicting saved review can be overwritten merely by opening it and waiting.** The combined proposals correct the engine label and recover from simulated failures in the tested scenarios. They still need a preservation policy for contradictory records before deployment.

Chrome 159.0.8154.113 and Firefox 162.0.1 completed the same sequence in separate headless profiles on Windows. A repeat on application revision `4ff6b26d` produced matching event logs across all eight scenarios after excluding browser identification. Edge 159.0.4402.78 closed its debugging pipe before the extension loaded, including with the repository's standard smoke-test launch flags. Edge remains unverified. An earlier Firefox connection attempt failed before loading the extension. The isolated-instance retry succeeded.

## What opening a saved review did

The test deliberately failed the preferred 19 Lite worker at startup, then let 18 complete the review. The newly started helper used 19 Lite. Saving again preserved the original 18 scoring roots and metadata. Removing the top-level build field and reopening restored the review with the label **Stockfish 18 NNUE (fallback)**, inferred from its scoring roots.

For a separate conflicting case the fixture retained the 18 scoring roots and explicitly set the top-level build to 19 Lite. On opening, the application rejected the cache and automatically started 19 Lite analysis. The harness blocked search six and checked the old scores both during that interruption and after closing the frame. They were still present. A second ordinary opening with no click, explicit save or resume command completed 29 node searches. The same analysis storage key then held 19 Lite scores, identical to the clean 19 Lite reference and different from the original 18 scores. The PGN remained in the library.

The replacement happens **at completion**, not on the first read. This is a deliberately constructed contradiction. It does not establish how many real records are affected or that consistent caches are rewritten. The [application](../../../analysis.js) calls `startAnalysis()` for an unrestored review and ultimately writes to `analysis:<id>`. Before migrating, preserve historical evidence separately or require an explicit choice to replace conflicting reviews. Test cancellation, quota failures, favorites and older archives as part of that decision.

### Separate preservation experiment

In one additional disposable Chrome export only, we kept the proposed root-derived display logic and relaxed the new equality check in `canRestoreAnalysis`. A missing or recognized top-level build could pass that check. The normal matching-PGN, settings, complete analysis, homogeneous scoring-tag, protocol and rating-evidence requirements remained in place. We used the same wrong but recognized 19 header on complete, internally consistent 18 evidence. The test stopped after observing the restored state for one second. It found **zero worker starts, zero searches, unchanged scoring-root fingerprints, unchanged stored JSON and a Stockfish 18 NNUE (fallback) label**. Both ratings were available.

This is a preservation option, not part of either patch or the normal benchmark. It left the inconsistent header in storage. The existing completeness checks are not independent proof that the scores are authentic or semantically correct. Before adoption, distinguish missing data, contradictory headers, mixed or invalid root tags, stale versions, alternate settings and records with inadequate evidence. Check explicit re-save, model switching, browser restarts and longer-term background activity. Never use a header alone to relabel scores.

## Fault sequence and evidence

A single synthetic 20-ply standard opening, two synthetic 1500 ratings, one scoring worker, Hash setting 16 and depth setting 8. The 19 Lite coordinator still uses Hash 32 and 20,000 nodes. The fallback runs 18 at depth 8 to keep this a functional check. No strength or latency comparison is intended.

| Case | What the driver checked |
|---|---|
| Delayed control | Advertised one logical core and 2 GiB to the page, omitted the worker preference and delayed each node search command by 40 ms. The page selected one scoring worker. All 29 searches completed. |
| Crash, critical diagnostic, finite timeout | Each fault replaced the sixth node search, after four completed roots. No partial analysis or library entry appeared and the synthetic marker was absent from visible body text. The driver clicked the rendered Retry analysis button. Every retried review reproduced the control's 20 best moves, best scores, played scores and rating evidence. |
| In-page interruption | With the sixth search blocked, invoking the internal `startAnalysis({preserveCompleted:true})` replaced the stalled generation and retained all four root objects by identity. The completed evidence matched the control. This explicitly exercises an internal resume path. |
| Close and reopen | Removing the interrupted review frame left no saved partial review. Reopening the same job started afresh, with matching final evidence. This does not demonstrate persisted midgame resume after shutdown. |
| Helper startup and legacy restoration | The recovered helper did not change the stored scoring build. Missing metadata restored using the root tags. Contradictory metadata triggered the automatic replacement described above. |

The browser ran real bundled workers and extension storage inside a temporary unpacked copy. The harness dispatched synthetic worker errors and UCI messages. The timeout case sent busy messages every 40 ms and fired the actual finite timer callback early after about 240 ms. It did not wait ten minutes. The test verifies failure handling, not the chosen deadline. The delayed control changes browser hints and command scheduling, without imposing a physical CPU or RAM limit. Programmatic button clicks do not verify pointer reachability. No real hung engine, browser crash, hardware shortage, interrupted multi-game import or natural occurrence of bad cache metadata was inferred.

## Reproduction

From the checkout with the usual dependencies and browsers installed, run each browser separately. The harness checks the patch targets, applies both runtime diffs only in a fresh ignored export and verifies the hashes of both Stockfish asset pairs. The unit test diff is excluded. It redirects the temporary welcome tab to the test page and uses a random loopback reporting route. Each run creates a fresh browser profile and writes a local summary including browser identification and source hashes below the printed `scratch/browser-recovery-*` directory. No real profiles, accounts or network game sources are needed.

```powershell
node scripts/bench/engine-browser-recovery.mjs chrome
node scripts/bench/engine-browser-recovery.mjs edge
node scripts/bench/engine-browser-recovery.mjs firefox
```

[Launcher](../../../scripts/bench/engine-browser-recovery.mjs) · [Frame driver](../../../scripts/bench/engine-browser-recovery-client.js) · [Fault injection](../../../scripts/bench/engine-browser-recovery-faults.js)
