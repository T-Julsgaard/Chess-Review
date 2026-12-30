# E296 · Protect already-low estimates

2026-12-30. Baseline 3b0caf53. [E295](../E295-recovery/RESULT.md)
harmed the unstratified sample. Of the 39 reductions at 1400–1799,
33 and 31 were already below target. D015 is closed. Separate
strength decisions from game performance. Research only on local
main, prior isolated research branch and checkout absent. User
requests a local review kit only. No contact or distribution.

## Fresh data and cost

[New June window](terms.md). Exclude games and accounts through
D015. Same as E295, group by player, month and clock in E296 hash
order. First three eligible rated standard Lichess blitz games at
different times with distinct opponents. Both players below 2500
and within 200, normal non-BOT, ≥10 nonforced decisions each.
No outcome filter. No repeated accounts between groups.

First 600 groups without band quotas for board-only calibration,
then 200 without quotas for general testing. Supplement the test
only with up to 70 more below 800, 50 at 800–999, 40 at 1000–1399
and 20 at 1400–1799 by pre-first rating. No topping up. Separate
files, calibration reader must never open the test panel. Count
test bands including general players. Assess the general group
separately. This active-player sample cannot represent all users.

Freeze before searching. Same cold single-thread Stockfish 19
and 18 at 20,000 nodes per query, full history, exact move
restrictions and verified reuse through D015. Test games only.
12 workers maximum, 12-game pilot per engine. Per-game verified
checkpoints. Expect 24–42 min with verification, under 45 MiB
checkpoints. Stop if pilot projects >1 hour search or >256 MiB,
or free space <4 GiB at batch start. Commit calibration, test
observations and scoring before opening results. Reproduce in
clean exports with the same hashes. No selection on this panel.

## What is actually known?

With rating, report the supplied rating as recorded strength.
Never adjust it based on performance. Assert exact identity
(including absence) and keep the peer percentile separate.
Do not score a supplied rating against itself. Moves only has
no such guarantee. Its control is E284 averaged across the three
games, compared with the recorded pre-first rating. This is a
proxy for playing strength, not a Chess.com or universal Elo label.

## Independent estimate and safety tests

Build a second, clock-free prediction using E290's frozen board
model on each game, averaged over the triplet. Use only moves and
time control. On 600 separate accounts store this prediction and
starting rating. For each test triplet use the nearest 60 board
predictions including distance ties. Estimate a conservative upper
rating by adding the empirical 90th percentile of their signed
residuals (actual minus board estimate) to the query, using sorted
rank ceil(0.90 × (n+1)), capped at n. This is a heuristic.
No individual coverage guarantee. The models share input moves.

Use E295's gradual amount as a proposed reduction. Require positive
room above that upper estimate for BOTH clock-free and timed
E284 averages. Cap the reduction by the smaller room and 100
points. Do nothing below 50 points of permitted reduction. Do
not raise any estimate. Evaluate a separate no-clock version
using the plain proposal and room alone. No test player rating,
opponent rating or result in either rule. Report E295, abstention
(E284) and a 75th-percentile sensitivity, never select by test.
Also show why a supplied rating would allow a deterministic
do-no-harm bound but must remain distinct from inferred strength.

A harmful cut means a reduction to an already-low or exactly
correct estimate. Count any crossing below target separately,
along with newly worsened absolute errors, harm points, maximum,
rounded display reductions (50-point steps), ≥300-point errors,
signed bias and number helped. Use raw values for decisions.
Report denominators for both general and targeted groups, and
how often the upper estimate falls below the actual rating.

Require zero harmful cuts anywhere including clock-free, ≥30
actual cuts overall, ≥50 starters below 800 with MAE gain ≥20
points and positive adjusted lower bound, positive no-clock
beginner gain, no general MAE increase, no more than 5 points
MAE harm in any 800–999, 1000–1399 or 1400–1799 band. Fewer
than 30 players in a safety band leaves the result unresolved.
Never declare safety from a zero event count. Even for zero
events in n independent trials the one-sided 95% upper limit
is 1 − 0.05^(1/n). No deployment decision here.

## Performance and blind review

Replicate E295 global and contextual ranks against equal weighting
on the new test games with the frozen E295 reference. Use its
largest adverse-rate gap ≥5 percentage points, cleaner game ≥20
percentiles ahead minus reversals. Same ≥75 pairs, ≥3 point net
gain and strictly positive lower bound, ≤2 point reversal increase,
and ≤3 point increase in either tail error overall, in the general
group and in each band with ≥30 pairs. No rating conversion.
Six primary comparisons (two strength gains below 800, four
performance contrasts). Paired bootstrap over whole players,
20,000 samples, seed 296. Two-sided Bonferroni 5% family.
Builds share games. Other breakdowns descriptive only.

Use the first same-outcome pair per test player in chronological
pair order. Choose up to 200 pairs by E296 hash, complete tens.
Selection cannot depend on scores or tactics. Three blinded
orders, separate coordinator file, one reviewer per order per
pair. Use the E289 rubric. Prepare a practice block, offline
review files and synthetic checks of return handling. Keep
participant data and actual judgments out of this study. No
human validation claim or external communication.
