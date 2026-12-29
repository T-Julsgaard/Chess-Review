# E289 · Beginner overestimation and independent performance checks

2026-12-30 · Reproduced · [Protocol](plan.md) · [Supplement](supplement.md)
· [Full results](results.json) · [Synthetic review demo](demo.html)

**Hold both changes.** More beginner training substantially reduced
overestimation below 800, at the cost of worse predictions in the
ordinary and 1000–1799 samples. Narrower peer comparisons missed their
target. The previous performance improvement did not clear a test
based on legal moves and matched results. Independent human judgments
are still pending.

## Moves only

![Error by rating band and review engine](errors.svg)

Mean absolute error in Lichess blitz points. Each engine cell lists
**shipped / E284 / first correction / extra training**. Each matched
player supplied two games. The ordinary row uses both colors of 150
separate games. No pooling of targeted games into the ordinary result.

| Band | Players | SF19 | SF18 |
|---|---:|---|---|
| Below 800 | 65 | 455.4 / 309.7 / 270.6 / 241.5 | 429.4 / 302.7 / 268.3 / 243.7 |
| 800–999 | 35 | 467.8 / 309.8 / 287.2 / 266.6 | 455.9 / 304.7 / 284.0 / 262.3 |
| 1000–1799 | 50 | 239.7 / 204.3 / 210.4 / 220.4 | 262.4 / 203.9 / 209.9 / 219.8 |
| 1800–2199 | 15 | 279.8 / 218.8 / 220.8 / 222.8 | 251.7 / 222.1 / 224.8 / 227.3 |
| 2200–2499 | 5 | 328.2 / 276.5 / 277.1 / 278.5 | 358.3 / 307.7 / 307.7 / 307.8 |
| Ordinary | 300 | 289.2 / 227.2 / 232.3 / 239.8 | 289.2 / 223.4 / 228.1 / 234.8 |

| Below 800 versus E284 | MAE reduction (adjusted interval) | Mean signed bias, before → after | Absolute errors over 300, out of 130 |
|---|---:|---:|---:|
| SF19 first | 39.2 (20.1 to 54.9) | +295.9 → +229.9 | 64 → 52 |
| SF19 extra | 68.2 (34.0 to 97.8) | +295.9 → +153.7 | 64 → 41 |
| SF18 first | 34.4 (15.9 to 50.5) | +286.7 → +221.1 | 60 → 50 |
| SF18 extra | 59.0 (25.2 to 89.1) | +286.7 → +145.8 | 60 → 42 |

Positive bias means an estimate above the recorded rating. First fit
gains fell short of the required 50 points. Both extra fits passed
that endpoint and improved with clocks hidden (343 → 262 and 338 → 266
below 800). Subtracting the same average amount for everyone as in
the ordinary sample (about 32 points) only reduced below-800 MAE to
283 and 277. That comparison uses test averages for diagnosis only.

**Why hold it?** Relative to E284, extra training raised ordinary
error by 12.6 and 11.4 points (limit 10), and by 16.1 and 15.9 for
1000–1799 (limit 15). The middle band's mean bias fell even while
absolute error increased. Of 283 ordinary sides rated at least 1000,
sub-800 estimates rose from 0 to 7 on SF19 and 2 to 7 on SF18,
within the three-point limit. Both bands above 1799 have fewer than
30 matched players and remain unresolved. All eligible sides scored.

## With rating

For the 100 matched players below 1000, compare the top and bottom
fifths to a nominal 40 of 200 games each. The error is the sum of
absolute deviations of both shares from 20%, in percentage points.
The matched sample is selected, so deviation alone does not establish
population miscalibration.

| Method | Top | Bottom | Error |
|---|---:|---:|---:|
| SF19 shipped | 52 | 42 | 7.0 |
| SF19 E288 | 43 | 57 | 10.0 |
| SF19 local | 42 | 55 | 8.5 |
| SF18 E288 | 44 | 59 | 11.5 |
| SF18 local | 44 | 58 | 11.0 |

