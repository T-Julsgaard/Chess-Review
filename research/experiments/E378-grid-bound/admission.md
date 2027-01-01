# E378 · Training-only reconstruction

This diagnostic concerns the 10,445 June training players used by
[E376](../E376-grid-coverage/plan.md). It cannot establish performance
on held-out players. See [the certificate protocol](plan.md).

## Evidence boundary

* Run D001 D002 training preflight and require E284 pinned permission.
  Bind the full committed source revision, original receipt, paired
  E376 records, their source and parent record fingerprints, D025
  registration and inventory, E325 feature extraction, and E315 and
  E321 train records. Compare prior aggregate files only by normalized
  byte hashes. Never use a previous evaluation statistic as input.
* Accept only four compressed inputs. The E325 features archive
  physically combines fit and calibration. Verify its compressed
  and decoded hashes and parse the container. Discard calibration
  objects by role **before** unpacking features, constructing inputs,
  producing forecasts or summarizing any values. The role filter
  test throws if any other excluded field is requested. Reject
  unknown roles. No game files, D025 test partition, raw engine
  scores, calibration models, E344 P, new searches or network.
* The other three inputs are E315's direct model, E321's history
  model and the frozen E376 grid models. Verify all corresponding
  digests. Reuse E376's [external forecast and exclusion
  proof](../E376-grid-coverage/admission.md) through its verified
  training digest and paired provenance. This study does not reopen
  the historical identity files. Independently reconstruct every
  training player's three direct outputs and raw plain H. Reject
  any direct mismatch, invalid sample, nonunit training weight,
  changed ordering or changed training digest. Check 10,000 general,
  76 additional below 800 and 369 additional at 800–999.
* Pass exactly `{B,H,y,sample}` in E376 order to the original grid
  learner. Require exact agreement for every threshold and action
  in both rules, including the original compressed model hash.
  Call `certificate(training,model)` only after these checks.
  Verify both input digests again after the certificate. No
  calibration forecasts, audit tables, refits using calibration,
  interval comparisons or selection on a held-out outcome.

## Replay

Freeze E376 evidence and all E378 scripts and protocol files before
measurement. Use the existing pinned E281 source in
`scratch/verify-d001-qJi4j5` or set `E281_SOURCE` to it. Run from
the repository root with the full frozen revision.

```powershell
$study = 'research/experiments/E378-grid-bound'
node --test --test-concurrency=1 "$study/admission.test.mjs" "$study/bound.test.mjs"
& "$study/replay.ps1" -Revision (git rev-parse HEAD)
```

The launcher runs main and replay sequentially in fresh committed
exports on one logical CPU. Each pass runs preflight, tests and
measurement, with 6 GiB Node heap and an elapsed-time check under
30 minutes per measurement. Retain less than 16 MiB per pass under
`research/runs/E378`. Require identical receipt and result bytes
and identical run records except stage, command and duration. Record
model and training proof digests, including a digest of the rebuilt
fit trace, without exporting any individual forecasts. Preserve
failures before revising the procedure.
