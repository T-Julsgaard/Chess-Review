# E398 · History separates risk better but does not protect every player

2027-01-01 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Reject the strict rank guard.** Among 10,000 general June players,
the history rule allowed 253 visible cuts. Eight increased error. One
was already low or tied on the protected scale. Seven crossed the
target far enough to hurt. Average error fell in both intermediate
bands. Neither beginner group retained the required improvement.

## Three ways to order exactly the same proposals

Use the current SF19 Moves only estimate S on game three and the
[E396](../E396-history-cap/RESULT.md) proposal to lower it to the
highest of three E315 forecasts. Among 4,197 possible visible cuts,
719 started at or below the rounded account. This definition also
includes ties that differ from the literal account. Each player had
to score strictly higher than **all other** protected opportunities
to receive a cut. Everyone else kept S. No player supplied their
own threshold.

| Order by S minus | Pairwise separation | Cuts | Protected cuts | Display error increased | Mean gain, all 10,000 |
|---|---:|---:|---:|---:|---:|
| E321 plain history | 76.80% | 253 | 1 | 8 | 9.71 |
| E315 game three | 67.64% | 84 | 1 | 6 | 3.18 |
| Highest E315 score | 71.50% | 207 | 1 | 18 | 8.64 |

Separation gives half credit for ties when comparing an unprotected
opportunity with a protected one. Some unprotected cuts increase
error. The E321 input uses all three games. It was trained on the
first rating of a different sample.

Among protected opportunities, 1/719 (0.14%) received a history cut.
Among allowed cuts, 1/253 (0.40%) started protected and 8/253 (3.16%)
worsened error. The first fraction can never exceed 1/719 on this
leave-one-out design since only a unique maximum can beat every
other protected example. It supplies no independent evidence of
safety for a deployed threshold. No player-level guarantee follows.

## Who saw a change under the history guard?

| Third pregame rating | Players | Cuts | Display error increased | Mean displayed error reduction |
|---|---:|---:|---:|---:|
| Below 800 | 63 | 5 | 0 | 26.19 |
| 800–999 | 363 | 29 | 0 | 36.23 |
| 1000–1399 | 2,902 | 130 | 0 | 19.01 |
| 1400–1799 | 4,118 | 82 | 5 | 6.61 |
| 1800–1999 | 1,496 | 6 | 3 | −0.05 |
| 2000–2499 | 1,058 | 1 | 0 | 0.05 |

At 1800–1999, one of the six cuts started protected. The group also
lost slightly before rounding. In two separate supplements defined by
starting rating, eight of 76 and 24 of 369 received cuts. None
increased displayed error. Neither supplement entered general ranks.

## Would relaxing the threshold solve this?

For each order, take whole groups of equal scores from the top.
The best displayed gains below are separate hindsight maxima before
including a protected case. The last column gives the fewest protected
people that any one threshold would lower in order to retain half the
direct gain in both beginner bands on both raw and displayed scores.

| Order | Best below 800 | Best 800–999 | Minimum protected cuts |
|---|---:|---:|---:|
| E321 history | 26.19 | 36.23 | 13 |
| E315 game three | 4.76 | 9.78 | 106 |
| Highest E315 score | 7.94 | 21.49 | 71 |
| Required displayed gain | 65.81 | 65.40 | Zero permitted |

For history the corresponding raw maxima were 26.73 and 35.85
against requirements of 65.44 and 65.21. The result holds for these
fixed orderings and full proposed cuts on this sample. It cannot
exclude different evidence or a change to the amount. The smallest
group also fell short of the 75-person safety minimum. No cutoff
was selected. Saved reviews may lack two compatible earlier games.

## Verification

Two independent clean exports of `0daa246d` matched E396's
predictions, inputs and aggregate. Both new executions took about 36
seconds each in the study stage and matched all rank and result
hashes. Five synthetic tests passed per export, including a direct
comparison against literal leave-one-out scoring and tied ranks.
No new training, external data, engine searches or production changes.
