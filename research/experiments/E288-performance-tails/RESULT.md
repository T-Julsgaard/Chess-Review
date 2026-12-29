# E288 · Two games, one player

2026-12-30 · Reproduced · [Explore by rating and method](report.html)
· [Protocol](plan.md) · [Results](results.json)

**Continue the Moves only performance rank in research. Retain the
current peer comparison.** Both Moves only comparisons cleared the
overall checks. The SF19 peer comparison did not. No promotion or
general claim across methods. All 200 pairs had support. We measured
a difference in performance ranks, not a change in Elo accuracy.

## Did the review distinguish the two games?

One win and one loss by the same player at the same time control.
For the primary comparison the other engine also had to find at least
0.03 less mean expected-points loss per nonforced decision in the win.
Success means the win ranked at least 20 percentile points above the
loss. We evaluated precisely the same players for each current versus
proposed comparison. The qualifying players can differ across engines.

| Method | Current | Proposed | Gained / lost | Change in percentage points (98.34% interval) |
|---|---:|---:|---:|---:|
| With rating SF19 | 80/85 | 81/85 | 3 / 2 | +1.2 (-4.7 to +8.2) |
| Moves only SF19 | 44/85 | 77/85 | 34 / 1 | +38.8 (+25.9 to +51.8) |
| Moves only SF18 | 38/84 | 74/84 | 37 / 1 | +42.9 (+29.8 to +56.0) |

Required ≥50 pairs, gain ≥5 points and lower bound above zero.
10,000 paired bootstrap draws per contrast, whole players, seed 288,
Bonferroni for three. SF19 with rating was already near the ceiling.
The difference is inconclusive. The primary condition favors agreement
with WDL loss, an input shared by both engines. The builds are related.
The test cannot establish independent human judgments.

**Can a loss be the better game?** Reverse the direction of the same
0.03 criterion. SF19 Moves only put the loss ahead by ≥20 points in
22/29 versus 5/29 currently. SF18 did so in 21/32 versus 7/32.
SF19 with rating fell from 25/29 to 23/29. Where the other engine saw
less than 0.01 difference, the number of large *win* leads fell from
16 to 5 of 29 and 14 to 7 of 32 for Moves only. These are descriptive
checks. A game result never entered the proposed score.

## Extreme flags across all 200 players

Top and bottom fifths refer to the training reference. Counts show
current → proposed. Each player supplies one win and one loss.
The last two columns measure disagreement with outcome, which can
reflect genuinely good play in a loss or poor play in a win.

| Method | Win higher | Win high | Loss low | Both | Win low | Loss high |
|---|---:|---:|---:|---:|---:|---:|
| With rating SF19 | 132 → 141 | 56 → 63 | 57 → 67 | 14 → 16 | 27 → 29 | 17 → 8 |
| Moves only SF19 | 139 → 142 | 41 → 59 | 94 → 77 | 9 → 18 | 46 → 33 | 14 → 5 |
| Moves only SF18 | 126 → 143 | 34 → 54 | 87 → 76 | 9 → 15 | 55 → 34 | 13 → 6 |

On SF19 Moves only, **fewer losses landed in the bottom fifth** even
as more players showed both extremes. Below 800, bottom-fifth wins
fell from 18 to 8 of 30, but win-above-loss ordering also declined
from 21 to 19. At 1000–1799, SF19 top-fifth wins rose from 16 to 28
of 90 while ordering stayed at 62. The counts do not measure verified
exceptional games. All three comparisons passed the coverage, opposite
flag and ordering safeguards. The 10 pairs at 2200–2499 are unresolved.

The engines agreed on the same extreme in 152/192 cases flagged by
either proposed Moves only rank, versus 165/219 using the current
estimates. Proposed context gave 148/186. Raw mean WDL loss alone
favored the win in 131 and 129 pairs for SF19 and SF18. The rounded
account rating alone favored it in 30. SF18 fixed-node context
favored it in 143. Its shipped peer path needs depth data, evaluated
[separately](depth.md).

## Recorded strength and the appearance of a frozen estimate

Raw Moves only error in rating points. Each cell gives mean absolute
error / signed bias (prediction minus header). Both games count.
E284 uses available clocks. These are secondary checks on selected
players, with no claim about all blitz users.

