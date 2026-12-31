# E337 · Provisional synthetic mechanics checks

2026-12-31. [Protocol](plan.md). Both E339 committed exports repeated all 14 checks.
No production change or evidence about actual players.

The isolated [projection](runtime.mjs) uses completed SF19 Lite evidence.
It joins mover-relative public quality and WDL opportunity by ply, excludes
forced turns and checks both streams before computing a separate RMS peer
comparison. It does not replace the displayed accuracy or either rating
method. The raw comparison includes late zero-opportunity turns with zero
weight. The existing Preview warning and any eventual visibility rule need
a separate UI decision.

## Development checks

All 14 synthetic tests passed with one worker. The [parity checks](parity.test.mjs)
compare completed review outputs against E330’s independent compact-row route
and the public contextual formula. The [fault checks](runtime.test.mjs) cover
eligibility, state isolation and delivery of the reference. Reproduce from
the repository root.

```sh
node --test --test-concurrency=1 --test-reporter=dot research/experiments/E337-peer-runtime/*.test.mjs
```

- A [fabricated 28-ply review](synthetic.mjs) has 14 White and 13 Black
  decisions. Black’s only legal response on ply four is excluded. Synthetic
  parameters and observations were generated in memory. Tests also cover
  shorter prefixes, missing ratings, both rating modes, mate scores, a late
  collapse and a change to quality with WDL held fixed.
- The oracle checks require exact availability and exact agreement on
  supported results, including the unrounded rating, percentile, effective
  support and 50-point displayed estimate. All 5,000 prior support bits
  matched the synthetic earlier pool. Adjacent Float64 values, repeated
  observations and caps were retained. Insufficient support in any one
  of the three pools led to abstention.
- Current, Preview and Model test views requested no reference. The
  experimental view shared an in-flight load. The frozen review did not
  change and its projection started no worker. Corrupted, unavailable,
  interrupted and oversized streams failed in isolation. Retry recovered.
  Cancelling a stalled load released its stream and a late response from
  a cancelled load could not replace the successful retry.

## Interface and limits

The [codec](reference.mjs) defines a fixed 300,649-byte payload by construction.
It includes 24 header bytes, 30,000 whole-number ratings, 30,000 Float64 RMS
values and 625 bytes for the earlier pool's eligibility. Browser reads use
a bounded stream and a separately trusted SHA-256 digest. No gzip decoder
is needed. No packaged file was produced. Wire size, startup time, memory,
rendering and installed browser behavior remain unmeasured.

The lab expects a completed application review whose histories and legal move
counts have already been validated. It requires ordinary chess, whole-number
recorded ratings and complete protocol evidence. It does not replay a board
or independently prove that a saved record belongs to the advertised PGN.
The opt-in selector `peer-rms` exists only in this lab. A caller must supply
the reference loader and digest, refresh the active view and connect cancellation
or retry. The tests use no real data, fitted model or external request.

The [guarded follow-up](../E339-peer-parity/RESULT.md) verified the
trained reference and measured in-memory calculation time separately.
Browser and package behavior remain open. No promotion.
