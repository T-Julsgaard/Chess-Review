# E397 · A new attack does not reliably identify a safe cut

2027-01-01 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Reject this use of the attack count.** After requiring a new
attack to remain unresolved at least once, 236 of 1,536 displayed
cuts took an already-low or tied estimate lower (15.4%). The
[three-game cap alone](../E396-history-cap/RESULT.md) had 609 in
4,197 (14.5%). The smaller number of cuts spared 652 people an
increase in absolute error and cost 2,008 people an improvement.
This is a descriptive comparison of nested groups.

## What we observed

In 973,702 nonforced decisions by 10,000 general June fit players,
92,628 had a new attack from the opponent's last move with a legal
way to prevent the specific capture. On 8,205 replies the attacker
could still take the piece. After crediting immediate material gains
and the entire value of the attacker and excluding immediate mating
replies to the capture, 5,243 remained. These occurred in 4,000
histories. Among the three opponents per history, 4,195 histories
also had at least one such event on the opposing side.

This measures exposure at a particular moment. It does not show
that the move was an error, the attacker took the piece or the
player failed to notice a threat. A deliberate sacrifice, a fork
or a stronger counterattack can produce the same observation.

## Requiring an event and three lower forecasts

Compare each player's third game against the current SF19 Moves
only estimate. If the player had an event and all three E315
forecasts are lower, take the highest of those forecasts. Group by
the actual rating before game three. Gains are reductions in mean
absolute error on the 50-point grid, measured against the exact
rating. Each player contributes once whether changed or unchanged.

| Band | Players | With event | Displayed cuts | Further cuts | Gain |
|---|---:|---:|---:|---:|---:|
| Below 800 | 63 | 38 | 18 | 0 | 76.2 |
| 800–999 | 363 | 175 | 75 | 0 | 46.0 |
| 1000–1399 | 2,902 | 1,235 | 513 | 6 | 36.9 |
| 1400–1799 | 4,118 | 1,604 | 595 | 65 | 15.9 |
| 1800–1999 | 1,496 | 583 | 206 | 82 | −3.8 |
| 2000–2499 | 1,058 | 365 | 129 | 83 | −15.8 |
| General | 10,000 | 4,000 | 1,536 | 236 | 17.2 |

Of 1,536 changes, 1,147 helped, 387 hurt and two left absolute
error unchanged. In 230 cases error increased by at least 100.
The rounded-account tie test separately caught 72 cases including
one at 800–999. It overlaps the literal-rating test. Among the
separate targeted samples, all 13 cuts in 76 histories initially
below 800 and 75 in 369 initially at 800–999 helped. The targeted
groups were excluded from the main decision and the bound.

## Does a more gradual use of the same evidence have enough room?

Allow a smaller change as a nondecreasing function of the three
score gaps, the current score and one additional count. A protected
player with equal or larger values in every coordinate prevents a
cut. Give each remaining player the best possible separate estimate
between the cap and the current score using the actual rating.
These are upper bounds for that protected class. The rule above
violates protection and can exceed them.

| Displayed gain | Required | No extra count | Own unresolved | Opportunities | Opponents unresolved |
|---|---:|---:|---:|---:|---:|
| Below 800 | 65.8 | 49.2 | 58.7 | 61.9 | 69.8 |
| 800–999 | 65.4 | 51.2 | 54.1 | 54.8 | 59.4 |

Neither protected beginner target is possible with this extra
count. The raw ceilings of 58.6 and 53.8 also miss the respective
65.4 and 65.2 requirements. The two controls relaxed the bound as
much or more. A high ceiling can simply mean fewer pairs constrain
one another. It does not prove a stronger predictive signal. No
opponent-based estimate was selected. Below 800, the 63 general
players also fall short of the 75-person safety minimum.

## Verification

At `4d0ada0b`, two clean one-CPU exports took 89 seconds each in
the study stage. They reproduced E396 and matched source, input,
permission, event and result hashes. Both rechecked all 31,335
games including supplements and both players' decision counts.
The first 36 games passed the independent attack-geometry check.
Six synthetic tests passed per export. No new searches, test
access or changes to the extension.
