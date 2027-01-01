# E406 · A shared timing cutoff still costs at least 357 further cuts

2027-01-02. **Stop tuning a shared cutoff.** With the fixed June
risk rankings, reaching half of the two beginner improvements would
lower at least 357 already-low or tied displays using pace, down
from 552 without clocks. These exact common-cutoff counts allow
a different ideal visible correction for every selected person.
No threshold was chosen or applied to users.

[Plan](plan.md) · [Results](train-results.json) · [Main](train.json)
· [Repeat](train-replay.json) · [Admission](train-receipt.json)

## Required change and cost

Return to the [June development comparison](../E404-pace-risk/RESULT.md)
after the [separate July check](../E405-july-pace/RESULT.md). Use
10,000 general June histories. Of these, 4,207 supported changes
from B (three E315 forecasts averaged) to a lower displayed H
(E321 plain) and had usable clocks. Every admitted player must
receive a visible drop of one or more 50-point steps, stopping
at H or earlier. Charge a further cut if the old display is at
or below the exact third pregame rating. Ignore every other
safety criterion, including raw protection and middle-band losses.

| Separate thresholds allowed | Groups | Minimum further cuts without pace | With pace |
|---|---:|---:|---:|
| One shared threshold | 1 | 552 | 357 |
| Each held fold | 5 | ≥457 | ≥283 |
| Each fold and B display | 100 | ≥86 | ≥56 |
| Each B and H display and time control | 386 | ≥5 | No positive bound |

The common threshold result checks both goals together. Other rows
take the strongest of three separate necessary bounds for below 800,
800–999 and their combined total. Each bound uses every tied prefix
and the optimal allocation of cuts across groups. Counts are for
all players, including intermediates. Each fold includes only entire
matching groups. A fold-specific threshold is a diagnostic device.

## Best displayed gain without further cuts

Points of absolute error saved per beginner, including unchanged
people. Each column can use its own hindsight choices. Every
eligible score and every target are known to this calculation.

| Thresholds | Below 800, control | Below 800, pace | 800–999, control | 800–999, pace |
|---|---:|---:|---:|---:|
| Shared | 2.38 | 0.00 | 0.55 | 0.25 |
| Fold | 2.38 | 13.49 | 0.80 | 1.76 |
| Fold and B display | 53.17 | 73.81 | 18.25 | 21.93 |
| Both displays and time control | 107.94 | 121.43 | 58.26 | 73.15 |
| Required | 87.63 | 87.63 | 67.47 | 67.47 |

Only the most flexible hindsight analysis with clocks clears both
individual targets. It does not show simultaneous feasibility or
safety for a new person. The two bands include 63 and 363 people.
At 800–999 the apparent margin is only 5.68 points, before requiring
raw protection, protection of rounded-account ties, or learning
thresholds without the answers. Next check those necessary conditions
on June before spending effort on a more complex model. Do not
fit thresholds on July or treat these numbers as performance quality.

## Verification

Two clean exports of `1eb8cdc1` reproduced E400 and E404, including
the cached timing features and held predictions, in 50.9 and 51.2
seconds for the study stages on one logical CPU. Each passed five
synthetic tests including exact enumeration of a small threshold
product. An independent scan verified every zero-cost optimum.
The four retained JSON files total 89,854 bytes. Receipts, scientific
records and result hashes matched. [Rerun](plan.md#verification)
with the verified E404 cache. No test data, new searches or
production changes.
