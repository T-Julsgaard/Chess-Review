# Preserve saved reviews when the recorded engine disagrees with the moves

2026-12-31 · Application `05b9e701` · Research only · [Original overwrite finding](BROWSER-RECOVERY.md)

**Opening a review should leave its stored scores intact.** In the earlier experiment an ordinary open started 29 searches and eventually replaced the original Stockfish 18 scores. With [the proposed guard](preservation.patch) the same conflict restored as **Stockfish 18 NNUE (fallback)** in Chrome and Firefox. No scoring worker started. No scores changed. A subsequent explicit save corrected the header. The extension shipped to users remains unchanged.

## How to decide

| Saved evidence | Proposed behavior |
| --- | --- |
| Complete, mutually consistent roots and compatible settings. The header agrees, is missing or names the other recognized build. | Restore using the build named on every played position. Recompute the display. Leave the stored record alone on open. The next normal save writes the scoring build. |
| Unknown header, mixed builds, missing positions, stale calibration, incompatible settings, unreadable record or malformed evidence. | Do not present an estimate from this record or start automatic replacement. Show a warning. **Retry analysis** runs a temporary review. The save path refuses to replace the original, including after completion. |
| New game with no stored analysis | Retain normal analysis and saving. A distinct pasted PGN can use the existing suffix logic when the colliding library row matches the stored PGN. |

This proposal layers over [build tracking](review-build.patch) and [worker recovery](uci-reliability.patch). It adds checks at review load, leaving the underlying cache predicate intact. It requires the same PGN and the existing compatible settings policy, including the fixed-node 19 Lite exception. It checks scoring version, expected quality/context versions, node budget, legal top and played moves, score consistency with the White-relative evaluation, and fixed-node rating evidence where applicable. A final board has no played move. Its evaluation is checked separately, including checkmate. A newly launched helper cannot establish which build scored earlier moves.

## Browser evidence

Real bundled engines ran in separate headless profiles on Windows, one browser and one scoring worker at a time. The fixture used a synthetic 20-ply standard game, recorded ratings 1500/1500, contextual estimates, one line, preferred 19 Lite and depth 8 for fallback. Injecting a failure at 19 Lite startup produced real 18 results. Test cases changed copies of these records. A short checkmate game exercised the terminal board.

| Observed per browser | Chrome 159 | Firefox 162 |
| --- | --- | --- |
| Restored 18 with a 19 header, 18 without a header and 19 with an 18 header | 3/3 | 3/3 |
| Worker starts during those ordinary opens | 0 | 0 |
| Explicit save after starting a 19 helper retained all scoring fingerprints, corrected the build and retained favorite | 3/3 | 3/3 |
| Rejected single-record mutations in memory | 20/20 for 19, 1/1 for 18 | 20/20 for 19, 1/1 for 18 |
| Damaged records reopened from extension storage, with original analysis and library row unchanged | 4/4 | 4/4 |
| Valid checkmate accepted and sign-flipped final evaluation rejected | Pass | Pass |

The four storage cases covered mixed scoring tags, an incomplete root, malformed settings and a stale model. All four showed the protection warning with zero automatic worker starts. The mixed case interrupted an explicit retry at the sixth search and closed the game. The stale case completed a retry whose scores matched fresh 19 Lite results. The save function returned false for that temporary result. Opening another new game in the same frame then saved normally. The two remaining cases tested opening alone.

The in-memory mutations also covered wrong versions, budget, WDL, unknown build, missing settings, protocol, PGN, depth, illegal moves, missing evidence, truncated evaluations and invalid final boards. The client lists each mutation. Fingerprints compare all played roots' best moves, scores, played scores and rating evidence after sorting object keys. An initial comparison with unsorted JSON failed on a temporary review. The repeated checks compare values independent of property order. Stored originals and protected library rows are compared separately using the full JSON read from storage.

