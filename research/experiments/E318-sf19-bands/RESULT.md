# E318 · Can SF19 evidence distinguish rating bands?

2026-12-31 · [Interactive comparison](report.html) · [Plan](plan.md) · [Scoring rules](rules.md) · [Repeat diagnostic](history.md)

**Reject automatic rating cuts and the confidence display.** Extra
beginner training helped the raw classifier find more low-rated players.
It also produced too many false signals in ordinary games. Calibration
reduced false alerts by rarely predicting a beginner. It failed to
improve on the earlier sequence model's overall band accuracy.

## What we trained

This is a downstream rating model. Stockfish 19 Lite supplies the
best and played move evidence. Its chess search and neural network
are unchanged. We asked whether four directly trained classification
questions — below 800, 1000, 1400 and 1800 — can recover distinctions
that the [E315 sequence estimator](../E315-moves-recognition/RESULT.md)
and [E317 correction](../E317-beginner-intervals/RESULT.md) missed.
The target is the player's recorded Lichess blitz rating before the
game. It is an imperfect reference for strength and cannot establish
the quality of this particular performance.

The new [D023 dataset](../../datasets/D023-sf19-bands/README.md)
contains 3,591 games and 7,182 distinct accounts, all outside prior
samples. By accepting a single game we enrolled players the triplet
study could not use. The extra below-800 quota filled 541 of 1,350.
No account appears on both sides of any data split. Use the 1,200
unstratified test games for overall accuracy and precision. The five
true-band groups include the extra cases and overlap that sample.
The test includes 1,756 games overall. These are close matches in
rated standard blitz, excluding bots, from an archive already used
to select other cohorts. Neither the class mix nor estimates of
performance on this site establish behavior on Chess.com or for
games against engines.

[Training summary](train-results.json). Both fits started with the
10,632 side observations from E315's D017 development folds 0–3.
Separate games can share a training player. The expanded fit added
835 previously unseen players with one game each. The number of
below-800 examples rose from 264 to 589 and 800–999 examples from
1,208 to 1,718. No extra cases entered probability calibration.
Just two of the 1,000 general calibration players were below 800
and 17 were at 800–999. This severely limits confidence in the
estimated probabilities at the lower end.

The [classifiers](model.mjs) use the same clock-free SF19 features
as E315. Neither the player's nor the opponent's account rating,
identity, result or group assignment enters the model at inference.
The four threshold scores must be nondecreasing. Adjacent crossing
scores are pooled before deriving five band masses. Raw scores
reflect the deliberately enlarged beginner sample. Each variant
gets its own monotone logistic recalibration using the same 1,000
separate general players. We compare with and without extra fitting
games. The difference combines training size and composition. It
does not isolate the effect of added games alone.

## Held-out predictions

[Full test](test-results.json) · [Evaluation code](metrics.mjs)

### Which band was most likely?

In the 1,200 general games, there were 2 players below 800, 19 at
800–999, 327 at 1000–1399, 529 at 1400–1799 and 323 at 1800–2499.
An exact hit matches the recorded band. Shipped and E315 use a rating
rounded to 50. Classifiers choose the largest of the five masses.
Brier error averages squared probability error over four thresholds.
Smaller is better. The point rules have no probability output.

| General test | Exact hits | Accuracy | Mean Brier error | Five-band log loss |
| --- | ---: | ---: | ---: | ---: |
| Always use calibration frequencies | 529 | 44.1% | .10577 | 1.150 |
| Shipped SF19 Moves only | 545 | 45.4% | — | — |
| E315 sequence | 632 | 52.7% | — | — |
| Original fit, raw | 594 | 49.5% | .09416 | 1.169 |
| Extra beginners, raw | 573 | 47.8% | .10072 | 1.317 |
| Original fit, calibrated | 627 | 52.3% | .08514 | .995 |
| Extra beginners, calibrated | 629 | 52.4% | .08553 | 1.023 |

Adding beginner cases produced just two more correct calibrated
band choices and slightly **worse** probability errors. The two
calibrated models were close to E315. There is no evidence here
of a meaningful overall improvement over it.

### What did the beginner cases teach us?

The expanded calibrated model chose below 800 as the most likely band on 19 of
218 true beginners, up from 7 before enrichment. It chose 800–999
on only 5 of 359 actual 800–999 players, down from 12. Discrimination
between neighboring groups remained limited. The probability of
ranking the lower-rated member higher for the relevant alert, with
half credit for ties, rose from 72.2% to 74.1% across below-800
versus 800–999 and from 66.5% to 67.2% across 800–999 versus 1000–1399.
These are descriptive adjacent-group ROC areas. They do not measure
the reliability of a claim about a single person.

