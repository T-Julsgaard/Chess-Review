# E295 · Recovery, repeated evidence and missed mates

2026-12-30. Baseline 006b6728. [E294](../E294-decisive-mistakes/RESULT.md)
found large rebounds after sustained losses, but 84% of early drops
offered recovery. Its three-game correction helped below 800 while
harming 1000–1399. D014 is closed. Prior research branch and
checkout absent. Research only on local main. No production edits,
model selection, new human data or outreach.

## D015

[Contiguous July frames](terms.md), excluding players and games
through D014. Same E293 standard rated Lichess blitz eligibility,
normal termination, non-BOT, both below 2500 and within 200,
10+ nonforced decisions each. Hash account/month/control with
E295 prefix. First three eligible games in chronological order
at distinct times and against different opponents. No outcome
or stability filter. Use first 120 qualifying groups without
rating quotas. Then separately supplement with up to 80 below
800, 60 at 800–999, 60 at 1000–1399 and 30 at 1400–1799 by
starting rating. No replacement for shortfalls. Four unique
accounts per triplet. The general group is still restricted to
these active accounts. Do not equate it with extension traffic.
Report pooled, general alone and starting bands including all
eligible players. Slices with <30 qualifying players unresolved.

Register source hashes and membership before engine analysis.
Reuse exact cached searches through D014, same full history, cold
single-thread 20,000 nodes/query and restricted moves on Stockfish
19 and 18. Up to 12 concurrent workers. Pilot 12 games per build,
per-game verified checkpoints. Estimate 22–40 minutes including
verification, ≤40 MiB checkpoints. Stop for >1 hour projected
search, >256 MiB projected checkpoints or <4 GiB free at batch
start. Lock observations and scoring before opening results once.
Replay reference and evaluation from independent committed exports.
Retain input hashes, compact reproducible results and local receipts.

## One game

Use E294's drop, from WDL expected points ≥0.35 to ≤0.10 on a
nonforced choice. Restore full weight retrospectively for every
episode with a later nonforced recovery opportunity ≥0.25. Only
discount an unresolved final episode with at least five subsequent
nonforced decisions at ≤0.10. Weight just these decisions at 0.25,
all others at 1. This is postgame only. A later forced move or
terminal position is not itself a decision. Compare global Moves
only and E292 With rating percentiles against equal weights and
E294. Rebuild all three reference variants on the same D004 and
D010 training sides. Do not convert a rank to Elo.

Primary metric on each build for each method versus equal weight
is E294 net clear separation. Widest within-player gap in E289
adverse material rate ≥5 percentage points. +1 for cleaner game
≥20 percentile points ahead, −1 for reverse, 0 otherwise.
Require ≥75 eligible players, ≥3 percentage point gain with positive
adjusted lower bound, reversal increase ≤2 points. No increase
>3 points for cleaner game in bottom fifth or worse game in top
fifth, overall or per starting band with ≥30 pairs or general
sample with ≥30 pairs. Record same-outcome pairs and transitions,
and report games with a recovery and no new sustained drop
separately from unresolved losses. Compare raw scores as well as
ranks since recalibration alone can shift a percentile.

## Three-game strength

Use the average E284 estimate with clocks versus pre-first recorded
rating. Evaluate E294 hard history correction and one continuous
alternative. Compute three E289 augmented plain deductions, each
floored at zero. Multiply their mean by the median deduction
divided by 75 (capped at 1), then by a linear taper from full at
mean plain 1200 to zero at 1600. Subtract from the three-game mean,
floor 400. This replaces both hard gates. The 75-point scale is
a quarter of E289's maximum. No result or actual rating as input.
Report bias, MAE, >300 misses, error direction, and sensitivity
without clocks. Also compare with averaging E289 unconditionally.

Primary per build is MAE reduction below 800 versus E284. Require
≥50 starters, ≥30 points with positive adjusted lower bound,
absolute bias reduction and positive gain without clocks. Limit
MAE harm to 10 points at 800–999, 1000–1399 and 1400–1799, 5 in
the general sample. No >3 percentage point increase in sub-800
outputs separately at 1000–1399 and 1400–1799. Report how many
three-game estimates were already below target when reduced.
A positive screen is a research lead only.

Six paired primary tests share 5% family error by two-sided
Bonferroni, 20,000 whole-player bootstrap draws, seed 295.
The two builds are dependent. Report general and targeted group
sizes. Keep all secondary checks descriptive.

## Missed mates

Find every legal mate in one available but missed on the focal
side. Separately count alternatives that still force mate on the
next turn against every legal reply, immediate stalemates, and
moves giving the opponent an immediate mate. Verify these facts
by board rules without either engine. In remaining cases compare
whether both engines still see a clear win (played WDL ≥0.90)
or a serious loss of opportunity (both ≤0.50). Report everything
else separately. Count events and unique games. Classify games
by their most damaging miss, report rank extremes by category,
and never treat a missed faster mate as automatic proof of poor
play. Compare avoidably offered mates too. These are tactical
checks only. Independent blind human review is still pending.
