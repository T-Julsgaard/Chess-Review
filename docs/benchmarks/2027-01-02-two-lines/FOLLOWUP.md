# Exploratory follow-up, 2027-01-02

The first 15 complete games showed frequent incomplete node results, and
the single-budget policies missed the speed target. Keep the primary
experiment intact. Two supplementary comparisons use the same positions.

1. Reuse the node observations to price trying 20k, then 40k, then 80k
   until valid, with a final depth 16 retry if needed. Send Great checks
   directly to depth 16. This is post hoc and charges each cold attempt.
2. Run cold depth 12, 14 and 16 alternatives. Reuse the frozen primary
   scores and verify repeated depth 16 line identity. Measure elapsed
   second-pass time on each full game with four workers, rotating depth
   order across games. Compare Great, panel agreement and the original
   thresholds. For targeted protection, estimate cost using individual
   search times. Keep all measurements separate from the ten-worker
   collection. Allow roughly 3–6 minutes and under 25 MB extra locally.

The pilot used four workers on ten roots. The original full collection
uses ten workers and one checkpoint per game. Its pilot-based cost estimate
was roughly 10–20 minutes and under 25 MB. This is a local engineering
benchmark with previously used inputs, not an independent validation.
