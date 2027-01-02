# E432 · Does the rate of successful defense add information?

2027-01-02. D025 June fit only. [E431](../E431-stationary-targets/RESULT.md)
counted errors without measuring exposure. Compare equally error-prone
players who dealt with differing numbers of threats. This is a
diagnostic for strength estimation, with no change to any forecasts.

## Admission

Repeat E431 admission, alignment and evidence, including both model
variants and every selected game. Verify prior hashes, permission
for D001 D002 training from verified E281 and all D025 June fit
identities. Use only archived SF19 Lite 20,000 node decisions and
the E410 timing cache. Reproduce E431 prior per-game counters and
aggregate results. Use the same players wherever E321 plain H
displays below both E414 rank R and the three-game mean E315 B.
Treat timed rank as primary and plain as a check. No new searches,
acquisition, outside months, deployment or cross-panel tuning.

## Opportunity and response

At each nonforced focal decision outside check, ask what the opponent
could capture with the current piece placement if it were their
turn. This is a static test, not a legal pass or prediction of a
reply. Reverse the turn and clear en passant only for the test,
preserving castling rights and restoring the original board. Require
a legal capture of a nonpawn with no legal same-square recapture
and no immediate mating answer. Count the decision once regardless
of the number of capture options. Check agreement against a separate
FEN reconstruction on synthetic examples. Mark how many threats occur
after a capture on the prior ply because some are exchanges in progress.

Require the engine first choice from the actual prefix to avoid
both immediate mate and any profitable material capture as defined
in E431 for the alternative. Count an effective response when the
played move also passes this test and loses less than 0.10 expected
points using E321 tolerance. Also record material safety alone and
low loss alone. Report the overlap. Successful exchanges, distractions,
discovered threats, imperfect evaluations and intentional sacrifices
limit the interpretation. No observed subsequent move is used.

## Analysis

Report per-band counts with at least one, three and five opportunities
and with opportunities in multiple games. Primary requires at least
three opportunities spanning at least two of the three games.
Compare effective responses divided by opportunities. Also report
material alone, loss alone and opportunity count. Use no account
information for pair construction. Preserve the same nonzero or
zero E321 other count and the same E431 strict count, along with
E431 calipers on R, B, H, decision count, costly decisions and total
loss. Greedily pair closest disjoint eligible players using the
same normalized distance and ascending general ordinals to break
ties. Pair all supported players regardless of response or rating.
Check sensitivity with at least one opportunity and with at least
five over multiple games, separately.

The outcome is the difference in displayed absolute error saved
by switching R to H against the exact pregame rating for game three.
Test whether the player with the lower response rate benefits more.
For opportunity count only, test whether more threats predict a
larger benefit. Give half credit for ties in either measure. Report
5,000 deterministic paired bootstrap draws, also for the difference
in ordering against low loss alone. Report pairs where one cut helps
and the other lowers a display already at or below target. Report
support for the original E418 protected switches and a hindsight
upper bound on gains over B if only supported players may be
switched and every beneficial case can be identified perfectly.
No threshold is chosen from the outcomes.

Consider further modeling only with 100 primary pairs or more,
at least 50 opposite cases, lower 95% limits above chance and
above loss alone, and sufficient reach for both E418 beginner
display targets. Treat all other comparisons as descriptive.
Do not promote any rating change from this experiment.

## Reproduction

~~~powershell
$d = 'research/experiments/E432-material-defense'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision <registration-commit>
~~~

E432_CACHE may point to a relocated exact E410 cache. Two clean
exports, one logical CPU and 6 GiB heap each. Pilot after 36 histories.
Estimate 4–12 minutes each, limit 45 minutes and 12 MiB output
per run. Restart from the registered revision. Retain the derived
per-game evidence in ignored run storage.
