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

## July verification · 2027-01-01

[Extraction](holdout.json) · [Replay](holdout-replay.json) · [Test](test.json) · [Test replay](test-replay.json) · [Results](test-results.json)

**The strict filter still failed on independent players.** The
threshold that blocked every further cut in June calibration made
36 reductions among 8,000 natural July histories. Of those, 26
improved raw error and ten made it worse, seven by at least 100.
Four lowered an already-low raw estimate. Five did so on the
display, including one case hidden in the raw comparison. That
is 5/36 affected changes and 5/8,000 natural players. Nineteen raw
cuts crossed from above to below the target, which need not make
the estimate worse.

| Band | Mean error before | After | Gain and 95% interval |
|---|---:|---:|---:|
| Below 800 | 390.2 | 383.3 | +6.95 [0.00, 15.75] |
| 800–999 | 287.1 | 283.0 | +4.10 [1.31, 7.37] |
| 1000–1399 | 168.5 | 168.0 | +0.52 [−0.01, 1.05] |
| 1400–1799 | 128.5 | 128.8 | −0.28 [−0.64, 0.00] |
| 1800–1999 | 228.5 | 228.7 | −0.18 [−0.53, 0.00] |
| Below 2000 | 170.8 | 170.4 | +0.40 [0.08, 0.72] |

First pregame Lichess blitz ratings, three games per person, E315
average as control, natural players only. The additional 15 beginners
enter the expanded safety audit and produced no further cuts. The
filter retained little of the E321 beginner gains. Zero calibration
mistakes cannot establish zero future risk, especially when setting
a threshold using those same calibration labels. Keep E315.

At `e9b44b40` two independent source reconstructions and feature
extractions agreed on 8,015 histories, 118 single-game fields and
17 tactical fields. They took 755 and 756 seconds. The paired test
runs at `7f72e823` took 39 and 41 seconds with identical receipt,
source, input and aggregate hashes. Use the same D001 D002 test
guard with the pinned snapshot, D026, E297 and E335 caches, then
[replay.ps1](replay.ps1) with `-Task holdout` and `-Task test`.
The [recurring-error comparison](../E344-persistent-errors/RESULT.md)
used the same frozen inputs. No production changes.
