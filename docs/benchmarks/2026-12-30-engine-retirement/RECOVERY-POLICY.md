# Bounded recovery storage and individual decisions

2026-12-31 · [Earlier restart tests](DURABLE.md) · [Research-only proposal](RECOVERY-POLICY.patch)

## Recommendation

Keep completed scores available when another backup conflicts. Allow the user to recover or discard individual backups. Apply storage limits in the same transaction that writes a backup so two open documents cannot both claim the last free space. Retain the normal library save path when the backup store is full.

This study uses only synthetic games and fresh disposable profiles. It changes no installed extension. Both Stockfish builds are still bundled. The research limits below are trial values and require validation against real archive sizes.

## Prototype

- Use two IndexedDB stores, one for work and one for small headers. Each header records key, type, time, game ID or queue size, encoded bytes and a new random version. Opening the notice reads headers. It does not retrieve the PGNs and scores for every ordinary pending item.
- The database upgrade reads old records one by one in the upgrade transaction and writes their headers. Existing backups survive even when they exceed the new limits. New admissions reject a result above 32 entries, 16 MiB total or 8 MiB per record. Size means the UTF-8 bytes of the JSON record, excluding headers, structured-clone overhead and physical database allocation. Replacing a record counts its replacement size exactly once.
- A full store blocks a new import before work begins. A completed review can still commit to the library. A failure of both paths sets the existing warning flag. This protects existing backups from silent eviction.
- The notice offers **Recover reviews**, **Recover** for a single item and **Discard backup** with confirmation. Per-item Web Locks exclude active work. A refreshed version check rejects stale controls, including discard after another document replaced the entry. Deleting a backup removes both rows in a single transaction. It leaves the library and open games intact.
- A failed replay no longer blocks the rest of the batch. An import stays pending while there is a backup of completed scores for one of its game IDs. A conflicting review stays pending until the user resolves it. The draft has no automatic expiry.

## Evidence

Chrome 159 and Firefox 162 on Windows passed the policy scenario. Each completed three launches and two forced restarts, checking that the valid backup after a conflict recovered with one library write and zero scoring workers. No discarded work reappeared on the next launch. Both traces passed independent offline checks. The browser runs used the same exported application before diagnostic hooks, with SHA-256 `48f9524ff3c1a250f9d8413c51c8e823e6b1483d33ef1519d496c02c575f3361` on this Windows checkout.

| Browser | Fill and race at 16 MiB | Header list median | Header list maximum |
| --- | ---: | ---: | ---: |
| Chrome 159 | 187 ms | 0.2 ms | 1.8 ms |
| Firefox 162 | 193 ms | 0 ms | 4 ms |