Against E288, the local comparison gained 1.5 points (−2.5 to 4.5)
and 0.5 points (−2.0 to 3.0). Both missed the three-point requirement
and both intervals include zero. On ordinary games, errors increased
from 6.0 to 7.7 and 7.3 to 10.0, within the five-point limit.
No abstentions. Getting 180 neighbors required reaching about 182
rating points away on average below 800 versus 24 on ordinary games.
The SF19 below-800 counts were identical under E288 and local weighting.

## Can we recognize the better game without using an engine as judge?

We held outcome fixed for each player. Of 170 pairs, 91 were losses,
77 wins and two draws. We computed [tactical events](tactics.mjs)
from legal moves alone. In 9,628 nonforced decisions there were 305
avoidable material exposures and 217 missed opportunities to take
at least three units after an immediate recapture, 498 distinct
adverse decisions after overlap. Separately, players delivered 56
mates, passed up 26 immediate mates and allowed 92 avoidable mates in
one. Mate counts do not enter the material test.

In 67 pairs the adverse-decision rates differed by at least five
percentage points. These are 41 loss pairs, 26 win pairs and no draws.
We scored how often the method ranked the game with fewer adverse
events higher, awarding half credit for a tie. The final column counts
a lead of at least 20 percentile points for that game. The Moves only
comparator ranks shipped estimates against their training reference.

| Comparison | Ordering before → after | Gain in points (adjusted interval) | Large leads before → after |
|---|---:|---:|---:|
| SF19 Moves only | 61.2% → 62.7% | 1.5 (-20.9 to 23.9) | 17 → 21 |
| SF19 context → local | 62.7% → 62.7% | 0.0 (0.0 to 0.0) | 22 → 20 |
| SF18 Moves only | 56.7% → 64.9% | 8.2 (-13.4 to 30.6) | 17 → 21 |
| SF18 context → local | 64.2% → 66.4% | 2.2 (0.0 to 8.2) | 22 → 22 |
| SF19 shipped peers → E288 | 58.2% → 62.7% | 4.5 (-4.5 to 14.9) | 20 → 22 |

No method met all three requirements of 65% ordering, five points
of improvement and a positive lower bound. On SF19 with local peers
the observed paired changes in ordering were all zero, so the bootstrap
collapsed to zero. This does not establish exact equality in new data.
See [counts by result and reverse flags](results.json) under
`independent[].byOutcome`. In particular E288 Moves only on SF19
put just 2 of 41 cleaner losses in the top fifth and 4 of 26 messier
wins in the bottom fifth. On SF18 these counts were 1 and 5.

This is a tougher, different test from [E288](../E288-performance-tails/RESULT.md).
The test label uses no review engine and cannot exploit win versus loss.
It is still a narrow material proxy. The game positions are shared,
sacrifices may be intentional, and the proxy misses strategy and
longer tactics. The earlier improvement in agreement with Stockfish
does not establish human recognition of exceptional games.

### Human review is ready for a pilot

[Protocol and assignment](human.md) · [Synthetic practice block](demo.html).
The local run produced 51 blinded blocks with three independently
ordered presentations of all 170 pairs. The coordinator key stays
separate. No ratings, identifiers, explicit results or engine verdicts
appear in the games. The moves can reveal the result. No participant
has been contacted and no judgments collected. The synthetic practice
block passed navigation, orientation, progress and export checks at
four widths. Use a separate approved protocol before participant work.

## Statistical interpretation

Paired bootstrap intervals use 10,000 resamples of players, seed 289.
Each paired unit retains both games. The original nine comparisons
and the additional two are recorded in [results](results.json).
Use the more conservative 11-comparison intervals (about 99.55% each).
The original nine-comparison intervals give the same decisions.
All strength safeguards are evaluated against E284, the previous
research model. No retuning after evaluation.

## What changed

