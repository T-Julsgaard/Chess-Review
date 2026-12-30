# Runner correction · 2026-12-30

The original main and export jobs at 1e1ee44d finished fitting and D004
validation but waited indefinitely for tactical worker exit. A transitive
panel dependency registers a persistent parent-port listener in worker
threads. Both processes were stopped after their CPU use plateaued and
before any D017 results were available. Their partial models and receipts
remain in train-1798670949244 and the first export's replay-1798670964008.

Use a separate worker entry point with the same verified parser, jobs and
audit. Close the message port after returning the rates. Require a synthetic
worker-exit regression, new output directories and identical fitted
parameter hashes to the first attempts. No change to splits, models, scoring,
gates or the original protocol.
