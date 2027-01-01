# E342 · Browser cost and delivery of the RMS Peers reference

2026-12-31. Training-only engineering follow-up to [E339](../E339-peer-parity/plan.md)
and [E337](../E337-peer-runtime/plan.md). Await registration and a source freeze.

## Boundaries and admission

Use a fresh source-only export and disposable headless profile per stage.
Run Chrome and Firefox serially, one logical CPU. Each stage requires a
successful D001 D002 train preflight, then the pinned E284
`permission('train')` source checks and receipt before opening training
artifacts. The common policy loader verifies source origins. E342 opens
no game panels, PGNs, held-out labels, personal profiles or engine workers.
The only chess positions are the hand-authored E337 controls.

Rebind the exact E339 main and replay receipt, code, inputs and deterministic
result. Reuse E339's allowlisted training dependencies, fitted-model
verification and column checker. Repack the E330 June reference and E313
support mask in memory. Require E339's payload digest, four-side digest
and 5,000-rating sweep accounting before launching a browser. Supply only
the packed reference and shipped calibration to a minimal test extension.
Use the exact E337 runtime and codec, shared scoring libraries and synthetic
states. No changes to the product or released package.

## Delivery, safety and parity

1. An ordinary extension page exercises default, preview and non-RMS test
   selections with a lazy adapter. Require zero developer imports, zero
   reference requests and no resource entries for either when exposed.
   Navigate to a separate extension document before first measured use.
   This tests the isolated adapter. It makes no claim about current product
   code or searches by other developer comparisons.
2. Start the first-use timer after the base modules, calibration and
   synthetic review are ready. Include the first dynamic developer import
   and digest module, local asset fetch, stream, verification, decode and
   dual-side display projection. Record module and response-header times
   separately. This is profile-cold first use of those assets, without a
   physical disk-cache flush. Use unpacked extension URLs. Exclude browser
   startup, signed-package extraction, paint and engine work.
3. Recompute the synthetic reviews inside each browser before projection.
   Require exact availability, input ratings and displayed estimates against
   E339 for both colors in both fixtures, including repeats and recovery.
   Compare unrounded fields to Node and retain maximum absolute differences.
   Bound effective sides, raw and softened ratings by 1e-8, quality by
   1e-10 and percentile by 1e-12 to allow implementation variation in
   elementary functions. Never permit a changed display. Check each timed
   result against its same-browser baseline outside the timing interval.
4. Require no file requests for inactive, incomplete and unsupported inputs.
   Hold a real response at the loader boundary to force cancellation and
   an out-of-order completion after explicit retry. Check single-flight
   loading, abort notification, no stale publication and successful recovery.
   Change one byte of a second response before verification, require a
   recoverable failure with no automatic retry and recover on explicit retry.
   Keep the synthetic inputs unchanged. This exercises the response handler,
   without claiming physical cancellation of an OS read.
5. The extension has only loopback host access. Use a random one-run path
   on 127.0.0.1 for bounded result messages. Never send the payload, game
   state or fitted rows back over that channel. Use the existing Chrome
   private pipe and Firefox web-ext launcher with new profiles only.

## Cost and reporting

Per browser and stage use a single cold observation and 25 retained samples
per warm case after three excluded cycles. Rotate cases in fixed order.
Measure fresh lab instances fetching the actual local file with no-store,
alternating dual-side views on one decoded reference and repeated views on
another. Keep raw samples, nearest-rank p95, median and maximum. Report
browser timer resolution effects, including zeros. Provisional p95 targets
are under 100, 16 and 8 ms respectively. Report a cold observation over
100 ms separately. Do not combine cold observations into a p95. No timing
target can waive a correctness failure.

Build two otherwise identical minimal-extension archives per stage using
the repository's web-ext build path. Verify every expected archive entry
against its input bytes. Measure unpacked and ZIP size deltas for the two
E337 modules, reference and generated digest module. Neither baseline nor
candidate contains the per-run callback address. It is installed only into
the disposable runtime directory after packaging. These deltas exclude the
cost of any future product wiring and are specific to this harness.

Use one fresh run directory per attempt under ignored `research/runs/E342`.
Allow three minutes for the browser page and one MiB of retained JSON per
stage. Keep source exports, archives, assets, logs and profiles local only.
Record the source and artifact hashes, admission receipt, browser, runtime,
CPU, launch parameters and measurements. Compare the deterministic hashes
of main and replay for each browser separately. Keep observations and
timing outcomes separate. Report missing browsers, launch errors or
performance misses explicitly. Do not infer rating accuracy or suitability
for release.

## Commands

Run synthetic checks only before freeze.

```powershell
node --test --test-concurrency=1 'research/experiments/E342-browser-peers/*.test.mjs'
```

After freeze and after competing jobs have stopped, use the same revision
for all stages. The launcher expects the existing guarded source snapshot
or `E281_SOURCE`, installed project dependencies and installed browsers.

```powershell
$frozen = git rev-parse HEAD
foreach ($stage in 'main','replay') {
  foreach ($browser in 'chrome','firefox') {
    & ./research/experiments/E342-browser-peers/replay.ps1 -Revision $frozen -Stage $stage -Browser $browser
  }
}
```