At the fixed 65% confidence cutoff, the primary rule displayed a
band for 164 of 1,200 general players. It got 105 right (64.0%,
95% Wilson interval 56.4–71.0%). Among actual below-800 players,
only 3 of 28 displayed predictions were correct. At 800–999 the
count was **zero of 21**. We cannot recommend this confidence rule.

## Reliability and consequences of a wrong alert

A threshold alert is a different decision from picking the largest
individual band. For example, an under-1000 alert sums both beginner
bands. Sensitivity uses all 218 or 577 eligible test cases including
supplements. Correct alerts and precision use only the general group.
Do not infer precision from the extra beginners.

| Method | Found below 800 | Correct / all general alerts below 800 | Found below 1000 | Correct / all general alerts below 1000 |
| --- | ---: | ---: | ---: | ---: |
| Shipped SF19 display | 28 / 218 | 0 / 15 | 111 / 577 | 3 / 40 |
| E315 display | 0 / 218 | 0 / 0 | 106 / 577 | 3 / 16 |
| Original fit, raw | 7 / 218 | 0 / 0 | 187 / 577 | 8 / 51 |
| Extra beginners, raw | 31 / 218 | 0 / 3 | 268 / 577 | 10 / 91 |
| Original fit, calibrated | 1 / 218 | 0 / 0 | 36 / 577 | 2 / 3 |
| Extra beginners, calibrated | 12 / 218 | 0 / 0 | 42 / 577 | 1 / 2 |

Zero alerts leave precision undefined. Expanded calibrated sensitivity
was 5.5% [3.2%, 9.4%] below 800 and 7.3% [5.4%, 9.7%] below 1000.
Only eight of the 359 players at 800–999 triggered the second alert.
The raw version found 46.4% below 1000 but mislabeled 16.2% of
1000–1399 and 4.9% of 1400–1799. The calibrated rule reduced those
rates to 0.3% and zero. At a diagnostic 20% cutoff it found 21.1%
below 1000 but only five of 22 general alerts were correct and 4.3%
of 1000–1399 players were flagged.

The predeclared alert cutoff is 50%. The [interactive view](report.html)
also shows the full diagnostic grid without retuning. We need 30
general alerts with at least half correct, recall of at least one
fifth, and no more than 1% of each intermediate group incorrectly
flagged. With fewer than 15 general positives, even a perfect rule
cannot meet the first two requirements together. Lack of support
and measured errors are separate limitations.

### What if an alert capped the E315 estimate?

The research-only cap is 750 on a below-800 alert and otherwise
950 on a below-1000 alert. Lower estimates stay unchanged. These are
mean absolute errors in points.

| Starting band | Players | Shipped SF19 | E315 | Raw cap | Calibrated cap |
| --- | ---: | ---: | ---: | ---: | ---: |
| General | 1,200 | 277.0 | 216.3 | 222.4 | 216.3 |
| Below 800 | 218 | 480.0 | 383.5 | 322.2 | 375.8 |
| 800–999 | 359 | 444.1 | 308.4 | 283.0 | 308.6 |
| 1000–1399 | 327 | 314.0 | 188.2 | 203.9 | 188.2 |
| 1400–1799 | 529 | 238.4 | 179.2 | 184.2 | 179.2 |
| 1800–2499 | 323 | 288.8 | 297.7 | 299.0 | 297.7 |

The raw cap helped 11 and hurt 70 in general. It lowered 66
already-low estimates further. General MAE rose 6.1 [4.2, 8.1]
points against E315. The calibrated cap changed no general estimate.
On the targeted sample it helped 15 below 800, reducing that band's
MAE by 7.7 [3.3, 13.0] points. It hurt one 800–999 player, lowering
an estimate that was already tied or low on the rounded comparison.
Paired 95% intervals are descriptive bootstrap intervals with 20,000
player draws. E315's weakness above 1800 also remains.

## Does repetition help? What about exceptional games?

[Earlier panel results](history-results.json) · [Replay code](history.mjs)

This separate check reused 5,160 eligible D018 games across 1,720
players. Models and cutoffs stayed frozen. D018 is disjoint from
training but has been examined before. The target stays fixed at
the rating before game one. We averaged unrounded outputs over
three games before applying any cap. Average probabilities are a
diagnostic and have no separate three-game calibration.

