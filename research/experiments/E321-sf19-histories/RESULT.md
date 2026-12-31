# E321 · Three games helped beginners and hurt intermediates

2026-12-31 · [Offline comparison](report.html) · [Plan](plan.md) · [Scoring rules](rules.md) · [Data and resume instructions](../../datasets/D024-history-calibration/README.md)

**Keep the current release unchanged.** Training directly on three
games roughly halved beginner error relative to the earlier SF19
research model. It also made errors larger by 19 points at 1000–1399
and 51 at 1400–1799. A new beginner alert proved unreliable. The extra
tactical features did little to distinguish players beyond the existing
move evidence. Neither the full replacement nor the selective caps
passed the safety checks.

## Same players, same games, same engine

The target is the player's recorded Lichess blitz rating before game one.
The three games are observed retrospectively. Rating is noisy and does
not measure how impressive a particular performance was. All estimates
in this table use Stockfish 19 Lite. “Shipped” averages the three
per-game SF19 Moves only scores. E315 averages the earlier direct
research estimates. Neither is a measurement of a switch from 18 to 19.
These are offline history estimates. This experiment changed neither
Peers nor accuracy, and did not retrain Stockfish itself.

Mean absolute errors in points. Lower is better. The final column is
the improvement of history with tactics over E315 with descriptive
95% paired player intervals. Positive values mean less error.

| Starting rating | Scored players | Shipped | E315 | History | History + tactics | Improvement |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| General, weighted | 794 | 215.3 | 181.7 | 188.6 | 187.9 | −6.2 [−14.1, 1.7] |
| Below 800, expanded | 112 | 464.7 | 400.3 | 195.3 | 192.8 | 207.4 [193.6, 221.1] |
| Below 800, general only | 29 | 457.5 | 413.7 | 190.1 | 189.0 | 224.7 [200.3, 249.7] |
| 800–999 | 165 | 410.0 | 283.6 | 141.4 | 142.2 | 141.4 [125.1, 157.8] |
| 1000–1399 | 250 | 270.5 | 159.1 | 179.5 | 178.2 | −19.1 [−34.6, −3.7] |
| 1400–1799 | 200 | 157.6 | 142.6 | 195.3 | 193.5 | −50.9 [−64.4, −37.6] |
| 1800–2499 | 150 | 231.7 | 259.3 | 190.9 | 192.8 | 66.6 [53.7, 79.4] |

The new model beat the shipped SF19 average by 27.4 points overall
[14.1, 41.2], yet raised 1400–1799 error by 35.9 [11.5, 60.1] even
against that weaker overall baseline. Against E315 it reduced errors
by 51.8% below 800 and 49.9% at 800–999. Beginners were still
overestimated on average by 191 and 106 points. Lowering the average
bias at 1000–1399 from +125 to +29 concealed worse absolute errors.

### Which part helped?

We trained two matching controls on individual games from the exact
same players with the same starting labels, then averaged. This
separates the training recipe from the change in training population.
All fits use 2,184 histories with 6,552 focal games. The fitted sample
includes 683 below 1000, of whom 412 came from D022 supplements.
E315 used different training rows including opponents. The comparison
to E315 alone cannot isolate the effect of adding beginners.

| Starting rating | Matched average with tactics | History with tactics | Improvement [95%] | Gain from adding tactics to history [95%] |
| --- | ---: | ---: | ---: | ---: |
| General | 194.5 | 187.9 | 6.6 [−0.5, 13.6] | 0.7 [−2.8, 4.1] |
| Below 800, expanded | 287.2 | 192.8 | 94.4 [81.9, 106.7] | 2.4 [−4.5, 9.3] |
| 800–999 | 185.7 | 142.2 | 43.5 [29.2, 58.1] | −0.9 [−7.0, 5.3] |
| 1000–1399 | 135.9 | 178.2 | −42.3 [−53.3, −31.7] | 1.3 [−4.1, 6.7] |
| 1400–1799 | 179.4 | 193.5 | −14.1 [−27.4, −0.7] | 1.8 [−4.1, 7.8] |
| 1800–2499 | 281.8 | 192.8 | 89.1 [76.0, 101.8] | −1.8 [−8.3, 4.7] |

The plain history also beat the plain matched average by 95.9 and
46.9 points in the two beginner bands. Adding the 51 tactical summary
features produced no clear gain in any band. Prefer the simpler
128-feature history as the next experimental starting point.

[Recurring mistakes](mistakes.md) were informative in isolation.
At least two games had an avoidable material exposure in 26.8% of the
expanded below-800 group, 20.6% at 800–999, 14.0% at 1000–1399,
5.5% at 1400–1799 and 6.7% above. The corresponding natural below-800
value was 20.7% (6 of 29). A broader adverse pattern recurred in
39.3%, 29.7%, 24.0%, 10.0% and 9.3%. These patterns miss many
beginners and also occur in intermediate play. The detector excludes
captures that permit mate in one after a pretraining synthetic
correction. Longer combinations and deliberate sacrifices can fool it.
No independent human judgments were collected.

