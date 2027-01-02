# E503 · The safety model skipped most helpful cuts too

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June fit

**Reject both versions.** The conservative timed rule cut only
86 estimates. Of those, 30 worsened displayed error and 24 started
at or below the recorded rating. At 800–999 it retained 11% of the
earlier first-step displayed benefit. Even at the same low volume,
predicting safety gave no convincing advantage over predicting
benefit directly. The plain rule cut 33 estimates and hurt 12.

## What was the model trying to learn?

[E502](../E502-rank-quotas/RESULT.md) could preserve beginner gains
and protect intermediate players with the answers available. Here
predict whether the first 50-point displayed decrease from E414
rank R is safe. Require no low start on either scale, no rounded
tie and no worsening of displayed or raw error. Compare with exact
blitz rating before game three. Allow the model to skip cuts without
any group count constraint. The conservative rule requires a score
above two thirds. The equal-cost rule requires above one half.

Each player uses only held predictions, including nested training
forecasts, from the 10,000 general June histories. Of 3,519 timed
opportunities, 1,649 were safe with hindsight. Of 3,566 plain
opportunities, 1,683 were safe. The timed model uses 12 clock
features with the same plain fallback as E501.

| Timed selection | Cuts | Unsafe | Display worsened | Started low or equal | Display / raw gain |
|---|---:|---:|---:|---:|---:|
| E499 first step | 1,247 | 546 | 532 | 466 | 2.642 / 2.757 |
| Conservative | 86 | 30 | 30 | 24 | 0.410 / 0.434 |
| Equal costs | 1,426 | 612 | 597 | 529 | 3.337 / 3.220 |
| E501 summary at same volume | 86 | 33 | 33 | 25 | 0.323 / 0.307 |
| E501 summary plus clocks at same volume | 86 | 29 | 29 | 23 | 0.439 / 0.463 |
| Safety without extra clock columns at same volume | 86 | 32 | 32 | 24 | 0.352 / 0.344 |

Gains are points saved per eligible player against R, counting holds.
The conservative rule saved 0.09 [−0.12, 0.30] more displayed points
than summary at equal volume and −0.03 [−0.13, 0.07] versus summary
plus clocks. It lost 2.23 [1.42, 3.03] versus the E499 first step.
Matched controls preserve counts within held fold and clock availability.
Limits resample players within bands 5,000 times keeping fits and
decisions fixed. The strict selection's mean score was 70.4%, with
56 of 86 actually safe (65.1%). An individual score is not a guarantee.

## Where did the gains go?

| Timed band | Safe / eligible | E499 gain | Conservative gain | Equal-cost gain | Unsafe / conservative cuts |
|---|---:|---:|---:|---:|---:|
| Below 800 | 58 / 58 | 50.000 | 16.379 | 50.000 | 0 / 19 |
| 800–999 | 310 / 316 | 40.392 | 4.538 | 40.551 | 5 / 37 |
| 1000–1399 | 1,175 / 1,750 | 0.305 | −0.509 | 3.768 | 24 / 29 |
| 1400–1799 | 105 / 1,194 | −5.695 | −0.042 | −8.387 | 1 / 1 |

The conservative rule missed 278 safe opportunities at 800–999.
At 1000–1399 it selected only five safe cases among 1,175 available.
High safety scores included beginners who benefited and intermediate
players who were hurt. Actual bands describe these errors after the
fact. They are unavailable to the predictor.

The equal-cost setting improved the displayed mean at 1000–1399
but all 202 cuts at 1400–1799 failed at least one protection. Raw
gains at 800–999 were 40.957 versus 40.975 for E499. Conservative
raw gains in the four bands were 16.693, 4.752, −0.511 and −0.041.
The below-800 group remains too small for a precise estimate.

Plain conservative selection saved 0.140 displayed points overall,
versus 1.977 for E499. Compared with 33 matched summary cuts it saved
0.057 [0.006, 0.118] extra points. It still lowered nine already low
or equal displays and retained just 0.681 points at 800–999.

## Next and reproduction

Check how much accurate selection is possible using only these
scores before training another model. Examine high-scoring errors
in relation to withheld safe cuts and compare thresholds with a
hindsight bound for matching prediction groups. Require an observable
distinction before trying another rule. These results address the
first downward step only. They do not measure performance in a single
game, inherited harm from B or full multi-step beginner targets.

[Main](train.json) and [replay](train-replay.json) reproduced
the E493, E497, E499 and E501 downward predictions. Frozen revision
`9546a292ebc8bcdbafdd0f5a1d9266d86611e0e5`, run
`8117de9b0efb4ef694f5157703ca0fb1`. One logical CPU for
42.431 and 42.784 seconds. [Receipts](train-receipt.json), results
and normalized records matched. The four JSON files total 189,069
bytes. All 767 tests and source and engine checks passed. No
deviations, production edits, engine calculations or July access.
