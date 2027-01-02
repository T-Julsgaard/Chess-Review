# E472 · Extra high flags preserve lows but fail the quality checks

2027-01-02 · [Plan](plan.md) · [Correction](AMENDMENT.md)
· [Results and checks](train-results.json) · D025 June development

**Reject the addition.** All 653 original high and 1239 low markers
survived. Of 138 extra high markers, 24 agreed with an improvement
of at least five percentage points on the corrected tactical
criterion, seven ran against it and 107 remained inconclusive.
Among beginners in the two general samples there were just 17
additional highs. Five agreed, three opposed and nine gave
insufficient directional evidence. No Elo or extension change.

## Same player, third game

The [joint comparison](../E471-prior-performance/RESULT.md) uses
the mean of the first two E315 estimates and the third game's
decision count to weight peers. Keep the original account-free
outer decile flags. Only a previously neutral third game can gain
a high flag. Of 9350 general players, 602 were high under both
rules, 51 only under the original and 138 only under the joint
rule. No joint high displaced an original low. The combined high
count reached 791.

Compare the third game's adverse decision rate with the pooled rate
of the first two. Also check the third game by itself. Clean means
zero corrected adverse material decisions in at least 20 decisions.
Adverse means at least two and at least 10% of decisions. These are
separate from missed and offered mates. They do not measure perfect
chess, the exact size of a rating gap or independent human judgment.

| Added highs | Players | Added | Improved | Opposed | Clean | Adverse | Realized loss | Mate error |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Calibration below 800 | 45 | 3 | 1 | 1 | 1 | 2 | 0 | 2 |
| Calibration 800–999 | 322 | 4 | 1 | 1 | 2 | 1 | 0 | 0 |
| Calibration 1000–1399 | 750 | 10 | 0 | 0 | 7 | 0 | 1 | 1 |
| Calibration 1400–1799 | 750 | 8 | 1 | 0 | 4 | 0 | 2 | 0 |
| Fit below 800 | 63 | 2 | 0 | 1 | 0 | 1 | 1 | 2 |
| Fit 800–999 | 358 | 8 | 3 | 0 | 2 | 0 | 1 | 2 |
| Fit 1000–1399 | 2903 | 51 | 10 | 2 | 23 | 1 | 12 | 8 |
| Fit 1400–1799 | 4159 | 52 | 8 | 2 | 32 | 1 | 9 | 0 |
| Extra below 800 | 76 | 1 | 0 | 0 | 1 | 0 | 0 | 1 |
| Extra 800–999 | 369 | 8 | 5 | 1 | 0 | 2 | 2 | 3 |

Columns can overlap. Mate error means a missed or offered mate. The
single additional below-800 game in the supplement passed the material
clean test while also recording a mate error. Fit uses held-player
predictions. Calibration is separate. Neither intermediate band was
protected in fit. The 800–999 fit result did not carry to calibration.

## How much did the player's earlier history add?

For each added game, substitute every other earlier history within
the same starting band and sample for the tactical comparison only.
Keep all selections and third games fixed. The resulting expected
counts in the general samples were **23.65 improved and 10.87 opposed**,
compared with 24 and seven using the actual player. Requiring a
five-point improvement over each of the two prior games separately
left seven improved and five opposed. The improvement count alone
gives little evidence of a benefit specific to the player's own
history. Substitution cannot establish the cause.

## Would more alerts alone do as well?

Give the unconditional rank the same number of new high markers in
each band and sample. Take the strongest neutral games, dividing
boundary ties equally. The retrospective comparison has overlap
mass 85 out of 138. Fractional counts reflect tie weights.

| General samples | Additional | Improved | Opposed | Clean | Adverse | Realized loss | Mate error |
|---|---:|---:|---:|---:|---:|---:|---:|
| Joint | 138 | 24 | 7 | 71 | 6 | 26 | 15 |
| Equal volume | 138 | 22.5 | 9 | 63.5 | 6 | 20 | 19 |

Joint found more material-clean games but also more realized losses.
The calibration group at 1000–1399 lost one clean game relative to
the matched comparison. Estimates for added beginner flags remain
sparse. No thresholds were selected from these results.

## Verification and next action

At the original freeze, the E471 identity check caught a low-direction
reporting error before saving results. The [amendment](AMENDMENT.md)
corrected only that accounting and added regression assertions.
At `b7de29a72de53401cabcccf746c8765f6f64937f`, ignored run
`e9640e95440a4416a32c4b16c7c3ce3f`, [main](train.json)
and [replay](train-replay.json) took 85.465 and 84.979 seconds
on one processor. The [receipt](train-receipt.json), normalized
records, E471 report, both tails by band and results matched.
Four tracked JSON files total 141,614 bytes. No other deviations,
new searches, test-month use or production changes.

Next check how often the material-clean proxy coexists with missed
or offered mates across the full June sample. Distinguish an early
miss followed by recovery from a mistake that ended the game.
Keep mate evidence separate when assessing performance markers and
do not count a filter as validation against its own input.
