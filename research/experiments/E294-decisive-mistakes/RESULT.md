# E294 · Decisive mistakes and repeat beginners

2026-12-30 · Reproduced · **Keep both changes in research**

[Interactive report](report.html) · [Finding](../../findings/F038-decisive-mistakes.md)
· [Plan](plan.md) · [Matched analyses](supplement.md)
· [History check](history.md) · [D014](../../datasets/D014-beginner-triplets/README.md)

## Data and comparison

The [Lichess open database](https://database.lichess.org/) publishes
CC0 games. We collected 24 consecutive frames from a previously
unused range of the registered August 2026 archive to find players
with multiple games close together. This expands sampling within
the approved period. It cannot measure seasonal drift. Of 343,825
complete records, the sampler retained the first three eligible
games from each of 229 players with different opponents, at the same
time control. All 916 accounts were absent from the earlier panels.

59 players started below 800, compared with three in E293. We
kept the shortfall against 120. All other quotas filled. Games
are standard rated Lichess blitz with normal terminations and
opponents within 200 points. The targeted mix and short period
limit generalization. Each method uses the same 687 games.

A **drop** is a nonforced decision where engine expected points
fall from at least 0.35 to 0.10 or less. This is a fixed-budget
engine judgment. A beginner may still win. The proposed adjustment
weights later decisions at one quarter while the best move
offers at most 0.10, ending the episode at 0.25 or more. The
mistake keeps full weight. No additional engine calls are needed
for the arithmetic. This study does not time the browser extension.

For each build, [both reference scores](train.json) were computed
from 2,850 D004 training games and 300 D010 reference games.
6,300 sides per build matched the earlier numerical scores exactly.
Moves only uses the D004 reference below 2500 without the player's
rating. With rating uses E292's condition weighting, including
the expanded beginner sample. Each variation is ranked against
its own reference. Higher percentiles mean stronger game performance.
The comparison is between research methods. No shipped SF18
depth-based percentile was evaluated.

## Do later moves hide an early mistake?

Yes, in some games. The clearest signal comes from players whose
positions stayed near defeat. The stronger evidence for changing
the score is mixed. The new weighting also moved games where
a player had a genuine opportunity to recover.

Early means the first drop was within 15 nonforced decisions and
at least five more decisions followed. Stockfish 19 flagged 340
games (186 players), Stockfish 18 flagged 286 (173 players). About
84% of these games saw a later chance worth ≥0.25 by the same
engine. The player won 43.8% and 42.3% respectively. Recovery in
this report means an opportunity, regardless of what was played.
Only 15.6% and 17.8% of early drops coincided with the rule-based
material flag. The engines found at least one drop in 525 games
between them, both in 459, and agreed to within one decision on
the first drop in 361. Keep this dependence on the engine visible.

**Mean change in performance percentile from the drop to game end.**
Each cell compares equal weight → reduced weight. Prefix and final
scores use the same reference within a method. In With rating the
length and legal-choice inputs are updated at each point.

| Sample | Games SF19 / SF18 | SF19 Moves only | SF18 Moves only | SF19 With rating | SF18 With rating |
|---|---:|---:|---:|---:|---:|
| All early | 340 / 286 | +16.0 → +6.6 | +16.6 → +7.1 | +16.4 → +5.9 | +17.6 → +6.4 |
| At least ten decisions by drop | 123 / 123 | +10.2 → +0.8 | +12.6 → +4.0 | +9.2 → −0.8 | +12.5 → +3.2 |
| Later recovery opportunity | 285 / 239 | +12.1 → +4.7 | +13.7 → +6.0 | +12.5 → +3.7 | +14.5 → +4.8 |
| Five or more later near-lost decisions, no recovery | 55 / 46 | +35.9 → +16.2 | +32.0 → +12.9 | +36.8 → +17.4 | +34.0 → +14.6 |
| 10–19 decisions total | 69 / 58 | +9.5 → +4.1 | +8.8 → +4.0 | +12.1 → +3.4 | +11.8 → +2.5 |
| 20–39 decisions total | 202 / 171 | +14.5 → +4.9 | +15.7 → +5.8 | +14.4 → +3.9 | +16.3 → +5.0 |
| 40+ decisions total | 69 / 57 | +27.0 → +14.0 | +27.5 → +13.9 | +26.6 → +14.2 | +27.5 → +14.5 |

The sustained group contained 50 and 43 distinct players. All but
one game per build ended in defeat. The mean final rank in Moves
only fell from 51.0 to 36.6 and 48.8 to 34.3. With rating it fell
from 64.4 to 53.1 and 62.2 to 49.9. Top-fifth counts fell from
7 to 0 and 4 to 0 in Moves only, 12 to 3 and 10 to 5 With rating.
These are ranks among reference games. They do not give Elo.

**Limits.** Prefix ranks compare partial games with full reference
games. There were 217 and 163 prefixes with fewer than ten decisions. No prefixes had effective peer support below
30. Recalibration changes the starting percentile too. For example,
the SF19 With rating early prefix rose from 26.2 to 33.7 while
the final rank fell from 42.6 to 39.6. A smaller rebound alone
overstates how far the final score moved. Before re-ranking, raw
quality decreased on average by 0.0149 and 0.0146 in early games.
Across all games, 387 and 369 had at least one discounted move.
The weighting raised raw quality in 16 and 18 games.

**Matching.** Among early drops, compare ≥5 discounted decisions
before recovery against none. Match separately by build on rating,
starting band, drop timing and severity, expected points and a
legal-choice proxy for initial difficulty. See [calipers](supplement.md).
SF19 matched 59 pairs (46 of 105 exposed and 93 of 152 controls
unmatched), SF18 matched 53 (39 of 92 and 78 of 131 unmatched).
Each account enters once per build. Rebounds were larger for the
exposed games even after this limited matching.

| Build and method | ≥5 later near-lost decisions | None | Difference before → after |
|---|---:|---:|---:|
| SF19 Moves only | 28.9 → 12.1 | 11.9 → 5.4 | 17.0 → 6.8 |
| SF18 Moves only | 30.0 → 12.7 | 10.2 → 2.8 | 19.9 → 10.0 |
| SF19 With rating | 29.8 → 12.0 | 10.5 → 3.2 | 19.3 → 8.8 |
| SF18 With rating | 30.9 → 12.5 | 9.9 → 0.6 | 21.0 → 11.9 |

Legal move count cannot fully measure difficulty. These are
descriptive associations. Selection on a large early loss alone
can produce a rebound as more decisions enter the average.

## Does the adjustment recognize stronger games?

Use [legal board rules](audit.mjs) to count missed clean captures
and avoidable exposures of a minor piece or more. For 168 players
the largest difference among their three games was at least five
percentage points. A clear lead requires the game with the lower
issue rate to rank at least 20 percentile points higher. A reverse
lead is the same gap in the wrong direction. The primary metric
subtracts reversals from clear leads. Counts below are out of 168.
The gain is in percentage points with a 98.75% paired interval,
20,000 player bootstrap draws, seed 294, Bonferroni for four tests.
Both builds see the same players.

| Method | Clear leads | Reverse leads | Net gain and interval | Missed checks |
|---|---:|---:|---:|---|
| SF19 Moves only | 71 → 74 | 37 → 33 | +4.2 [−2.4, 10.7] | Interval, 1000–1399 |
| SF18 Moves only | 67 → 73 | 35 → 34 | +4.2 [−3.0, 11.3] | Interval |
| SF19 With rating | 73 → 83 | 38 → 34 | +8.3 [1.2, 15.5] | 800–999 |
| SF18 With rating | 74 → 80 | 39 → 37 | +4.8 [−1.8, 11.3] | Interval, 1000–1399 |

All four cleared the minimum 75 players and 3-point gain and met
the reversal limit. Only SF19 With rating excluded zero. Its
cleaner game landed in the bottom fifth in **11 of 56** pairs at
800–999, up from 9 (+3.6 points). At 1000–1399 the game with
more issues reached the top fifth in 2 of 38 pairs instead of
0 for SF19 Moves only and 5 instead of 2 for SF18 With rating.
All three exceeded the 3-point limit. A few examples drive these
failures. The 1400–1799 comparison had only 23 pairs. Below 800
there were 51 pairs. Net gains there were 0.0 and 11.8 points in
Moves only, 0.0 and 5.9 With rating. Across 177 games by those
starters the bottom fifth With rating rose from 30 to 32 on
SF19 and from 34 to 36 on SF18. Do not force a 20% quota.

### Independent checks and remaining blind review

For 84 same-outcome tactical pairs, net gains were 6.0 and 4.8
points in Moves only, 7.1 and 4.8 With rating. Separately, 89
players had a same-outcome pair with one game containing a realized
clean loss, missed mate or avoidable mate offer and the other free
of all three. Net gains favoring the event-free game were 4.5
and 1.1 points in Moves only and 4.5 on both builds With rating.
The tables below count games in the **top fifth**. Rows overlap.

| Independent event | Games | SF19 Moves only | SF18 Moves only | SF19 With rating | SF18 With rating |
|---|---:|---:|---:|---:|---:|
| Avoidably allowed mate in one | 115 | 5 → 1 | 5 → 1 | 8 → 5 | 10 → 6 |
| Missed immediate mate | 50 | 12 → 13 | 10 → 11 | 16 → 18 | 15 → 16 |
| Opponent took clean material after avoidable exposure | 265 | 18 → 15 | 16 → 14 | 30 → 27 | 28 → 29 |
| None of these | 336 | 67 → 72 | 73 → 74 | 84 → 95 | 95 → 99 |

Missing an immediate mate can leave another winning move available.
A sacrifice can also be sound. These flags are independent of
engine scores but cannot certify a whole game's quality. Of 219
eligible same-outcome pairs we prepared 210 by predeclared hash
order in 63 offline blocks (three presentations, ten pairs each).
Nine fell outside complete blocks. The replay matched the separate
coordinator key and every block. The [rubric](../E289-beginner-validation/human.md)
requires independent qualified review. No invitations, responses
or human validation. Restrict any later approved review to isolated
blocks. Do not expose keys, model ranks or aggregate results.

## What about playing strength?

Use the pre-first recorded Lichess blitz rating as a proxy for
playing strength. Across this targeted sample the shipped Moves
only single-game mean absolute errors were 370.3 and 365.7. E284
gave 275.1 and 272.7 individually, 249.4 and 245.4 when averaging
three estimates. This compares each individual game against the
same target. For shipped SF19 With rating, 52 of 687 estimates
matched the supplied rating after rounding both to 50. No player
matched all three times. This cannot diagnose any individual bot
game or the Chess.com rating scale.

The [extra experiment](history.md) used the E289 augmented model
only if at least two games suggested a deduction of ≥50 and the
mean plain E284 estimate was ≤1200. Subtract the median deduction,
with a floor of 400. No profile rating, result or tactical audit
enters that decision. The table shows three-game absolute errors
in points. Positive gain favors the history correction. Intervals
are descriptive 98.75% paired player intervals. The unrestricted
column averages E289 without requiring repeated evidence.

| SF | Starting rating | Triggered | E284 | Unrestricted | History | Gain [interval] |
|---|---|---:|---:|---:|---:|---:|
| 19 | Below 800 | 44/59 | 331.4 | 239.5 | 252.0 | 79.3 [52.4, 105.7] |
| 18 | Below 800 | 43/59 | 323.3 | 238.0 | 251.1 | 72.1 [44.0, 100.3] |
| 19 | 800–999 | 27/70 | 324.0 | 257.7 | 291.7 | 32.3 [11.3, 52.8] |
| 18 | 800–999 | 28/70 | 318.2 | 250.4 | 283.5 | 34.7 [14.3, 54.3] |
| 19 | 1000–1399 | 10/60 | 161.7 | 160.4 | 171.9 | −10.2 [−23.3, 0.5] |
| 18 | 1000–1399 | 9/60 | 161.6 | 160.5 | 167.6 | −6.0 [−18.1, 4.5] |
| 19 | 1400–1799 | 0/40 | 129.7 | 144.8 | 129.7 | 0 [0, 0] |
| 18 | 1400–1799 | 0/40 | 129.1 | 146.2 | 129.1 | 0 [0, 0] |

- Below 800, misses over 300 points fell from 31 to 16 and 31
  to 15. Without clocks MAE improved 89.7 and 81.1. Mean signed
  overestimation still reached 218 and 209 points. Only 18 and
  19 of 59 corrected estimates were below 800.
- No intermediate estimate fell below 800. The average harm in
  1000–1399 exceeded the 10-point limit on SF19 by 0.20 points.
  Both harm intervals include zero. SF18 cleared this exploratory
  screen, but the effect on ordinary traffic is unknown. The
  unrestricted approach did better for 1000–1399 while hurting
  1400–1799 by 15–17 points. Selecting only low estimates may
  target games already underestimated. This needs new data.
- The strength correction requires history. It cannot improve a
  single review by itself. A more variable performance rank cannot
  establish a player's true rating.

## Decision and next step

No performance change passed every check. Keep the two concepts
separate and retain the earlier controls. Avoid treating every
early drop as decisive. On independent development games, test
a rule that discounts only sustained near-lost sequences and
restores full credit for a genuine recovery. Check mate offers
and missed mates separately. For strength, measure errors on
both sides of the 1200 threshold and test continuous shrinkage
from repeated evidence on a broader mix of players. Protect
1000–1399 separately. Use fresh accounts for any new confirmation.
D014 is consumed.

The [offline report](report.html) contains measured aggregates
and a labeled synthetic slider. 36 Chrome checks passed across
320, 390 and 1200 px. Both search and evaluation finished. A
clean export reproduced the [results](results.json) and all
blinded files. [Run](test.json) and [replay](replay.json) took
228 and 230 seconds. No live jobs. The isolated development branch
and checkout were absent, so research stayed on local main.

## Reproduce

Registered acquisition at `5bcc3514`, [protocol](plan.md) and
archive record at `ff6573cc`, locked triplets at `30ac90da`.
The initial reference parity check distinguished negative zero
from JSON zero. `4926b12c` preserves exact numeric equality for
both. [Reference](train.json) at `d2517fb6` and [clean reference
replay](reference-replay.json) match. Additional matched checks
at `14be2182`. Comparative scoring and exploratory history rule
frozen at `01425b1a` during blind collection. No test tuning.

From the repository root in PowerShell, with the guarded snapshot
and verified D006 and D014 frame caches available, run

```powershell
$dir = 'research/experiments/E294-decisive-mistakes'
node --test "$dir/*.test.mjs"
& "./$dir/replay.ps1" -Task reference
& "./$dir/replay.ps1" -Task study
node "$dir/browser.mjs"
```

The replay scripts run the corresponding data preflight, export
committed dependencies, check registered artifact hashes, then
write to distinct directories in `research/runs/E294/`. The
reference replay checks the compressed bytes. Compare the study
result SHA-256 with [the first run](test.json). Preserve checkpoints,
receipts, and the local coordinator records separately from the
review blocks. No participant contact, transfers or production edits.
