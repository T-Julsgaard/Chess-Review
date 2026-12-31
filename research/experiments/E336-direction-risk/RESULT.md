# E336 · Predicting unsafe downward corrections

2026-12-31 · [Plan](plan.md) · [Training](train.json) · [Replay](train-replay.json) · [Calibration](train-results.json)

**Retain E315.** The June rule avoided further cuts at calibration,
but made too few useful corrections. The rule and thresholds are
locked. The independent July check remains a diagnostic. Nothing
changes for users.

Train the danger score on all 10,000 general June histories and the
normalized benefit score on 4,241 with a visible candidate drop.
On the separate 2,317 calibration histories, 1,237 had a possible
displayed cut, 294 had positive predicted gain and 14 met the strict
risk threshold. Of these 14, none lowered an already-low or tied
estimate on either scale, but five overshot and increased absolute
error. A gap-only control at the same coverage had two unsafe cuts.
This is selection on calibration data. Zero observed unsafe cuts
here cannot establish the future risk.

Even with perfect hindsight on which accepted cuts would help,
the maximum improvement was 0 below 800 and 4.58 at 800–999.
Actual improvements were 0 and 4.2, compared with 197.4 and 135.6
for E321. Error increased 0.2 at 1000–1399. With the benefit score
alone, 81 of 294 cuts further lowered an already-low or tied estimate.
The unguarded E321 comparison lost 46.0 points at 1400–1799.
The amount of benefit and the risk of a further cut are separate
questions. A rule can fail either or both.

The June fit and calibration at `74dadbe4` matched in independent
runs (40.3 and 47.0 seconds). Both use D001 D002 training permission,
D025 June inputs and earlier frozen E315 and E321 predictions. Use
`node --max-old-space-size=6144 research/experiments/E336-direction-risk/study.mjs train main`
and `./research/experiments/E336-direction-risk/replay.ps1 -Task train`.
No August or July games enter fitting. Reconstruct and evaluate
the disjoint July test only after sealing both runs.
