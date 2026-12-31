# E337 · Can an isolated developer view reproduce RMS Peers?

2026-12-31. Synthetic mechanics protocol. No promotion or live extension edits.

## Question and decision

Can an opt-in projection of a completed Stockfish 19 Lite review reproduce the
RMS column and its availability in [E330](../E330-peer-quality/quality.mjs)
without running Stockfish, loading a reference for ordinary reviews, changing
the saved analysis or using the E284 strength model?

This stage is solely an implementation check. Inputs are hand-authored legal
moves, fabricated engine observations, fabricated calibration parameters and
synthetic references generated in memory. Do not read game datasets, fitted
models, shipped calibration data, previous reviews or external resources.
No timings, package measurements or claims about players. Use one test worker.

## Locked behavior

- Admit complete standard-start SF19 Lite reviews with full current fixed-node
  evidence. Check each mover's ordered 1-based plies, decision eligibility,
  root and rating evidence correspondence and the two independent measurements.
  Use the public move quality and the best move's WDL expected points.
  Exclude forced moves. Reject missing or inconsistent evidence, variants,
  custom starts, mixed builds, wrong node budgets and stale candidates.
  Treat the completed review's validated legal counts and histories as inputs.
- Require an integer recorded rating from 1 to 5,000 and at least ten
  nonforced decisions for each side independently. Fractional PGN ratings
  are explicitly outside this experiment, even though E330 accepts continuous
  numerical queries. No substitution of the account rating or Moves only.
- Follow E330's weighted RMS of quality deficits exactly. Compute
  `x = min(bestExpected / 0.05, 1)` and `w = x²(3 − 2x)`. Apply the weight
  once to squared deficits. No estimate when all weights are zero. Preserve
  original row order, bandwidth 200, midpoint ties, regularization, E313
  softening, clipping and rounding on the 50-point grid.
- Match the intersection of support in the shipped SF19 context model, the
  previous E313 five pool and the 30,000-side reference. Every pool needs
  at least 20 effective sides. Preserve all duplicate observations in the
  reference. Encode only whole-number reference ratings, full-precision
  RMS and the E313 support bit for each possible account rating. No previous
  quality fields, identities or game records are required. No gzip dependency.
- Keep the interface developer-only, independent of the selected public
  rating method and of E284. A caller supplies the byte source and a trusted
  digest. Load only after an eligible explicit request. Share pending loads,
  validate size, digest, schema and contents, and expose an explicit retry.
  A late response can populate only the immutable reference. It must not
  render or write a stale game. Emit results for the current review only.

## Gates and negative controls

Require exact equality on all comparable synthetic observations. Compare
RMS quality, effective support, percentile and raw rating to E330 and the
public contextual formula. Compare availability and displayed results to the
E330 score with its own parity checks enabled. Cover both colors, one forced
reply, ties and adjacent Float64 values, repeated ratings, midpoint rounding,
caps, partial and zero opportunity, short games, and separately sparse
support in each pool. Exercise unsupported positions and corrupted evidence,
asynchronous navigation, malformed/oversized payloads, unavailable resources,
retry, warm reuse and a frozen state. Require zero changes to review inputs
and zero engine requests. Any mismatch blocks further use. No tolerance,
threshold tuning or fallback can turn a failure into a pass.

Development checks before the parent freezes the plan are provisional.
After freeze repeat from the repository root.

```sh
node --test --test-concurrency=1 research/experiments/E337-peer-runtime/*.test.mjs
```

## Separate follow-up only after review

If the mechanical gates pass, register a separate guarded **training-only**
parity study. Reconfirm permissions, role boundaries and provenance for every
contributing source under [DATA_POLICY](../../DATA_POLICY.md). Use the same
training preflight, shared guarded loader, eligibility receipts and verified
artifact bindings as E330, E313 and the shipped SF19 baseline before reading
any fitted bytes. Confirm E330 train/replay and E313 train/replay identities,
hashes, source order, whole-rating assumptions and all 5,000 support bits.
Compare an independent replay of the archived calculations against the
projection on eligible training controls only. Explicitly exclude confirmation
games, labels and adjustments to the frozen candidate. Keep artifacts inside
the research boundary. If a necessary input is not eligible, stop that stage.

Separately preregister performance and package checks on frozen code. Measure
resource transfer, parse and rank costs, UI blocking, warm reuse and both
browser packages against the unchanged baseline. No performance threshold
or release decision is inferred from this mechanical study.