| Band | Players | Current SF19 | E284 SF19 | Current SF18 | E284 SF18 |
|---|---:|---:|---:|---:|---:|
| Below 800 | 30 | 499 / +493 | 390 / +381 | 469 / +447 | 378 / +368 |
| 800–999 | 30 | 355 / +323 | 265 / +260 | 355 / +308 | 266 / +257 |
| 1000–1799 | 90 | 265 / +43 | 216 / +34 | 266 / +41 | 214 / +32 |
| 1800–2199 | 40 | 317 / -272 | 263 / -241 | 303 / -254 | 263 / -240 |
| 2200–2499 | 10 | 522 / -492 | 377 / -370 | 503 / -491 | 378 / -374 |
| All (enriched) | 200 | 337 / +63 | 267 / +45 | 329 / +56 | 264 / +42 |

E284 brought predictions closer to account ratings while its rounded
estimate favored the win only 104/200 times on SF19 and 105/200 on
SF18 (current 134 and 122). The goals differ. Use performance ranks
to describe a game and validate strength separately. Bias below 800
is still several hundred points.

In the 400 focal games the shipped estimate and header landed in the
same nearest-50 band 46 times with SF19 context, 15 with SF19 Moves
only and 21 with SF18 Moves only. E284 gave 21 and 19. The shipped
context result is rating-anchored by design. It went above the header
in 113 wins and below it in 111 losses after rounding. No fallback
was needed here. These observations cannot tell us what happened in
a specific bot review or how common that complaint is.

## Design, cost and replay

- [Protocol](plan.md) `5506674f`. [D008](../../datasets/D008-performance-tails/README.md)
  `c195a986` contains 200 focal players and 400 distinct opponents.
  Each focal player won and lost once, with the same clock rules and
  month, within 50 rating points of themselves and 200 of each opponent.
  All ratings below 2500. No repeated person across pairs. New players
  from the same three months of Lichess blitz as prior work.
  Normal decisive finishes only. Deliberate enrichment for beginners
  and repeat players prevents inference about the extension audience.
- [Scores](scores.mjs) `780b2579` average nonnegative per-decision
  losses from two expected-points curves (WDL and calibrated position
  evaluation). Lower loss ranks higher. [Reference](train.json) and
  [tests](measure.test.mjs) `f37f7b44`. Use 5,682 below-2500 training
  sides from 2,850 D004 games per build. Give equal weight in Moves
  only. For context use Gaussian rating weights with bandwidth 200,
  requiring at least 30 effective sides. Midrank ties. The shipped
  Moves only and E284 estimates get their own ranks against that same
  training population for comparison. The extension displays points.
  Both models saw training data, so the reference ranks are empirical.
- [Search inventory](../../datasets/D008-performance-tails/scores.json)
  `849c1387`. Two cold single-thread builds at 20,000 nodes, full
  history and played-move restrictions. Pilot of 12 games per build
  projected 5.77 minutes of search and 6,340,413 bytes. Actual wall
  time 631 seconds including admission, cache checks and verification.
  12 workers, 24,372 plies per build, 72,263 searches, 8,147 hits and
  6,614,567 bytes of checkpoints. All 800 reviews completed.
- The [reference replay](reference-replay.json) reproduced the compressed
  reference byte for byte. The [test](test.json) and [clean replay](replay.json)
  produced identical [aggregate results](results.json), as did the
  depth check. These replays start from registered observations.
  Commands below assume the guarded snapshot and existing D006 cache.
  Run receipts and outputs are under `research/runs/E288/`. The usual
  isolated branch and checkout were absent. All work is scoped to
  research on local main. No production edits or data acquisition.

```powershell
$replay = './research/experiments/E288-performance-tails/replay.ps1'
& $replay -Task reference
& $replay -Task depth
& $replay -Task study
```

**Resume state.** Complete. No workers remain. No tuning on D008.
The [offline report](report.html) covers all rating bands and both
methods, with 72 [browser checks](browser.mjs) across four widths.
Next compare performance ranks against blinded judgments, including
strong losses, weak wins and matched draws. Prioritize below 1800.
Investigate beginner overprediction separately on new players before
changing strength estimates. Keep 2500+ outside the optimization target.
