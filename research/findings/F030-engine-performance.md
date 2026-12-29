# F030 · First-choice agreement depends on the reviewing engine

2026-12-29. [E285](../experiments/E285-engine-performance/RESULT.md)
and [E286](../experiments/E286-deeper-review/RESULT.md) reproduced.
[Switch engines in the offline comparison](../experiments/E286-deeper-review/comparison.html).

Across 24 scenarios per build, the shipped Moves only median for
legal first-choice play was 3100 when reviewed by the same Stockfish
build. Switching the reviewer put it at 2500 or 2550. The frozen
E284 human-strength predictor gave even lower medians. These engines
disagreed on roughly one third of first choices. Many differences
had small measured losses. The challenge has no true human Elo.

In controlled lists of ordinary human decisions, correcting one large
loss raised every raw Moves only estimate. Display rounding hid 16/484
SF19 and 11/484 SF18 increases. The SF19 contextual display was unchanged
in 8/484 cases. This does not reproduce a particular bot review.

A rule tolerating small differences recognized 9/24 and 13/24
cross-build scenarios. Selective 160,000-node checks raised this to
12/24 and 15/24, still below 18. All 80 severe control losses persisted.
There was no gain in descriptions on ordinary human games.

**Do not promote the label, extra searches or a bonus.** Prefer testing
a factual breakdown of decisions, with the reviewing build and budget,
first choices, close alternatives and the biggest disagreement.
Distinguish uncertainty about a single performance from recorded-rating
error. Use a fresh cohort to confirm any revised hypothesis.