## Downward corrections and beginner alerts

Among the 794 scored general players, 477 raw estimates moved closer
than E315 and 317 farther away, including 132 worse by at least 100.
After weighting back to the full rating mix the split was almost
exactly even. There were **149 further cuts among 343 estimates
already at or below target**, including 47 at 1000–1399 and 78 at
1400–1799. The corresponding displayed count was 135 of 364 after
rounding both reference and estimate to 50. Weighted further cuts
affected an estimated 26.1% of all general histories before rounding
and 22.8% after. In the expanded below-800 group all 112 improved
but none started at or below target. That subgroup cannot demonstrate
the protection we need.

Two classifiers used history features and separate calibration. The
below-800 probability exceeded the below-1000 probability in 41 of
877 predictions before pooling and zero afterward.

| Event and cutoff | True / false alerts sampled | Weighted precision | Recall in general | Effective alerts |
| --- | ---: | ---: | ---: | ---: |
| Below 800 at 50% | 0 / 0 | Undefined | 0% | 0 |
| Below 800 at 20% | 3 / 1 | 75.0% | 10.3% | 4.0 |
| Below 1000 at 50% | 24 / 5 | 31.0% | 12.4% | 9.3 |
| Below 1000 at 20% | 53 / 14 | 28.2% | 27.3% | 24.9 |

**Why 24 correct and five incorrect yield only 31% precision.**
Every beginner was scored. The four false alerts at 1000–1399 each
represent 2,270 / 250 histories and the one at 1400–1799 represents
3,440 / 200. That adds up to an estimated 53.52 false alerts alongside
24 true alerts. Unweighted precision would be misleading. The
1000–1399 false positive rate alone was 4 / 250 or 1.6%, above the
1% limit. No rule came close to 100 effective alerts. The 20% cutoff
is diagnostic only. At 50% the below-800 model also missed all 83
supplemental cases. The under-1000 model found 31 of 112 in the
expanded lowest group. These are different events.

Both caps together reduced beginner error only to 379.1 and 277.1
points. General error rose to 182.1. Two already-low raw estimates
and four already-low displayed estimates fell further. Recalibrating
all point models separately also failed to protect the gains. The
recalibrated E315 average had general error 166.9 versus 171.8 for
the recalibrated tactical history, whose below-800 error rose to
365.7. Neither procedure solves the trade-off.

## Scope, evidence and next step

[Train](train.json) · [Replay](train-replay.json) · [Training counts](train-results.json) · [Test](test.json) · [Replay](test-replay.json) · [Aggregate results](test-results.json)

The fresh July sample has 8,000 general histories on each side of the
calibration/test split. Score all below 1000 and a random hash sample
in each higher band. This gives **806 calibration and 794 general test
players actually scored**, with effective general test size 585.7.
The separate 83-player test supplement never informs overall rates.
The calibration half had 30 below 800 and 176 at 800–999, the general
test half had 29 and 165. Below 800 misses the natural support
requirement in both halves. Close matches, repeated activity, earlier
account exclusions, a single July window, and sampling in higher
bands all limit transfer. No inference to bots or engine-perfect games.
The 5,000 resamples hold band proportions fixed. They do not measure
all uncertainty in prevalence, months or training. Differences are
computed before rounding. Secondary contrasts are exploratory.

The acquisition was pinned at `1dbb095a`, design at `411e8a13`,
registration at `4120d4c2`, scoring rules and code at `8460b8ec`,
scores at `5b85f90e` and reproduced models at `33177247`. The two
registration runs matched. Training took 438 and 444 seconds and
produced identical model bytes. Test runs took 142 and 146 seconds
and produced identical outputs. D001 D002 admission passed for all
three purposes. All 502 targeted checks passed including 24 E321 tests.
Source verification, both engine bundles and 196 offline report checks
passed. [Recovery safeguards](../../../docs/benchmarks/2026-12-30-engine-retirement/RECOVERY-LIFECYCLE.md)
were tested separately in Chrome and Firefox. No changes were applied
to the extension.

For replay, restore the pinned E281 source, E297 roster and frames,
and E321 frames as in [D024](../../datasets/D024-history-calibration/README.md).
Use committed exports in the existing checkout. Keep HEAD fixed during
each numerical run. Compare the hashes in run.json to retained results.
The last command checks only saved evidence and the offline view.

```powershell
$study = 'research/experiments/E321-sf19-histories'
& "./$study/replay.ps1" -Task train
& "./$study/replay.ps1" -Task test
node "$study/verify-report.mjs"
```

**Next experiment.** Test whether the high proportion of beginners in
training shifted the middle of the scale. Hold players, features and
training recipe fixed, varying only the weight of the supplements.
Compare against a separately recalibrated E315 average and a model
trained to predict its residuals using out-of-fold predictions. Pick
the weight on development data with explicit limits on intermediate
error and further cuts. If no candidate passes, preserve the current
estimate. Reserve fresh accounts for confirmation. D024 is now
exposed. Keep independent performance review separate.