We predicted the recorded Lichess blitz rating from the player's
moves, without supplying either rating, identities or result. Both
corrections start from [E284](../E284-high-ratings/RESULT.md). A
[new model](candidate.mjs) uses development, piece safety, opening
patterns and other board features to score resemblance to players
below 1000. Deduct at most 300 points times this score. The correction
tapers above 1200 and reaches zero at 1600 based on the estimate
without clocks. Preserve E284's bounded timing effect and floor at
400. This can only address upward bias. A false positive can undervalue
a stronger player who had a poor game.

The first fit used 20,000 D006 ordinary training sides, only 216 below
800. The ordinary validation set had **four** below 800 and 19 at
800–999. That is too few to tune against. Its beginner classification
Brier loss was .0139 versus .0117 for the training prevalence baseline.
We therefore [registered a second fit](supplement.md) before the
first held-out evaluation. Adding 1,700 targeted games brought the
below-800 count to 1,719 of 23,400 sides. The same validation set
gave .0423 versus .0395. The below-1000 training share rose from
5.6% to 18.3%, compared with 1.0% on validation. A better correction
on beginners can coexist with a worse probability score. Neither
score should be read as a calibrated probability. See the [original](development.json)
and [additional](augmented-development.json) counts.

For the known-rating method keep E288's loss score, averaging nonnegative
expected-point losses on two curves. Compare with the closest 180
D004 reference sides by recorded rating, including distance ties.
E288 instead weights all 5,682 sides with a 200-point Gaussian.
Both use midranks. These are ranks, not Elo adjustments. The shipped
SF19 peer percentile uses its original quality metric. SF18's shipped
peer path requires separate depth evidence, so only its fixed-node
research ranks are compared here. See [E288's depth diagnostic](../E288-performance-tails/depth.md).

## Evidence and reproduction

- [Protocol](plan.md) `74306049`. All 150 ordinary games and 170
  same-result pairs filled. [D009](../../datasets/D009-beginner-validation/README.md)
  `fb1f3095` contains 490 games and 810 accounts. The ordinary sample
  uses both colors. The matched sample uses the focal player twice,
  never the two opponents. Everyone belongs to one independent unit.
  All ratings below 2500, normal finishes only, same-month and clock
  rules within each pair. The sample comes from the same three months
  of Lichess blitz as the earlier studies. No time, platform or bot
  generalization. [D010](../../datasets/D010-beginner-training/README.md)
  `02e8c058` excludes every D009 player. No downloaded data.
- Fit and tactical rules `909e528f`, [supplement](supplement.md)
  `d87841ca`, [scoring](scores.mjs) and [analysis](metrics.mjs)
  `25728a59`, additional fit `aedb340f`, [searches](../../datasets/D009-beginner-validation/scores.json)
  `1f05658a`. Pilot of 12 games per build projected 7.46 minutes of
  search and 7,743,299 bytes. Total collection including admission and
  verification took 856 seconds. Each engine covered 29,375 plies at
  20,000 nodes, single-threaded cold resets with full history. Up to
  12 workers, 86,933 searches, 10,007 hits, 7,916,543 checkpoint bytes.
- [First fit](train.json) and [replay](train-replay.json),
  [additional fit](augmented.json) and [replay](augmented-replay.json),
  [held-out test](test.json) and [clean replay](replay.json).
  All three reproduced byte for byte, including the review block
  inventory. No repeated engine searches. Use the guarded snapshot
  and D006 cache. From the repository root in PowerShell

```powershell
$replay = './research/experiments/E289-beginner-validation/replay.ps1'
& $replay -Task train
& $replay -Task augmented
& $replay -Task study
```

The previous isolated branch and checkout were absent. All E289 changes
are confined to research on local main. Results and receipts are under
`research/runs/E289/`. No jobs remain active. No production changes.

**Next step.** Keep the E284 strength baseline and the shipped peer
comparison as controls. On new players, test a correction only when
multiple independent beginner indicators agree and measure harm on
1000–1799 first. For performance, obtain blinded reviewer ratings before
using either ordering or extreme flags to make a product claim.
