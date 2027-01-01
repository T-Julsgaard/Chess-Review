# E405 · Pace predicted harmful corrections on July players

2027-01-01. **The risk signal transferred. The 5% rule still
failed both beginner targets.** No production changes. The two
frozen predictors ran on the July D026 panel, which excludes all
June players and opponents. These July histories were used in
other studies. No July fitting, threshold selection or promotion.

[Plan](plan.md) · [July run](test.json) · [Repeat](test-replay.json)
· [Results](test-results.json) · [Admission](test-receipt.json)
· [June development comparison](../E404-pace-risk/RESULT.md)

## Prediction in July

Of 8,000 general players, 3,685 would see a lower displayed H than
B. B averages E315 estimates over three games. H is the E321 plain
history forecast. 3,627 of those players had usable clocks across
all three games. The remaining 58 included 55 with a gain above
the increment and three with an unsupported time control. The 15
targeted histories are excluded. Compare absolute errors against
the third pregame rating. An unconditional move to H would worsen
1,930 of 3,627 displays and leave seven absolute errors unchanged.

| Correctly identify the riskier player | Pairs | Control | With pace | Gain in percentage points, 95% limits |
|---|---:|---:|---:|---:|
| Worse vs improved | 17,083 | 63.07% | 68.18% | +5.11 [3.33, 6.81] |
| Already low or tied vs improved | 13,902 | 64.21% | 69.72% | +5.51 [3.65, 7.24] |
| Worse vs improved, both raw gaps at most 10 | 2,280 | 62.54% | 67.52% | +4.98 [2.57, 7.32] |

Every pair shares both displayed scores and time control. The first
two comparisons support 1,302 and 1,106 disjoint pairs across 255
and 232 informative groups. All pairs contribute, with half credit
for ties. The Brier score fell from 0.23308 to 0.22139, a reduction
of 0.01169 [0.00882, 0.01450]. Both primary lower limits exceeded
zero. Limits use 5,000 draws of entire matched groups, conditional
on the June models. These results concern Lichess blitz histories
with usable clocks and do not establish coverage in the extension.

## A useful ranking can still give unreliable probabilities

| Predicted risk with pace | Players | Mean prediction | Actually worse |
|---|---:|---:|---:|
| Below 10% | 17 | 4.03% | 2 (11.8%) |
| 10% to below 25% | 100 | 19.18% | 17 (17.0%) |
| 25% to below 50% | 1,011 | 40.68% | 364 (36.0%) |
| 50% to below 75% | 1,856 | 61.88% | 1,043 (56.2%) |
| 75% to below 90% | 526 | 81.42% | 403 (76.6%) |
| 90% or more | 117 | 95.87% | 101 (86.3%) |

Only eight predictions met the frozen 5% rule. None further lowered
an already-low or tied estimate. One change crossed the target far
enough to increase error. With so few cases, this cannot validate a
5% error probability. The control changed five estimates with no
worse cases and also missed the beginner targets.

| Third rating | Players | Changes with pace | Display gain | Required | Raw gain | Required |
|---|---:|---:|---:|---:|---:|---:|
| Below 800 | 116 | 6 | +7.59 | 93.82 | +7.52 | 93.61 |
| 800–999 | 431 | 2 | −0.17 | 67.77 | −0.11 | 67.47 |
| 1000–1399 | 2,559 | 0 | 0 | No loss | 0 | No loss |
| 1400–1799 | 3,026 | 0 | 0 | No loss | 0 | No loss |

Gains are points of mean absolute error saved over B, including
unchanged people. The only worsening was at 800–999. Both groups
above the table's range were also unchanged. Retain the risk
signal for research only. Return to June to measure whether any
threshold on that ordering could preserve the two gains without
further cuts, even with ideal correction sizes. Do not tune on July.

## Verification and resume

[June record](train.json) · [Replay](train-replay.json)
· [Aggregate](train-results.json) · [Admission](train-receipt.json)
· [Frozen risk models](models.json.gz)

Two sequential clean exports of `e848bfeb` reproduced E404's 4,207
supported general histories, feature and fold proofs and complete
aggregate. The matched control and timing fits use 190 and 202
features respectively. Each serialized model exactly reproduced
the E404 solver's coefficient digest and predictions for every
training history. The runs took 52.6 and 52.3 seconds in the study
stages. Receipt, model and result hashes matched. The compressed
pair of June models is 8,736 bytes. No production use.

Two clean July exports at `a8b400a0` verified the development
lock before opening test inputs. Both reproduced the D026
membership, exclusions, stored forecasts, game labels and clock
alignment for 11,055 eligible games. Their study stages took 164.5
and 164.3 seconds on one logical CPU. Prediction, receipt, input
and result hashes matched. Three synthetic tests passed per
export. The eight JSON files and compressed model total 276,811
bytes. [Rerun the frozen stages](plan.md#reproduction) to reproduce.
No new downloads or engine searches.
