# Runner correction · 2026-12-31

The frozen runner at 4c457ac3 still invoked E311's validation routine
without importing it and had left the SF18 comparison map empty. Static
inspection caught this before any outcome checks. The main run terminated
with a ReferenceError after fitting, before D017 scoring or aggregate results.

Populate both D004 validation maps with the registered, hash-verified files
using the same game ordering and digest checks as E311. Assert that the
decision counts equal the independently recorded totals. Call the planned
laterOutcomes routine and retain the original 130-display anchor. No
changes to models, eligibility, metrics, thresholds or stopping criteria.
Retain the partial fits, verify identical hashes and repeat from scratch.
