# E339 · Frozen reference parity and cost for RMS Peers

2026-12-31. Proposed training-only engineering check of
[E337](../E337-peer-runtime/plan.md). Await central freeze before using fits.

## Question

Does the small reference reproduce E330 RMS availability and exact numerical
results for the same integer rating inputs, with bounded local work? A compact
representation is useful only if it preserves numerical behavior. No fitting,
threshold selection, population performance comparison or promotion is in scope.

## Admission

Run the pinned **D001 D002 train** preflight before each stage. The only data
entry point must first call the shared E284 `permission('train')` which uses
`openResearchData`. Keep the receipt. The common policy loader verifies source
origins. The study reads no game panels, PGNs, search rows or confirmation
labels and starts no engines. Do not acquire or substitute data.

After admission, read the following committed inputs at the frozen revision.

1. E330 June general training record, independent training replay, training
   result, compressed model and D025 manifest and collection metadata. Check
   the 30,000 sides from 10,000 general histories, receipt, collection,
   SF19 protocol, model and dependency hashes. Do not read August results.
2. E313 training and replay metadata plus its compressed fitted model.
   Check the earlier model against E330’s dependency, match receipts and
   both records, and require 5,700 earlier five-pool rows. No E313
   validation games or evaluation outputs are queried.
3. Shipped calibration and current scoring definitions matching both training
   records. Verify the archived scoring dependencies and verify each compressed
   artifact by length and compressed and uncompressed SHA-256 before use.
   Reject any inconsistency. The study relies on the earlier studies’ recorded
   provenance and independent replays. It does not reconstruct their games.
   Never follow a historical record to additional inputs. Only the declared
   source list, approved metadata and calibration may be rechecked at older
   revisions. This excludes old evaluation files named by E313.

## Exact gates

- Encode in source order without sorting or downcasting. Validate all 30,000
  UInt16 ratings and Float64 RMS entries bit-for-bit against the original.
  Recheck every E313 support bit for integer ratings 1 through 5,000.
- At each rating use the same synthetic mixed-opportunity decisions.
  Require the same availability and displayed RMS as E330, and compare
  effective sides, percentile, unsoftened and softened ratings with the
  full public contextual calculation, with zero tolerance. Exercise E330's
  own full parity mode at the endpoints and every 250th rating.
- At fixed boundary ratings test 0, 50 and 100 plus exact ties to the
  first, middle and last fitted RMS values and both neighboring Float64
  values when in range. Include perfect play, severe misses, fractional
  opportunity, a short review and a zero-opportunity control. Require
  supported and unsupported controls and at least one supported tie.
- Exercise the E337 developer interface with its hand-authored legal
  mechanics sequence, synthetic scores and the guarded calibration.
  Require exact quality, raw, softened and displayed estimates, percentile,
  effective side count and availability for both colors.
  No test-game evidence or actual-player claim follows from these controls.
- Fail on any numerical, eligibility or provenance mismatch. Compare the
  deterministic result and source/input digests across independent main and
  replay stages. Store only aggregates, hashes, receipts and benchmark
  samples in `research/runs/E339/`. Do not retain or ship the payload.

## Bounded cost study

Use one logical CPU and one Node process for scoring. Preserve the environment.
First record the 300,649-byte payload and level-9 raw DEFLATE and gzip sizes
against two-column JSON, with source model sizes separately. Do not call these
release ZIP sizes. Time offline packing separately. Measure a first dual-side
projection including in-memory Response, verification and decode, alternating
eligible dual-side projections using one decoded reference, and repeated
same-view projection. Use three excluded warmups and 25 retained samples per
case, in fixed rotating order. Keep all samples and report median, nearest-rank
p95 and maximum. No timer wraps the numerical oracle. No real review timing,
browser responsiveness, network or filesystem latency claim is intended.

Engineering targets for a later browser pilot are p95 below 100 ms for first
in-memory use, 16 ms for alternating dual-side use and 8 ms on repeat. Report
misses. Timing variation cannot relax the exact gates. Reassess the projection
after a 40-rating pilot. Stop above 15 minutes projected for the integer sweep
or 20 minutes in the calculation phase, and cap retained result files at
1 MiB per stage excluding code exports. Run stages serially. Do not count
timing differences as numerical differences.

## Commands after registration

Run the synthetic tests from the repository root.

```powershell
node --test --test-concurrency=1 research/experiments/E339-peer-parity/*.test.mjs
```

After freeze, use the separate source-only exports prepared by `replay.ps1`.
The script expects the existing guarded source snapshot or `E281_SOURCE`.

```powershell
$frozen = git rev-parse HEAD
& ./research/experiments/E339-peer-parity/replay.ps1 -Revision $frozen -Stage main
& ./research/experiments/E339-peer-parity/replay.ps1 -Revision $frozen -Stage replay
```

Check the matching deterministic hashes from both retained run records before
reporting parity. Both guarded stages and the reporting decision remain pending.