| On the 1,200 general histories | First game | Three games |
| --- | ---: | ---: |
| Shipped SF19 exact band | 41.2% | 51.2% |
| E315 exact band | 52.3% | 59.2% |
| Extra beginners, calibrated exact band | 48.3% | 54.3% |
| Correct among predictions above the confidence cutoff | 119 / 157 | 51 / 57 |
| Below-1000 ranking, general ROC area | .858 | .926 |
| Correct / all below-1000 alerts | 4 / 4 | 1 / 1 |

Averaging improved how the model ordered players. It also drew
estimates toward the center. Only **one of 1,200** general players
was flagged below 1000 after three games. Across the 346 actual
beginners including supplements, the model detected just 1.2%.
None of the 147 below 800 was flagged below 800. The calibrated cap
changed no three-game estimate. Of the 57 high-confidence general
predictions, 51 were correct. Among all beginner cases, only six
were shown and all six were incorrectly placed at 1000–1399.

A diagnostic 20% under-1000 cutoff after three games had 10 correct
alerts of 18 in general, 23.4% sensitivity with supplements, 15.6%
at 800–999 and 1.5% false positives at 1000–1399. That misses the
minimum support, second beginner band and intermediate checks.
Do not select a new threshold from these results.

**Performance is a separate task.** Repeating E315's paired
single-game checks on 102 general exceptional capture-gap pairs,
the calibrated cap tied E315 at 72.5%, behind shipped Moves only
at 78.9%. Current SF19 Peers scored 66.7%, smaller swings 69.1%
and the peer percentile 70.6%. On 147 mate-opportunity pairs the
cap scored 65.3% versus 65.6% for E315. The peer percentile dropped
from 72.8% to 59.0% on 39 matched-result comparisons. These use
automatic tactical signals and half credit for ties. The unchanged
methods reproduced E316 exactly. No new Peers parameters were fitted.

The [six-game study](../E319-history-confidence/RESULT.md) used
board features only. Its general error fell from 237.6 after one
game to 187.8 at six. Only 4 of 57 players below 800 were within
200 points at six games. Its confidence rule never triggered.
The [terminal draw study](../E320-terminal-draw/RESULT.md) found
no displayed changes on 10,320 sides. No independent human review
was collected. The [local blind kit](../../../docs/benchmarks/2026-12-30-engine-retirement/BLIND.md)
is still pending.

## Verification and next action

[Train](train.json) · [Replay](train-replay.json) · [Test](test.json) · [Replay](test-replay.json) · [History](history.json) · [Replay](history-replay.json)

Selection was frozen at `e68dbd57`, sources and scoring rules at
`4719b160`, the classifier implementation at `035c4ae2`, observations
at `3d8fa7f6` and matching fits at `daa7f540`. New observations took
about 20.5 minutes to collect. Main and clean runs took 463 / 463
seconds to train, 107 / 107 seconds to evaluate on D023 and 191 / 192
seconds for D018. D001 and D002 preflight passed for each required
purpose. Both training files were byte-identical. Each pair of
aggregate outputs matched exactly. The report checker verifies 144
offline combinations and arithmetic. All 478 targeted regression
tests passed. The existing main checkout used committed Git exports
for independent verification. No extension changes.

Use the same pinned approved E281 source and E297 exclusion cache.
Registration, cache restoration and pause/resume are documented in
[D023](../../datasets/D023-sf19-bands/README.md). Training requires
the verified E297 and E317 frames, testing E317, history E299.
The scripts use a separate export of committed files and perform
the applicable D001 D002 preflight. Keep HEAD fixed during each run.
The last command checks the reports without accessing game records.

```powershell
$study = 'research/experiments/E318-sf19-bands'
& "./$study/replay.ps1" -Task train
& "./$study/replay.ps1" -Task test
& "./$study/replay.ps1" -Task history
node "$study/verify-report.mjs"
```

**Next experiment.** Test a model trained on whole three-game histories
with separate calibration at that length. Compare it to simple averaging.
Keep the earlier sequence model as the reference. Collect enough
unstratified beginner examples for precision, with a predeclared count
based on desired uncertainty, and reserve an independent evaluation.
An enriched sample is useful for learning differences and measuring
sensitivity. By itself it cannot show how often an alert will be correct
in the real population. Keep performance research separate.
