# Time to verify one selected move in the browser

2026-12-31 · [E331 study plan](../../../research/experiments/E331-verification-cost/plan.md) · [Frozen probe](OFFER-DELAY-PROBE.json) · [Timing rows](OFFER-DELAY-TIMINGS.json)

**Allow about 0.21 seconds for one additional best-move check, or 0.45 seconds when the played move also needs a restricted search, on this machine.** These medians come from a resident SF19 Lite worker in a headless Chrome extension page. One restricted pair took 0.90 seconds. Avoid gating access to the board or the existing review on this work. A follow-up should test a cancellable check on an existing worker after the review is usable.

The app and its scoring models are unchanged. This measures the cost of the search pattern using original synthetic positions. It does not evaluate sacrifice quality, choose a verification threshold or establish how often checks will be needed. E331's requested-node fraction cannot be converted into a user-facing time percentage using these timings.

## Extra delay

The relevant sequence is the existing 20,000-node pass followed by a **separate** 200,000-node pass. Each budget applies per search. If the played move differs from the top move the pass also searches the played move alone. In that case the extra work requests **400,000 nodes** in total. Both searches start cold.

| 20k followed by 200k, 48 blocks per route | Median 20k pass | Median extra 200k pass | Extra p95 | Extra maximum | Median sum of both passes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Played move is best | 31.1 ms | 212.6 ms | 260.0 ms | 726.6 ms | 243.9 ms |
| Different played move | 62.5 ms | 450.6 ms | 474.2 ms | 497.2 ms | 514.85 ms |

The incremental cost is the full second pass. Subtraction answers a different question about replacing the first pass altogether. The median of those within-block differences was 182.65 ms and 387.1 ms respectively. The summed times exclude any gap between calls.

| Both orders pooled, 96 blocks per route | Median 20k | Median extra 200k | Extra p95 | Extra range | Median extra in profile A / B |
| --- | ---: | ---: | ---: | ---: | ---: |
| Played move is best | 30.4 ms | 214.1 ms | 258.8 ms | 199.4–726.6 ms | 215.25 / 212.75 ms |
| Different played move | 62.6 ms | 451.55 ms | 492.8 ms | 426.6–903.2 ms | 451.1 / 453.05 ms |

Reversing the order gave 216.1 and 452.35 ms medians for the 200k pass. Across the four individual roots, pooled 200k medians ranged from 212.7 to 215.0 ms for one search and 443.15 to 455.1 ms for two. No timing outliers were removed. The worker's own UCI time reports accounted for 716 ms of the 726.6 ms observation and 872 ms of the 903.2 ms observation. Their cause is unresolved. The p95 is the nearest-rank observation across repeats of four roots and does not predict a population percentile.

## Controls and checks

- The [plan](../../../scripts/bench/engine-offer-delay-plan.mjs) contains eight hand-authored legal move prefixes and an alternative move for each that permits an immediate capture. The probe recorded no elapsed times. All eight were stable. The fixed rule selected the first two per side with the same unrestricted best at both budgets, a different played alternative, no mate or recovery, and at least 90% of the requested nodes reported per search. We froze the probe before timing. Its LF-normalized SHA-256 is `4840fbe00b0fc8728478f1c140035216d63955203a00681fec83ab4e336347e6`.
- The selected roots were clay, slate, linen and copper with 12, 17, 18 and 19 half-moves respectively. Each supplied a top-move control and an off-top offer. The alternatives were deliberately poor. The controls exercise the two execution paths and do not represent the positions or score margins of actual Brilliant candidates.
- Windows, Intel Core i7-14700K, one logical CPU available to the launcher, Chrome 159.0.8154.113 and Node 26.13.0. One fresh profile for the probe, then two fresh timed profiles in succession. A single worker was used throughout each session. Startup through UCI handshake and initial option dispatch took 250 and 174 ms in the timed sessions. These values exclude browser launch and are separate from recheck costs.
- The [launcher](../../../scripts/bench/engine-offer-delay.mjs) exports unchanged extension modules from `9d3ada83f55ce381beedb3e45d9661e5c6cbf2cb`. It uses the repository's unpacked-extension loader and debugging pipe with a minimal local manifest, the extension's CSP, no account, game dataset or stored reviews, and no host permissions. The [client](../../../scripts/bench/engine-offer-delay-client.js) runs the production `Engine` worker and `analyseCalibratedPosition`. A wrapper changes only the outgoing node budget for the 200k experiment. No rating or annotation output is used.
- Verified the JS and WASM digests, Stockfish 19 Lite WASM identity, single-thread limit, network `nn-61e7af4bb97d.nnue`, Hash 32 MB, Skill 20, MultiPV 1, WDL on, strength limit off and standard chess. Every search required `ucinewgame`, Clear Hash and an acknowledged readiness barrier, then the standard initial FEN plus the entire legal move prefix. Only the alternate route issued `searchmoves` for the played move. Both routes retained exact-score recovery. It was never needed here.
- The page timed the full coordinator call using `performance.now()`. This includes option dispatch, cold resets, position handling, worker messages, the search or searches and result processing. Trace collection uses in-memory arrays. Validation and export happen outside the timer. The worker and position-command cache stay resident. After one excluded warmup block of each type per profile, the schedule rotates all roots and alternates the order of the played-move routes. Each root and route has 12 measured blocks per profile, six per budget order.
- In all 576 timed searches and 12 warmup searches the best moves, scores, WDL, PVs, depths, restrictions and reported nodes matched the corresponding probe evidence. The [checker](../../../scripts/bench/engine-offer-delay-check.mjs) also rejected seven corruptions per session, covering hash size, clear, readiness, history, restriction, budget and played score.

## Reproduce

From the repository root, recompute the tables without opening a browser.

```powershell
node scripts/bench/engine-offer-delay-check.mjs
```

For a fresh, authorized browser run use a disposable PowerShell process with one available logical CPU, local Git and the installed Chrome at the path in the launcher. Each invocation creates a new ignored `scratch/engine-offer-delay-*/` directory. The scripts match the frozen source digests and Chrome version. Compare the newly printed probe directory's `probe.json` to the frozen probe **before** timing. A different browser or changed protocol warrants a separately recorded series.

```powershell
(Get-Process -Id $PID).ProcessorAffinity = 4
node scripts/bench/engine-offer-delay.mjs probe
# After verifying the new probe against OFFER-DELAY-PROBE.json
node scripts/bench/engine-offer-delay.mjs measure
node scripts/bench/engine-offer-delay.mjs measure
```

Replay raw events using the two measurement directories. The local runs used the following paths. Raw traces and disposable profiles stay outside Git. The compact table retains both warmups as repeat −1, each measured block, budget order, worker-reported durations, and provenance digests. The no-browser compact check validates that table and its schedule. Full UCI verification requires the corresponding raw events.

```powershell
node scripts/bench/engine-offer-delay-check.mjs scratch/engine-offer-delay-9PQdkU scratch/engine-offer-delay-LYtCkI
```

No full review UI, queue contention, fallback, cancellation, concurrent workers, thermal stress, lower-end hardware or other browser was timed. The delay estimates assume a resident worker in this host. Test scheduling, stale-result handling and the cost of starting another worker if needed before considering release.
