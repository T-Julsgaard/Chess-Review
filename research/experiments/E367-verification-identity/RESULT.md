# E367 · Verification can cross builds

2027-01-01 · [Synthetic protocol](plan.md) · [Assertions](study.test.mjs)

**A review scored with one build can accept an annotation from the other.** On four invented rook offers, failure to start the preferred SF19 worker let an SF18 worker verify all four. Reversing the builds gave the reverse result. This demonstrates an application path. It tells us neither how often it happens nor which move labels a real engine would award.

## Why this matters

The background scheduler starts its own engine. A fallback changes the active build. Rendering the updated engine panel can schedule a replacement job using that changed context. The verification receiver then sees a matching cache key even though the original scores used a different build.

There is also a reverse failure. After a successful SF18 fallback review, a recovered SF19 worker can supply the lines while the cache key still names SF18. Checking just the cache key or the active label misses this case. A startup reporting the wrong UCI major, no name, or a mid-search name change also passed the ordinary verification path.

## Observations

Each number below identifies a root in the synthetic queue. All four normally qualify. The pinned prototype requires a consistent scoring build and one matching major announcement, owns the worker from construction, and starts at most three workers in this job. It never switches build to recover an annotation.

| Script | Shipped scheduler | E366 retry proposal | Pinned prototype |
| --- | --- | --- | --- |
| Healthy SF18 or SF19 | All four | All four | All four |
| Preferred build consistently fails | Four from other build | Four from other build | None, two failed starts |
| Preferred build returns after one boot error | Four under stale key | Four under stale key | Four with correct key |
| Wrong or missing UCI name | Four accepted | Four accepted | No search |
| Name changes during second check | All four | All four | Only 0 |
| First and third attempts crash | Stops at first | All four after retries | All four after retries |
| Every search crashes | One worker | Six workers | Three workers, root 6 never attempted |
| First accepted, next crashes, preferred build then fails | Only 0 | Only 2, 4 and 6, all from other build | Only 0 |

In that last E366 case, root 0's earlier validated lines remained stored but no longer matched the current key. Reclassification dropped its award. The replacement job had already selected its work and left 0 pending. Panel navigation in the same context made no new request.

A separate stop-only control left the same review open while startup was silent. The shipped and E366 schedulers had no handle to terminate the worker during its handshake. The virtual 60-second timeout led to fallback, another render and a fresh queue after the stop. The pinned prototype terminated the unresolved worker immediately and issued no search. This does not establish that switching games has the same effect.

## Evidence and limits

All 10 synthetic checks passed, including a deterministic repeat of 21 scripts across three policies. All 63 traces preserved primary records and numerical outputs and closed all scripted workers. The toy setup preserves null estimates where unsupported. All fixtures except intentionally mixed roots passed the application's complete-analysis, scoring and rating evidence checks. No browser, engine binary, actual game, profile, stored weights or persistent save was used. This is separate from the real Chrome evidence in E366.

Runtime baseline 5f0e35954dc9ac5058fdaaaba0f8fabd358486e1, Node 26.13.0, one logical CPU. The [diagnostic](diagnostic.mjs) records the source digests and complete traces. Its LF output was 361,450 bytes, SHA-256 `b731d7e5e35cc5bb55f89e077629ab4f9009bad7ba982e5ba8fd4742b69e1402`.

**Next step.** Before integration, replay the startup, cancellation and re-entry cases in an isolated browser with controller visibility and the actual panel. Verify the expected name format for each bundled worker, report unavailable verification separately from a negative verdict, and decide how to handle existing annotations without provenance. A matching name is insufficient to authenticate a binary. The three-start budget can defer useful checks and needs explicit recovery design.
