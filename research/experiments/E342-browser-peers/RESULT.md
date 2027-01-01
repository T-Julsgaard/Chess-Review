# E342 · Browser Peers delivery study

**Pending source freeze and guarded runs.** No browser, fitted reference,
real timing or package measurement was used in the preliminary checks.

## Synthetic controls verified on 2027-01-01

All seven E342 tests passed on one logical CPU using Node 26.13.0.
The controls used fabricated peer rows, two authored E337 fixtures,
in-memory responses and an injected clock. Checks covered the source
allowlist, training record and digest mismatches, package contents, four
ineligible paths, a held response, cancellation, late completion, byte
corruption and explicit retries.

A separate in-memory bundle test resolved the generated startup script
and actual client modules against two simulated extension documents.
The ordinary document fetched its three setup files and requested no
developer modules or reference bytes across eight selections. The developer
document requested the reference 35 times across all controls and produced
the expected four displayed sides. The test uses Node module hooks and
mock browser APIs. Real browser loading, timing and packaging remain open.

## Pending verification

Use the [plan](plan.md) for the synthetic command and serial browser stages.
Keep the frozen revision fixed. Each stage prints its isolated directory.
Its `artifacts/` folder holds the following evidence.

- `run.json` identifies the stage, revision, receipt, input digests, code,
  browser, environment and output hashes.
- `results.json` covers the deterministic package delta, asset inventory,
  controls and four displayed sides. Match hashes between independent runs
  of each browser.
- `packages.json` records the separately checked archive hashes and sizes.
  ZIP timestamps can differ. The measurements concern a minimal harness.
- `observations.json` and `cost.json` preserve the browser replies, numerical
  differences and timing outcomes. Keep cold observations separate from
  warm distributions and report any benchmark misses or blocked launches.

Keep disposable assets, profiles and generated ZIPs local. A successful
trial can support a developer integration decision. User rating accuracy,
paint latency, full-extension package overhead and real review duration
remain separate questions.
