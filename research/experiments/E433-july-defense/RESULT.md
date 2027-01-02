# E433 · The modest material safety signal transferred to July

2027-01-02 · [Plan](plan.md) · [Results](test-results.json) · [Main](test.json) · [Replay](test-replay.json) · [Receipt](test-receipt.json)

**Proceed to a June development test only.** Among similar July
players, a lower rate of keeping material safe predicted which
player would benefit more from the lower estimate in 52.44% of
comparisons with half credit for ties. Among pairs where one cut
helped and the other pushed a low or equal estimate down further,
the figure was 56.15%. Both lower limits exceeded chance. These
are comparisons of pairs, not the success rate of an individual
rating adjustment.

## Separate players and frozen comparisons

We verified both [June defense runs](../E432-material-defense/RESULT.md)
and the locked E414 and E419 models before opening the D026 sample.
The 8,000 general July players had no games, focal players or opponents
in common with June. We excluded 15 supplements. We reconstructed
9,726 games from 3,242 general histories eligible for either rank.
July has prior research uses. No models were fitted and no player
received a new estimate.

Use E414 timed rank R. The E321 plain history score H has to display
below both R and the three-game mean E315 B. Match players with
equal broad and strict material mistake counts and similar forecasts,
numbers of decisions, costly errors and total loss. Require at least
three defensive opportunities spanning at least two games. The
outcome is the reduction in displayed absolute error from R to H
against the exact rating before game three. A tie in the response
rate or outcome counts half. Intervals use 5,000 deterministic
paired draws conditional on the matched sample and forecasts.

| Comparison | June [95% limits] | July [95% limits] | July favorable / tied / reversed |
|---|---:|---:|---:|
| All matched pairs | 53.10% [51.22, 54.91] | 52.44% [50.41, 54.35] | 409 / 581 / 344 |
| Help versus further cut | 54.86% [51.46, 58.27] | 56.15% [52.53, 59.78] | 172 / 167 / 116 |

There were 1,334 disjoint pairs, including 455 opposite cases
(34.1%). The 581 ties in the full comparison limit discrimination.
The first lower limit cleared chance by only 0.41 percentage points.
The historical combined measure was 51.57% [49.21, 53.94] overall,
low engine loss alone 49.40% [47.15, 51.69] and opportunity count
51.46% [49.10, 53.75]. The plain material comparison gave 52.37%
[50.33, 54.37] over 1,350 pairs. The one- and five-opportunity timed
comparisons gave 52.30% and 52.71%. These controls do not determine
the decision. The inherited E432 pursue field concerns its original
combined measure. E433's registered decision is the replicated field.

## Who is covered?

The timed group had 252,812 nonforced choices outside check.
The static test flagged 30,938 threats, including 8,734 after
captures. The engine's first choice avoided a profitable material
capture and immediate mate in 28,128 cases. Of these, the player
also did so 25,563 times. This measure does not judge intent,
sacrifices or the ultimate result of a tactical sequence.

| Rating | Eligible | Supported | E419 switches covered | Further cuts among those switches |
|---|---:|---:|---:|---:|
| Below 800 | 109 | 102 | 90 | 0 |
| 800–999 | 374 | 358 | 215 | 1 |
| 1000–1399 | 1,646 | 1,569 | 342 | 154 |
| 1400–1799 | 868 | 811 | 51 | 51 |
| 1800–1999 | 103 | 95 | 0 | 0 |
| 2000–2499 | 23 | 21 | 0 | 0 |
| All | 3,123 | 2,956 | 698 | 206 |

The supported group includes 206 of the original 212 further cuts.
With perfect hindsight, switching only where helpful among supported
players could save 179.45 and 136.51 displayed points over B in the
two beginner bands. Both exceed the 93.82 and 67.77 targets.
Coverage alone does not prevent any harm.

## Verification and next action

Two clean exports of `ac47b28b` verified the 24,045 game identities,
prior forecasts, exact E432 extraction logic, quality checks,
material counters, matched pairs and decisions. Results, receipts
and caches matched. Ten synthetic checks passed in each export.
Runs took 161.69 and 164.22 seconds on one logical CPU. Four JSON
records total 128,221 bytes. Each ignored cache is 144,515 bytes
under `research/runs/E433/c9c29ab25d1841efb9e036cedeaee571`.
See [reproduction](plan.md#reproduction). No downloads, new engine
searches or production changes.

On June only, compare the existing switch with a matched refit that
adds the response rate and a control that sees opportunity support
alone. Keep the rank predictions, weights and decision threshold
fixed. Check whether individual gains survive and count every added
and avoided harmful switch. Keep July out of model design.
