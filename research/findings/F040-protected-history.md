# F040 · A safeguard must prevent harm and retain useful corrections

2026-12-30 · [E296](../experiments/E296-protect-strength/RESULT.md)
· [Compare samples](../experiments/E296-protect-strength/report.html)
· [Previous finding](F039-recovery.md)

**Decision.** Reject both proposed strength corrections. Keep the
profile rating separate from the performance percentile. No change
to scoring in the extension.

Across 380 fresh three-game players the gradual rule lowered 70
already-low estimates on Stockfish 19 and 74 on Stockfish 18. It
also helped 184 players on each build. The new conservative rule
blocked all of these actions on both engines. With zero cuts there
is no evidence of safety when acting, and no gain below 800.

The previous rule reduced average error below 800 by roughly 92
points. It increased error by about four in the 200-player general
sample. At 1400–1799, 46 of 55 and 49 of 59 reductions started too
low. An average across oversampled beginners conceals those harms.

Only two of 600 separate calibration players started below 800.
Even the lowest board estimates spanned a wide range of actual
strengths. [Calibration diagnostic](../experiments/E296-protect-strength/diagnostic.json).
For future research, measure the value of more independent history
before additional engine searches. Use separate beginner development
data and a representative control. Evaluate who was already below
target, crossings, harm magnitude and lost beneficial changes.

For game performance, the recovery adjustment cleared none of the
four full comparisons. All adjusted intervals included zero. Both
percentiles move within players, even while profile ratings change
little. That alone cannot establish which game was better. A
[local kit](../experiments/E296-protect-strength/review.md) is ready
for 200 pairs in three orders. No independent review has occurred.
D016 is closed. No human or production claims.
