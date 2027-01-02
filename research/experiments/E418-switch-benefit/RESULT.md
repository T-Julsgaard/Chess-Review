# E418 · Mean targets met, additional harm remains

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Replicate the signal separately. Withhold the adjustment.** On
10,000 general June histories the timed model with band weighting
and a penalty for further cuts met both beginner targets and beat
the three-game baseline in both intermediate bands. But it gave
up part of the intermediate gains of the E414 rank estimate. It
also lowered 200 displays already at or below target relative
to that rank estimate. No variant passed the safety requirements.

## Which comparison matters?

B averages the three E315 direct forecasts. R is the E414
single-player rank estimate. H is the E321 plain history score.
On opportunities where H displays below both B and R, learn when
replacing R by H will help. Fit the decision on nested predictions
that exclude every outer evaluation player from rank training and
conversion. Keep R for all other players. The timed model uses
the plain decision when clock readings are unavailable.

Gains are points saved in mean absolute error against the exact
blitz rating before game three. The two comparisons use identical
players. Positive values indicate improvement. Intervals use
5,000 paired player draws conditional on the fitted forecasts.

| Rating | Players | Timed gain vs B [95% limits] | Timed gain vs R [95% limits] | Plain gain vs B | Timed raw gain vs B |
|---|---:|---:|---:|---:|---:|
| Below 800 | 63 | +146.70 [121.43, 172.89] | +120.51 [97.49, 144.86] | +157.02 | +150.27 |
| 800–999 | 363 | +71.23 [60.10, 82.63] | +52.61 [44.02, 61.39] | +64.70 | +72.55 |
| 1000–1399 | 2,902 | +5.45 [2.30, 8.50] | −6.35 [−8.09, −4.70] | +1.01 | +5.28 |
| 1400–1799 | 4,118 | +8.38 [6.29, 10.49] | −2.01 [−2.66, −1.42] | +4.54 | +8.08 |
| 1800–1999 | 1,496 | +7.76 [4.35, 11.11] | −0.20 [−0.53, 0.00] | +6.65 | +7.66 |
| 2000–2499 | 1,058 | +12.00 [8.27, 15.97] | 0.00 [0.00, 0.00] | +10.54 | +10.92 |
| All | 10,000 | +10.97 [9.47, 12.47] | −0.03 [−0.70, 0.62] | +7.61 | +10.74 |

The 800–999 point estimate cleared the 67.47 display target by
3.76. Its lower limit falls below that target. The target itself
is estimated from the same sample. Only 63 players contributed
below 800, short of the required 100. Plain missed the second
beginner target on both scales. The naturally weighted timed
control saved 111.78, 45.47, 10.34 and 7.90 in the first four
groups. The primary training change included both band weights and
a penalty. This comparison cannot separate their effects.

## Gains outside the earlier agreement rule

The timed model took 637 of 3,519 possible switches, including 504
outside [E417](../E417-beginner-routing/RESULT.md)'s set. At 800–999
those additional 132 decisions supplied 44.31 of the 52.61 points
gained over R. At 1000–1399 the 291 outside decisions cost 3.24
points. Of all 637 switches, 300 worsened the estimate and 207
worsened it by at least 100. Another 210 improved it by at least
100. Overall gain relative to R was indistinguishable from zero.

| Rating | Switches | Worse vs R | Further low cuts from R | At least 100 worse vs R | At least 100 better vs R |
|---|---:|---:|---:|---:|---:|
| Below 800 | 47 | 0 | 0 | 0 | 41 |
| 800–999 | 178 | 20 | 2 | 6 | 114 |
| 1000–1399 | 352 | 220 | 139 | 158 | 55 |
| 1400–1799 | 57 | 57 | 56 | 42 | 0 |
| 1800–1999 | 3 | 3 | 3 | 1 | 0 |
| 2000–2499 | 0 | 0 | 0 | 0 | 0 |

Among all 493 already-low or tied R displays at 1000–1399, 139
fell further (28.19%, 24.34–32.25%). Averaged across all 493,
additional error was 45.13 [38.24, 52.43]. At 1400–1799 it was
2.90 [2.04, 3.81] for all 2,848 such displays, with 56 further
cuts (1.97%, 1.47–2.46%). Relative to B, the final timed result
had 1,771 further cuts and 1,019 losses of 100 or more. The
plain model had 1,812 and 969 respectively. Before rounding the
timed result had 2,526 further cuts versus B and 201 versus R.

## Verification and next action

Two clean exports of `e88f9768` reproduced E414 through E417,
inner fits, decisions, receipts and outputs. Held label reversal
left decisions unchanged. Seven synthetic tests passed per run.
Times were 109.82 and 111.31 seconds on one logical CPU. Four
JSON files total 220,532 bytes. The two identical 612,888-byte
decision caches are under ignored storage at
`research/runs/E418/697e16fc7cf94d22bbff0006e5c8c355`.
[Rerun](plan.md#reproduction) with the verified E410 timing cache.
No new games, searches, July evaluation or production changes.

Freeze the June decision models before checking transfer to D026.
Recheck both baselines, absolute harms, and the 800–999 requirement
on separate players. Repeated exploration on June and overlapping
training folds limit the strength of the findings.
