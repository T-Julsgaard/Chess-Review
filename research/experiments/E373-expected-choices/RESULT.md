# E373 · Missing a likely choice adds little about strength

2027-01-01 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Fits](models.json.gz)

**Keep the E315 three-game baseline B.** The extra feature increased
average error below 2000 by 0.38 points against an otherwise identical
model, with a paired interval spanning zero. At 800–999 the increase
was 1.88 [0.32, 3.36]. Compared with B the full adjustment retained
large beginner gains, but both intermediate bands lost on both
scales. The new feature cannot take credit for the beginner gains.

## What mistakes revealed

Use a frozen model of intermediate choices to calculate the probability
of the unrestricted SF19 Lite recommendation before evaluating the
actual choice. Pair contested decisions within one player's game
and phase, omitting equal probabilities. Compare the rate of losses
of at least 0.10 expected points on the decision with the more
likely recommendation against the less likely one. Average supported
phases per game, games per player, then players by design weight.

| Starting rating | Players | More likely | Less likely | Difference in percentage points |
| --- | ---: | ---: | ---: | ---: |
| Below 800 | 45 | 26.94% | 34.59% | −7.66 [−12.38, −2.73] |
| 800–999 | 322 | 25.32% | 30.98% | −5.66 [−7.19, −4.15] |
| 1000–1399 | 750 | 23.12% | 28.28% | −5.16 [−6.07, −4.26] |
| 1400–1799 | 750 | 19.53% | 25.04% | −5.52 [−6.31, −4.72] |

Every calibration player had support. When a recommendation was
more likely, mistakes were less frequent in each band. All four
comparisons between beginner and intermediate differences included
zero in their paired limits. These probabilities come from a model.
A choice that looks likely under the model need not be easy to find.

## Can this safely change a rating?

Mean absolute errors against the first pregame rating. Matched
includes the counts and marginal summaries. Joint adds one feature
for the within-phase association between probability and loss.
Both use the same E344 partial adjustment. Gains compare joint to
matched. The display columns compare joint with B. A further cut
lowers an estimate already low or tied on that scale.

| Group | B | Matched | Joint | Gain over matched | Display B → joint | Further cuts / visible cuts |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Below 800 | 395.32 | 271.86 | 272.18 | −0.32 [−4.67, 3.92] | 393.00 → 269.44 | 0 / 41 |
| 800–999 | 294.61 | 215.86 | 217.75 | −1.88 [−3.36, −0.32] | 294.76 → 217.30 | 5 / 256 |
| 1000–1399 | 161.07 | 163.50 | 163.55 | −0.05 [−1.05, 0.90] | 162.09 → 163.68 | 92 / 334 |
| 1400–1799 | 138.50 | 150.50 | 151.24 | −0.74 [−1.54, 0.05] | 138.73 → 151.86 | 92 / 97 |
| Below 2000 | 169.07 | 160.03 | 160.41 | −0.38 [−0.90, 0.15] | 169.67 → 160.91 | 193 / 732 |

Below 2000 joint gained 0.74 over E344 and lost 0.09 to E346.
Of 838 raw reductions 205 lowered an estimate already low or tied.
The two middle bands accounted for 184 of 193 such displayed changes.
No point adjustment is selected. Limits are descriptive 95% player
resamples, conditional on fitted models and previously explored June
data. They omit the uncertainty of refitting and prior selection.

## Verification

Two one-CPU exports at `04d8d996` took 800.10 and 859.99 seconds.
Both reproduced 1,233,867 nonforced decisions and 36,905,275 legal
options across 10,445 training and 2,317 calibration histories,
the original E346 observations and tables, model bytes (`0044df34`)
and aggregate (`115ff31f`). A separate import check initially
supplied a filename missing its gzip suffix. The verifier rejected
the decoded hash. With the full filename it verified compressed
and uncompressed bytes without changing either export. All eight
synthetic tests passed. No searches, additional games or changes to
the extension.