The [earlier DURABLE regression](DURABLE.md#results) also passed on this patch in both browsers. Each completed seven forced restarts and 44 comparisons of saved analysis plus library rows. The regression uses its original offline assertions with the new pinned revision. For a synthetic 30,782-byte replacement, the median strict checkpoint and retirement probe was 4.6 ms on Chrome and 4 ms on Firefox. Individual saves under load took much longer. The first six-ply Firefox review took 112 ms to checkpoint plus 35 ms to retire. These samples do not establish a performance budget. Regression traces remain in ignored `scratch/durable-DkB5bT/chrome.json` and `scratch/durable-3NT2WG/firefox.json`.

The first Firefox launch in the sandbox exited before connecting. The dedicated browser launches outside it succeeded. An initial Chrome regression stopped when the first reference used an unexpected engine. The fixture had been writing preferences without waiting for the release migration. Both final drivers wait for the migration marker before setting preferences and require Stockfish 19 Lite on the first review. These changes resolved the observed failure in retesting. They do not prove the cause of the initial mismatch.

The new scenario tests these cases in order.

1. Seed a version-one database with 33 small synthetic records. Check every payload and size after migration. Reject another admission. Save a genuine 20-ply Stockfish 19 Lite review with the backup store over capacity. Exercise refusal of an import and the unsaved review warning flag.
2. Free space down to 31 records. Race two documents for the last slot. Replace the winning entry without double counting. Reject a single record one byte over 8 MiB and a second case using a multibyte character. At 16 MiB minus 512 bytes, race two 512-byte writes. Require exactly one winner. Attempt to grow it by one byte and require the old value to survive. Delete the winning entry and reuse the exact space.
3. Stage three review backups from the synthetic review plus an overlapping import. Force browser exit. In a new process, cancel a discard, try discarding a locked item, replace it in another document and attempt deletion through the old control. Finally confirm discard of the latest version. A stale Recover control in the second document cannot restore that discarded backup.
4. Bulk recover the remaining work. Require the conflict and overlapping import to remain pending. Require exactly one primary write and zero scoring workers. Compare the recovered analysis with the queued one. Retry the now-retired backup from a second document, then discard the conflicting backup and import individually. Check both stores and restart again. Compare digests of the library rows and analyses across checkpoints.

The page invokes the actual button handlers. Confirmation is stubbed for deterministic accept and cancel. Quota fixtures are padded synthetic records. Two same-origin review documents share one browser profile. Timing includes fixture generation, encoding and IndexedDB transactions for the two large inserts and the last-slot byte race. Header timings include the test checks over three headers with 16 MiB of stored payload, 15 samples after three warm-ups. A displayed zero reflects timer resolution.

## Reproduction

The controller exports application revision `8525b204084a7c7535afa4561ba61943d36d9567`, then applies the pinned build, UCI reliability, preservation, concurrent-save and durable patches followed by [RECOVERY-POLICY.patch](RECOVERY-POLICY.patch). The application portion of the last layer changes only the exported `analysis.js`. The browser harness injects diagnostics into this disposable export. The pinned earlier launcher's profile and process guards still apply. The test stops only its own disposable browsers at explicit checkpoints.

Use the repository dependencies, Git, tar and the same browser prerequisites as [DURABLE](DURABLE.md#reproduction). Run one command at a time in a dedicated PowerShell process. The affinity example assumes logical CPU 2 is available. Replace the trace paths with those printed on the new run.

```powershell
(Get-Process -Id $PID).ProcessorAffinity = 4
node scripts/bench/engine-recovery-policy.mjs chrome firefox
node scripts/bench/engine-recovery-policy-check.mjs scratch/durable-jOTwRl/chrome.json scratch/durable-jOTwRl/firefox.json
node scripts/bench/engine-recovery-policy-regression.mjs chrome
node scripts/bench/engine-recovery-policy-regression.mjs firefox
```

[Policy controller](../../../scripts/bench/engine-recovery-policy.mjs) · [Browser checks](../../../scripts/bench/engine-recovery-policy-client.js) · [Offline checks](../../../scripts/bench/engine-recovery-policy-check.mjs) · [Durable regression](../../../scripts/bench/engine-recovery-policy-regression.mjs)

## Remaining risks

- A backup is separate from the library. The pinned extension trims older non-favorites automatically. It has no general manual game deletion action. An outstanding queue could analyze a game again after eviction. An open tab could explicitly retry a save after a backup is discarded. Sign-out, account switching, uninstall, clearing data and any future library deletion feature need a coordinated privacy policy. The prototype only discards the selected recovery entry.
- Full disk, corruption, interruption during database upgrade and a blocked upgrade from another extension version remain untested. The prototype assumes its own schema, valid catalog rows and all writers using the same API. Migrating a large legacy journal can exceed memory or quota. The metadata store also contains identifiers.
- The overlap check is a snapshot of known backups. Another document can create new work after that check. The underlying library guard still checks stale data. This is not a transaction spanning IndexedDB and extension storage.
- The trial includes no queue-wide cleanup, expiry or save-as-copy action. Compare, discard and retry need clearer conflict messages, accessible interaction and localization. Large or ambiguous IDs, long lists and status refresh across documents need further UX testing.
- No Edge, mobile, real user archive, genuine disk exhaustion, operating-system crash, single-engine package or chess accuracy test is represented here.
