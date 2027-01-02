# E436 · Low estimates usually repeat across games

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Receipt](train-receipt.json)

**Reject the pair veto.** Among 1,654 displayed reductions from an
already-low or exact mean, 1,539 (93.0%) had at least two individual
estimates at or below the common target. Even with chronological
scores, an order-preserving blend that protects both references
cannot retain enough of the 800–999 improvement on these players.

## Where the errors repeat

The starting point B is the mean of three E315 estimates. R is the
[E414 rank estimate](../E414-single-player-rank/RESULT.md) before
any switch. For each of 10,000 general June histories compare all
three estimates to the exact blitz rating before game three. Count
reductions from B at or below that target. The three observations
share a player, model and target. They need not be independent.

| Rank and scale | Further cuts | One low game | Two low | All three low |
|---|---:|---:|---:|---:|
| Timed displayed | 1,654 | 115 | 611 | 928 |
| Plain displayed | 1,672 | 107 | 625 | 940 |
| Timed raw | 2,443 | 194 | 851 | 1,398 |
| Plain raw | 2,518 | 179 | 901 | 1,438 |

Within 1000–1399, 74 of 90 further visible cuts had at least two
low games. At 1400–1799 it was 720 of 802. The timed rank alone
had zero further visible cuts below 1000. This does not establish
beginner safety for the [later switch](../E418-switch-benefit/RESULT.md).

## Leave one game out

Average each of the three pairs, then round to 50. Cancel the
displayed cut if at least k pairs exceed displayed R. Unsafe counts
also include cuts from a displayed tie with the rounded account,
counting overlap once. Positive gains reduce average absolute error
against B. The last column compares against timed R instead.

| Timed veto | Unsafe | Below 800 | 800–999 | 1000–1399 | 1400–1799 | All vs R |
|---|---:|---:|---:|---:|---:|---:|
| None | 1,818 | 26.19 | 18.63 | 11.80 | 10.40 | 0.00 |
| All three pairs oppose | 1,314 | 2.38 | −3.38 | −0.12 | 12.84 | −1.28 |
| Two or more | 294 | −16.67 | −18.40 | −10.95 | 15.95 | −1.46 |
| Any pair / cancel all | 0 | −19.84 | −20.33 | −13.40 | 16.60 | −1.33 |

At least one pair mean is at least B, so the last two policies
(k = 1 and k = 0) coincide. The plain two-pair veto left 317 unsafe
cuts with a loss of 19.62 at 800–999. Raw two-pair vetoes left
360 timed and 356 plain. No policy met both beginner targets.

## How much could a different scoring rule recover?

Protect B and R independently at raw and displayed precision, including
display ties. For each beginner allow the ideal answer subject only
to the minimum implied by all 10,000 protections and the specified
sensitivity of the scoring rule. These are optimistic upper bounds
on possible gains, **not measured improvements**. An order-preserving
rule never lowers an estimate when any input rises alone. L limits
the output change per largest point of input change. The four scores
are B, E321 history H and both rank estimates.

| Timed protection, displayed ceiling | Four scores | Plus sorted games | Plus chronological games | Required |
|---|---:|---:|---:|---:|
| Order-preserving, unlimited L, below 800 | 73.87 | 110.48 | 151.27 | 87.63 |
| Order-preserving, unlimited L, 800–999 | −0.26 | 28.76 | 49.44 | 67.47 |
| Either direction, L = 1, 800–999 | −18.38 | −10.80 | −4.47 | 67.47 |
| Either direction, L = 2, below 800 | 25.40 | 69.05 | 103.17 | 87.63 |
| Either direction, L = 2, 800–999 | 21.51 | 58.93 | 87.85 | 67.47 |

Even unlimited order-preserving rules with chronology missed the
800–999 raw target of 68.73, capped at 54.88 timed and 58.06 plain.
The plain display ceiling was 54.43. With either direction and L = 2,
chronological inputs escaped exclusion for both beginner groups on
both scales. Permuting games can spread histories apart without
adding predictive information. No conclusion that chronology helps
prediction follows from these bounds. They omit intermediate error
constraints and consistency between ideal answers. Below 800 there
are only 63 evaluation players against the 100 required.

## Verification and next action

After the [file-list correction](plan.md#runner-amendment--2027-01-02),
two clean exports of `b802ed5b` reproduced the E415 controls, exact
three-game means, training proof, receipt and result hashes. Six tests
passed per export. Times were 39.84 and 40.29 seconds on one logical
CPU. Four JSON files total 164,262 bytes. [Rerun](plan.md#verification)
with the existing E415 cache. No new searches, downloads, July access
or production changes.

Test real game order against a permutation control and the same
unordered values on held players. Check for actual predictive gain
before using chronology to distinguish similar histories.
