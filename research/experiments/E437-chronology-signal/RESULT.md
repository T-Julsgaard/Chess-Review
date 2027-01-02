# E437 · Real game order failed to beat shuffled controls

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Receipt](train-receipt.json)

**Do not advance the chronology features.** Among 10,000 general June
histories, adding the sequence of three scores helped 445 displayed
estimates and worsened 476. The rest were tied in absolute error.
83 of 99 shuffled refits matched or beat the true sequence on
displayed error and 73 did so on raw error. Do not select one of
the shuffled fits.

## Does chronology add predictive information?

[E436](../E436-game-consistency/RESULT.md) allowed higher theoretical
gains when the individual forecasts stayed in chronological order.
That calculation gave each person an ideal answer when the scores
distinguished them. Here a fitted rule must earn the improvement on
players excluded from training. Hold the unordered scores and H fixed,
add six sequence features and compare mean absolute errors against
the third pregame rating. Positive gains favor chronological inputs.

| Target band | Players | Unordered display error | Chronological | Gain [95% limits] | Raw gain |
|---|---:|---:|---:|---:|---:|
| Below 800 | 63 | 336.87 | 337.67 | −0.79 [−2.38, 0.00] | +0.65 |
| 800–999 | 363 | 244.39 | 245.56 | −1.16 [−2.74, 0.39] | −0.63 |
| 1000–1399 | 2,902 | 183.78 | 183.88 | −0.10 [−0.60, 0.40] | −0.19 |
| 1400–1799 | 4,118 | 140.42 | 140.29 | +0.13 [−0.33, 0.59] | +0.06 |
| 1800–1999 | 1,496 | 169.26 | 169.27 | −0.01 [−0.76, 0.73] | −0.16 |
| 2000–2499 | 1,058 | 232.67 | 233.90 | −1.23 [−2.12, −0.36] | −0.13 |
| Overall | 10,000 | 172.09 | 172.24 | −0.15 [−0.45, 0.13] | −0.08 |

The raw overall interval was −0.188 to +0.021. Median gains under
shuffling were −0.055 displayed and −0.052 raw. The negative control
refits and paired player resampling answer different questions.
The intervals condition on fitted predictions and do not adjust
for multiple subgroup comparisons. The below-800 group remains
below the minimum support of 100.

Refitting against the rating before game one gave a similar overall
display change of −0.116 [−0.393, +0.155] and a raw change of
−0.063 [−0.158, +0.032]. Both targets share players. Other types
of time information or longer histories remain untested here.

## Why the better overall score cannot justify the model

The chronological fit saved 12.95 displayed points against the
three-game mean B and 1.95 against timed rank R. But against R it
**increased** average error by 31.58 at 1000–1399 and 21.28 at
1400–1799. The 800–999 gain against B was 32.03, short of the
67.47 target. It cut 615 low or tied displays against B and 1,138
against R. Those counts can overlap. The unordered fit also cut
621 low or tied displays against B. Neither fit qualifies.

## Verification and next action

Two clean exports of `16798b0b` each ran 515 fold fits (two models
on two targets plus 99 controls over five folds). Each verified
the E415 controls, training proof, model serialization, identical
output and proof hashes and six synthetic tests. One logical CPU
per run, 41.44 and 41.74 seconds. Four JSON files total 96,519 bytes.
[Rerun](plan.md#gate-and-verification) with the E415 held cache.
No new engine work, downloads, July access or production changes.

Move to evidence outside three scalar forecasts. Test whether a
player's own early decisions in common positions carry information
after controlling for existing estimates. Estimate move frequencies
only on other players, keep opponent choices out of the score and
check rare-position coverage. Commonness alone cannot establish
quality. Require held-player improvement and intermediate protection
before considering any extra feature.
