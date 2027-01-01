# E407 · The apparent timing solution depended on singletons

2027-01-02. **Reject matched timing cutoffs.** Even knowing the best
possible adjustment for each person, requiring just one other eligible
player per matching group puts 800–999 below target. In the actual
held comparison 195 already-low or tied displays fell further.

[Plan](plan.md) · [Results](train-results.json) · [Main](train.json)
· [Repeat](train-replay.json) · [Admission](train-receipt.json)

## Simultaneous raw and displayed gains

[E406](../E406-pace-limits/RESULT.md) left open a rule with separate
cutoffs for each pair of displayed scores and exact clock control.
Use the same 10,000 general June histories, of which 4,207 had usable
timing and could move from B (the three-game E315 average) to a lower
displayed H (E321 plain). Among 386 groups, 104 contained only one
person and 68 had nobody protected. These counts overlap. Only 76
groups had at least 21 people including a protected person.

With hindsight, block each group at the lowest risk of a protected
person. Protection includes raw lows, displayed lows and ties against
the rounded third rating. For every admitted person, the higher of
H and the exact target minimizes both raw and displayed error.
This uses the answer and gives a joint upper bound. The same people
and amounts attain both maxima without worsening anyone.

| With pace | Below 800 display / raw | 800–999 display / raw |
|---|---:|---:|
| Required half of H gain | 87.63 / 90.05 | 67.47 / 68.73 |
| Unrestricted hindsight | 111.90 / 114.01 | 68.88 / 70.86 |
| At least one other eligible player | 93.65 / 95.20 | 61.15 / 62.64 |
| At least one protected reference | 73.81 / 74.99 | 47.32 / 48.63 |
| At least 20 others including a protected reference | 0.79 / 0.61 | 12.40 / 12.47 |

Values are reductions in mean absolute error across each whole
band. Without pace the corresponding unrestricted upper bounds
for 800–999 were 54.82 and 57.31. With pace the initial display
margin was just 1.41 points. Excluding singletons removed 7.73
points. No adjustment of this family with even minimal comparison
support can meet both targets here. More data would change the
group composition and requires a separate study.

## Leave each person out of the guard

The risk fit excluded the whole group. To choose a cut, compare
each person's risk with protected **other** players in that group.
Keep B without such a reference. A unique low-risk protected player
can lose their own safeguard. Use H on admission or limit the
reduction to 50 points. Both versions use the same decisions.

| Other people required | Action | Cuts | Worse display error | Further displayed cuts | Gain below 800 | Gain 800–999 | Gain 1000–1399 | Gain 1400–1799 |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | Full | 649 | 307 | 195 | 73.81 | 43.20 | −0.06 | −3.79 |
| 1 | Up to 50 | 649 | 232 | 195 | 19.05 | 14.29 | 2.88 | −0.98 |
| 20 | Full | 212 | 87 | 66 | 0.79 | 12.36 | 2.21 | −1.29 |
| 20 | Up to 50 | 212 | 76 | 66 | 0.79 | 3.72 | 1.43 | −0.52 |

For the first rule, 204 raw further cuts and 64 reductions of
rounded-account ties can overlap the 195 displayed cases. The
middle groups contained 167 of those 195. At 1400–1799, 116 of
135 full cuts worsened error. Even requiring 20 others left 67 raw
further cuts. The clock-free full rule with one other required
made 582 cuts, including 199 further displayed cuts. The 63 people
below 800 remain short of the safety minimum.

## Verification and next step

Two clean exports of `2fdd947f` reproduced E400, E404 and E406,
then verified all held risk projections. Five synthetic tests passed
per export, including exhaustive shorter prefixes and visible scores.
The study stages took 56.7 and 55.8 seconds on one logical CPU and
matched input, prediction, receipt and result hashes. Four retained
JSON files total 168,891 bytes. [Rerun](plan.md#verification) using
the E404 cache. No July files, downloads, searches or production
changes.

The [July timing signal](../E405-july-pace/RESULT.md) remains useful
evidence about error risk. Do not equate it with permission to lower
a rating. Before another fit, test whether repeated observations
of the same kind of mistake under ordinary clock conditions add
information beyond pace and pooled moves, using June development
only. Keep missing clocks separate.
