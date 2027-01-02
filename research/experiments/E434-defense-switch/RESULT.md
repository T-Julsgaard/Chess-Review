# E434 · Material defense did not reliably improve individual estimates

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Receipt](train-receipt.json)

**Reject this extension of the decision model.** On 10,000 general
June histories the material rate saved 0.02 points of displayed mean
absolute error against the original timed switch. The 95% interval
was −0.23 to +0.27. Against a model with just the added opportunity
controls it cost 0.04 points [gain −0.26, +0.16]. Neither difference
met the registered test. The model avoided 14 cuts of already low
or equal estimates but introduced 11 others.

## Same forecasts, different decisions

The [July ordering result](../E433-july-defense/RESULT.md) concerned
choosing the more beneficial correction within a matched pair. The
extension here must decide for one player whether to substitute the
lower E321 history H for E414 rank R. E418's opportunity condition
requires H to display below both R and the mean of three E315
estimates B. We held the forecasts, player folds, training weights
and decision threshold fixed. The exposure control adds opportunity
and game counts and the support indicator. The primary also uses the
fraction of responses avoiding profitable captures and immediate
mate when enough opportunities occurred. Neither uses recorded
rating as an input.

Changes in mean absolute error against the exact blitz rating before
game three. Positive values mean points saved. The limits use 5,000
paired draws at fixed band mix conditional on the fitted forecasts.
Displays round to 50 points. The comparison uses all players in each
band, including those whose estimates stayed the same.

| Rating | Players | Material vs original [95% limits] | Material vs exposure [95% limits] | Raw vs original | Better / worse vs original |
|---|---:|---:|---:|---:|---:|
| Below 800 | 63 | +3.97 [−15.08, +19.84] | 0.00 [−16.67, +12.70] | +4.53 | 3 / 1 |
| 800–999 | 363 | −1.59 [−4.42, +0.97] | −0.38 [−2.48, +1.38] | −1.53 | 3 / 8 |
| 1000–1399 | 2,902 | +0.13 [−0.54, +0.75] | −0.14 [−0.70, +0.38] | +0.18 | 29 / 22 |
| 1400–1799 | 4,118 | +0.07 [−0.12, +0.29] | +0.02 [−0.11, +0.18] | +0.05 | 7 / 6 |
| All | 10,000 | +0.02 [−0.23, +0.27] | −0.04 [−0.26, +0.16] | +0.04 | 42 / 38 |

The original and extended timed models switched 637 players each.
Only 80 decisions differed, 40 added and 40 withdrawn. For 24
people error decreased by at least 100 points and for 24 it
increased by at least 100. At 1000–1399 the new model avoided
eight further cuts but added four. At 1400–1799 it avoided six and
added six. The other new cut was at 1800–1999. Two new cuts began
on the rounded target, which can overlap the already-low counts.

## Protection and beginner gains

Displayed points saved against B and further cuts relative to R.

| Model | Below 800 | 800–999 | 1000–1399 | 1400–1799 | All | Further cuts |
|---|---:|---:|---:|---:|---:|---:|
| Timed original | 146.70 | 71.23 | 5.45 | 8.38 | 10.97 | 200 |
| Timed exposure | 150.67 | 70.03 | 5.72 | 8.43 | 11.04 | 200 |
| Timed material | 150.67 | 69.65 | 5.58 | 8.45 | 11.00 | 197 |
| Plain original | 157.02 | 64.70 | 1.01 | 4.54 | 7.61 | 224 |
| Plain exposure | 160.19 | 63.90 | 0.75 | 4.72 | 7.60 | 223 |
| Plain material | 153.84 | 62.19 | 1.13 | 4.72 | 7.61 | 218 |

The timed candidate retained half of H's gains in both beginner
bands on both scales. It still lost 6.23 and 1.94 displayed points
versus R in the intermediate bands. It lowered 197 already low or
equal estimates from R and 1,764 from B. Only 63 players were below
800 against the required 100. The repeated use of June for research
limits interpretation. These results rule out advancing the tested
linear addition. They do not establish that the defensive information
has no value for other purposes.

## Verification and next action

Both clean exports of `25ec997f` reproduced E418, E431 and E432,
every nested rank prediction and all original training counts.
The checked E432 cache covered 3,661 histories. We used the same
extractor on 580 additional histories for all 4,241 possible inputs
regardless of outer rank. This prevents a player's final eligibility
from determining which inner examples receive defense inputs.

The five new synthetic checks passed in each export. Runs took
155.50 and 158.42 seconds on one logical CPU. Four JSON files total
260,148 bytes. The two identical 1,864,668-byte ignored caches are
under `research/runs/E434/fd145cf0f8814de68aaadef0b9e0cc80`.
See [reproduction](plan.md#reproduction). No downloads, new engine
searches, July inputs or production changes.

Stop adding these terms or adjusting their thresholds. The original
and extended timed decisions share 186 further cuts. Before fitting
another model, quantify how many of the original harmful switches
must be identified and how few beneficial beginner switches can be
lost while meeting both mean targets. Check the required tradeoff
against perfect selection and the observed control decisions.
