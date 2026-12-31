# E339 · Synthetic checks only

**Pending frozen-reference main run and replay.** No fitted reference,
deployed calibration, game record or engine was opened in the synthetic tests.
No package-size saving or latency has been measured on the fitted reference.

## Verified before freeze

The five E339 tests passed together with the 14 E337 controls using one
logical CPU. Run from the repository root with Node.

```powershell
node --test --test-concurrency=1 'research/experiments/E337-peer-runtime/*.test.mjs' 'research/experiments/E339-peer-parity/*.test.mjs'
```

- The source-only export covers the static imports. Historical dependency
  lists cannot trigger reads of unrelated evaluations.
- Forged provenance, incompatible inputs, bad compressed size or hashes and
  a single flipped RMS bit all trip the corresponding checks on fabricated
  records. The compressed fixture uses an injected verifier.
- A generated 30,000-row reference passes the four-rating pilot, boundary
  queries and four side projections from the authored E337 sequence. The
  same fixture fails with a deliberately incorrect prior-support lookup.
- An injected clock checks warmup exclusion, sample counts, percentile
  indexing and stop conditions. It yields no performance evidence.

## Before reporting fitted parity

Use the [plan](plan.md) commands with the same frozen revision for both
stages. Keep the two separate export paths printed by the launcher.
Each export contains `research/runs/E339/<stage>-<timestamp>/`. Match the
run records on revision, code, input hashes, receipts, fitting provenance
and result digest. Verify both `results.json` byte hashes against the run
records. Report available and unsupported counts separately. Keep the
timing samples and target outcomes from both runs separate. Timing noise
cannot excuse any discrepancy in deterministic results.

Even a clean replay would establish fidelity on the specified inputs only.
The study cannot establish player accuracy, browser responsiveness, release
package size or suitability for standard games outside the training domain.
