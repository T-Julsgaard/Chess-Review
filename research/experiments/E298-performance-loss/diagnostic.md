# E298 · Post-result diagnostic, 2026-12-30

Primary evaluation and report frozen at `989744d9`. Preserve the
reported zero flat counts. They were uninformative by construction.
The `flat` diagnostic required a gap of at least 300 centipawns
after clipping to ±800, plus control loss at most 0.02. On
[the calibrated curve](../../../lib/public-scoring.js) the derivative
is symmetric and declines with absolute evaluation. Among such gaps
the smallest expected-points decrease occurs at 800 to 500 or
−500 to −800. Using the fixed slope gives about 0.10247. Extending
beyond the interval or using a mate endpoint can only increase
that minimum for a qualifying pair. Even with zero WDL loss, half
of this value already exceeds 0.02.

The same threshold can be meaningful on the engine WDL component
alone. Count WDL-only losses of zero and ≤0.02 among the same
moves and cross-check membership across engines. Verify the
mathematical floor, decision counts and primary heavy counts for
both builds. Descriptive only. No candidate, ranking, primary
metric or gate changes. Use D017 development observations only
and replay in a clean export.
