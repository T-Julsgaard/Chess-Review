# E341 · A corrected mistake can still lower the displayed estimate

2027-01-01 · [Plan](plan.md) · [Results](test-results.json) · [Main](test.json) · [Replay](test-replay.json)

**RMS Peers did not improve visible response over E313.** It never
moved the wrong way but produced 45 fewer visible increases.
A separate issue affects the E315 single-game strength prediction.
After correcting one costly decision its displayed estimate **fell
105 times**. Keep this score out of single-game performance feedback.

## The same decision under seven methods

Among 7,201 natural July players below 2000, 6,966 had a qualifying
mistake in their first game and all had the required peer support.
Replace the evidence for the largest loss of at least 0.10 with the
first-choice evidence at that position. Use the larger of mover WDL
and calibrated expected loss. Hold every other root, game length,
board habits and account rating fixed. This is a scoring experiment.
A real alternative continuation could give entirely different results.

| Score | Raw decreases | Displayed increases | Displayed decreases | Ties | Ties from rounding | Median display change |
|---|---:|---:|---:|---:|---:|---:|
| Current SF19 Moves only | 0 | 6,752 | 0 | 214 | 214 | +100 |
| E284 style | 14 | 5,890 | 3 | 1,073 | 1,073 | +50 |
| E315 direct | 329 | 5,235 | 105 | 1,626 | 1,612 | +50 |
| Current SF19 Peers | 0 | 6,815 | 0 | 151 | 31 | +150 |
| E313 | 0 | 6,598 | 0 | 368 | 354 | +100 |
| June arithmetic | 0 | 6,585 | 0 | 381 | 367 | +100 |
| June RMS | 0 | 6,553 | 0 | 413 | 399 | +100 |

The paired difference in displayed increases was −0.65 percentage
points, 95% interval [−1.28, −0.03] from 5,000 fixed-mix player draws.
The three other primary checks passed. More movement need not mean
better judgments. This comparison cannot measure strength error.

## Why did RMS appear unchanged?

In 399 of 413 ties, the raw value changed inside a single display
step. In 14, quality itself did not change. There were no additional
ties attributable to percentile or downstream numeric conversion.
In 1,747 supported games with 40+ decisions there were 257 ties,
all from rounding. Among 1,418 supported games with 10–19 decisions
there were 24 ties. The differing mixes of mistakes matter.

Across the natural bands the RMS display increased in 109/118 below
800, 383/405 at 800–999, 2,340/2,479 at 1000–1399, 2,778/2,964 at
1400–1799 and 943/1,000 at 1800–1999. No band had an RMS decrease.
The 15 extra beginners appear only in the expanded diagnostic.

## Reproduction and follow-up

D001 D002 test preflight and guarded source checks passed. At
`e9b44b40` both runs took 650 seconds. They matched 255,827 focal
decisions, 68 full parity checks, all code, input and receipt hashes
and the entire output. Use the [committed export](replay.ps1) with
`-Task test` and the D026 caches. No additional engine search.

Next, isolate which E315 feature changes produced the unexpected
direction on June games. Do not select or refit from the July results.
