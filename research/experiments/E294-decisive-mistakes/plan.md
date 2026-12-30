# E294 · Decisive mistakes in repeat beginner games

2026-12-30. Baseline 4c8d2b82. Research only. No isolated research
branch or checkout found, use the existing local main as in E293.
No outreach, promotion, tuning on D013 or changes to the strength label.

## Sampling and cost

E293 found only three qualifying accounts below 800 in scattered
frames. Use the [new contiguous August ranges](terms.md) so nearby
games by one person can qualify. This is fresh within the same
source period, not an independent season. D014 excludes games and
players through D013, uses the E293 eligibility rules, and visits
account/month/control groups in E294 hash order. Take the first three
legal eligible games at distinct times with distinct opponents.
Normal rated non-BOT standard blitz, both below 2500, rating gap
≤200, 10+ nonforced decisions each. No result or evaluation filters.
Starting-rating targets 120 below 800, 70 at 800–999, 60 at 1000–1399
and 40 at 1400–1799. Report shortfalls without topping up. No account
reuse between groups. Reserve the entire sample for one test and
a clean replay. Small slices (<30 players) unresolved.

Freeze membership before analysis. Match E293 cold 20k nodes per
query, complete history, exact move restrictions, single thread per
engine, up to 12 concurrent workers. Reuse verified caches through
D013. Pilot 12 games per build and checkpoint per game. Estimate
20–35 minutes including verification, under 32 MiB checkpoints.
Stop if projected searches exceed an hour, projected checkpoints
exceed 256 MiB or disk drops below 4 GiB at batch start. Keep score
archives separate from parameters. Freeze code and observations
before evaluating. Compare independent clean-export result hash.

## Can later moves hide an early error?

A turning point is a nonforced move from ≥0.35 expected points
for the mover to ≤0.10 using the engine WDL output. Early means
within the first 15 decisions, with ≥5 more decisions. Describe
the first such drop, rank in the full game versus at the drop,
number of subsequent near-lost decisions, later recovery, tactical
agreement and actual outcome. Contrast 10–19, 20–39 and 40+
decisions. Use a matched comparison by initial difficulty and
rating where supported. Prefix differences reflect changing
samples of moves. Do not infer causation from length alone.

Freeze one adjustment. In the average of WDL and calibrated
centipawn losses used by E288, weight a later decision at 0.25
when its best WDL expectation is ≤0.10 after such a drop.
Restore full weight for other decisions. End the episode at
≥0.25 before a decision and allow a new drop. Never discount
the drop itself. Compare to equal weighting. Rebuild BOTH reference
distributions on the identical frozen D004 training and D010 reference
games using their existing searches. Moves only ranks globally
below 2500. With rating uses E292's frozen contextual weighting.
No new model fitting or change to E284 strength prediction. Report
single-game MAE and signed bias, and three-game estimates by starting
band to check E293. Include the shipped Moves only control.

## Independent tests

Use E293's engine-free E289 tactical audit and largest within-player
contrast (≥5 percentage points difference). Primary endpoint is net
clear separation, +1 if the tactically cleaner game is ≥20 percentile
points ahead, −1 if reversed, zero otherwise. One paired difference
per qualifying player. Require ≥75 players, gain ≥3 percentage
points, adjusted lower bound >0 and no >2 point rise in reverse
separation. Four comparisons (two methods × two builds), paired
20,000 player bootstrap draws, seed 294, Bonferroni two-sided 5%
family. Shared games across engines. Report same-result and band
breakdowns, correct and reverse ordering, bottom and top fifths,
and how often tactically worse games are marked high or cleaner
games low. Reject increases >3 points in either error among all
qualifying pairs or in bands with ≥30 pairs.

Separately check exact avoidable mate-in-one offers and missed
mates, and observed clean piece losses (immediate opponent capture
with no adequate recapture) without engine input. Check how often
games with these events land high and low, including a same-result
comparison. These are independent chess facts, imperfect proxies
for whole-game judgments. No authority to recruit or contact
reviewers. Keep the [blind review](../E289-beginner-validation/human.md)
pending. Reviewers must remain blind to these results. No human
validation claims. All secondary diagnostics are exploratory.