Edge exited with status zero and closed its debugging pipe before loading the extension. **Edge remains unverified.** Browser tests use an extension job handoff for reopening, a 300 ms initial observation after restore/protection, real retry button clicks and direct calls for helper startup, save, game close and game switch. This does not cover every library UI interaction or long-term writes.

## Reproduction

Run from the repository root with dependencies installed, an existing ignored `scratch` directory and the relevant browser executables. The runner copies package inputs, checks the patch targets, applies all three runtime proposals only in disposable exports, uses a loopback reporter and records per-browser JSON with revision, hashes, engines and events under the printed scratch directory. The test-only fixture adjustment below is excluded.

```powershell
node scripts/bench/engine-preservation.mjs chrome firefox
node scripts/bench/engine-preservation.mjs edge
```

Set `CHROME_PATH`, `FIREFOX_PATH` or `EDGE_PATH` to override Windows defaults. The passing run used `scratch/preservation-Wz1qZr`. Only local test artifacts are retained there.

For the Node checks use a separate disposable repository copy with dependencies available. Run from that copy's root. The first run keeps the existing import test unchanged. The second applies only [the separate test fixture proposal](preservation-fixture.patch) in addition.

```powershell
$d = 'docs/benchmarks/2026-12-30-engine-retirement'
git apply --whitespace=error-all "$d/review-build.patch" "$d/uci-reliability.patch"
git apply --check --whitespace=error-all "$d/preservation.patch" "$d/preservation-fixture.patch"
git apply --whitespace=error-all "$d/preservation.patch"
node --test --test-concurrency=1 --test-timeout=20000 tests/reliability.test.mjs tests/rating-fallback.test.mjs tests/analysis-reuse.test.mjs tests/engine-setting-scores.test.mjs tests/background-annotations.test.mjs tests/engine-line-settings.test.mjs tests/scoring-integrity.test.mjs tests/archive-recovery.test.mjs tests/review-archive.test.mjs tests/library-import.test.mjs tests/library-capacity.test.mjs tests/library-storage.test.mjs tests/chess960.test.mjs
git apply --whitespace=error-all "$d/preservation-fixture.patch"
node --test --test-concurrency=1 --test-timeout=20000 tests/reliability.test.mjs tests/rating-fallback.test.mjs tests/analysis-reuse.test.mjs tests/engine-setting-scores.test.mjs tests/background-annotations.test.mjs tests/engine-line-settings.test.mjs tests/scoring-integrity.test.mjs tests/archive-recovery.test.mjs tests/review-archive.test.mjs tests/library-import.test.mjs tests/library-capacity.test.mjs tests/library-storage.test.mjs tests/chess960.test.mjs
```

Both initial and final candidates passed **382 of 383** tests. The import depth test at `tests/library-import.test.mjs:209` stubbed an illegal `a1a1` move, omitted calibration and bypassed scoring completeness. The new guard refused it. The final rerun used a byte-identical copy of the original import test under a distinct filename in the disposable test directory. The separate test patch removes that bypass and supplies legal synthetic depth-12 roots, a legal final move and the current search protocol. It leaves every assertion intact. With the fixture correction the final candidate passed **383 of 383** in the 13 selected files.

## Remaining release decisions

- The validator checks internal consistency. It cannot prove the authenticity of old scores or recover a missing engine identity from untagged evidence. It requires the historical build identifiers to remain recognizable even if a future package removes a worker.
- The conservative guard also protects some valid old reviews when protocols or settings differ. Allow a clearly labeled replacement or a separate saved copy only after defining user consent and recovery. Today's prototype intentionally loses a temporary rerun on close. It has no localized migration dialog.
- The guard applies to the mounted review's normal save function. It does not impose a storage transaction across tabs, previously queued snapshots, imports, cleanup or quota eviction. Test these cases, read failures, null records, hash collisions, browser restarts and longer-term annotation writes before deployment.
- Check real archive samples with permission, alternate rating settings, Chess960 castling, setup positions, promotions and long games. Legal move generation adds CPU work on restore. No latency or prevalence estimate follows from these two synthetic games. Both binaries were present throughout.
