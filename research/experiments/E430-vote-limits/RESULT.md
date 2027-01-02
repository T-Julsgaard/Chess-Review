# E430 · Agreement cannot protect already low estimates

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Receipt](train-receipt.json)

**Retire binary voting for this choice.** Requiring all four timed
models to agree preserved just enough average benefit at 800–999
but still lowered 160 estimates already at or below target. Even
the best possible use of all sixteen votes with hindsight could
save at most 43.28 points at 800–999 while avoiding such cuts.
The minimum target was 67.47.

## What unanimity does

These are correlated recommendations from [E429](../E429-switch-examples/RESULT.md)
on the same 10,000 general June histories. Four votes use the
protected objective and one feature set. Eight require both plain
and timed versions. Sixteen also require the natural objective.
Keep E414 rank R unless all votes favor the lower E321 history H.
B averages three E315 forecasts. Positive values below are points
saved in displayed mean absolute error against the exact blitz
rating before game three.

| Rank | Votes | Switches | Further cuts vs R | Below 800 vs B | 800–999 vs B | 1000–1399 vs R | 1400–1799 vs R | All vs B |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Timed | 4 | 532 | 160 | 136.38 | 67.66 | −5.79 | −1.47 | 11.18 |
| Timed | 8 | 406 | 116 | 126.86 | 57.58 | −4.61 | −1.00 | 11.29 |
| Timed | 16 | 178 | 61 | 60.32 | 30.94 | −1.96 | −0.49 | 10.88 |
| Plain | 4 | 551 | 172 | 147.49 | 58.56 | −6.85 | −2.14 | 7.92 |
| Plain | 8 | 406 | 112 | 125.27 | 52.76 | −4.35 | −1.00 | 8.77 |
| Plain | 16 | 178 | 57 | 54.76 | 23.67 | −1.85 | −0.49 | 8.21 |

The four timed votes improved 284 displays and worsened 247 versus
R, including 170 losses of at least 100. One change left absolute
error unchanged. All 160 harmful cuts shared by the two E429 timed
controls persisted. There were also 52 cuts from the rounded target,
which can overlap the 160. Against B, 1,749 displays fell further.
With sixteen votes the timed model helped and hurt 89 players each.
No unanimity rule met the protection requirements. The evaluation
only has 63 players below 800 against a minimum of 100.

## Could another vote rule work?

For each eligible player, record the entire pattern of yes and no
recommendations. Consider any deterministic choice of R or H for
each pattern. The optimistic bound can choose each pattern using
the answers, separately for each beginner band. It ignores all
constraints except further cuts from R. The cost bound allows the
last pattern to be split fractionally, making the requirement easier.

| Rank | Votes | Observed patterns | Patterns with further cuts | Maximum safe gain below 800 / 800–999 | Minimum further cuts to meet each target |
|---|---:|---:|---:|---:|---:|
| Timed | 4 | 10 | 9 | 26.19 / 18.63 | 90 / 160 |
| Timed | 8 | 68 | 61 | 26.19 / 19.49 | 64 / 135 |
| Timed | 16 | 497 | 282 | 66.67 / 43.28 | 5 / 42 |
| Plain | 4 | 11 | 10 | 18.25 / 9.98 | 93 / 217 |
| Plain | 8 | 68 | 60 | 21.43 / 11.74 | 68 / 138 |
| Plain | 16 | 496 | 278 | 53.97 / 37.04 | 8 / 53 |

The displayed targets versus B were 87.63 and 67.47. The two cost
bounds need not involve different players and must not be added.
On unrounded estimates, even sixteen timed votes allowed only 64.58
and 44.54 points without further cuts, short of 90.05 and 68.73.
The corresponding plain limits were 53.24 and 39.29. This is a
finite-sample restriction for these two endpoints and the observed
binary recommendations. It does not cover continuous evidence,
additional information or different estimators.

## Verification and next action

Two clean exports of `8e8cebd0` verified E415, E418 and E429
predictions and reproduced the same results and receipts. Four
synthetic tests per run included exhaustive enumeration on 100
small examples. Runs took 62.91 and 62.60 seconds on one logical
CPU. Four JSON files total 234,213 bytes. The ignored run is
`research/runs/E430/6154e2363c5f4fc1a1a90cabe83bb6b7`.
See [reproduction](plan.md#verification). No new training,
engine searches, downloads, later months or production changes.

Next check evidence outside these votes. [E346](../E346-choice-habits/choices.md)
described immediate capture risk to the moved piece. A different
question is whether the chosen move leaves another piece available
for a clean capture that the engine's first choice would prevent.
Check legal replies and recaptures, require supporting engine loss,
and measure coverage among harmful and helpful switches before
considering another fit. Material exposure alone cannot establish
a mistake.
