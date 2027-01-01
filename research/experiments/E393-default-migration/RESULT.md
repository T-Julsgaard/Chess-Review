# E393 · What would change from the current Stockfish 18 review?

2027-01-01 · [Design](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Keep both changes in research.** Against SF18, replacing the engine
and the Peers formula together produced fewer large swings than an
engine switch alone. The E315 Moves only estimate reduced average
error for most rating groups on these development games. It still
pushed many estimates lower when they were already low.

These are two different questions. Peers uses the recorded rating,
so the comparison measures movement only. Moves only estimates
strength without seeing the header. Its error uses the exact pregame
blitz rating, which cannot measure the quality of that performance.

## Peers on the same player-games

Compare displays with SF18 depth 16 on 1,276 games, both colors.
Below 2500 all 2,549 sides supported all three comparisons. A large
swing is at least 300 points in either direction.

| Below 2500 | Sides | SF18 to SF19 current | SF19 current to RMS | SF18 to SF19 RMS |
|---|---:|---:|---:|---:|
| Training | 1,876 | 486 | 390 | 270 |
| Validation | 673 | 209 | 128 | 102 |
| Combined | 2,549 | 695 | 518 | 372 |

Large swings from SF18 fell from 27.3% to 14.6%. RMS removed 506,
introduced 183, and kept 189 large, including 17 in the opposite
direction. Below 2000, the counts were 604 and 331 among 2,204.
Smaller changes do not establish which rating better describes the
game. Use the independent [ordering checks](../E335-peer-confirmation/RESULT.md)
and [controlled mistakes](../E391-terminal-choice/RESULT.md) separately.

## Moves only on the same player-games

Both builds use fixed 20,000-node evidence. Report mean absolute
errors on the 50-point grid, and counts where an SF18 estimate at or
below the recorded rating fell further with SF19 E315 direct.

| Group | Sides | SF18 | SF19 current | SF19 direct | Further cuts |
|---|---:|---:|---:|---:|---:|
| Below 2500, train | 5,682 | 284.7 | 284.9 | 219.5 | 959 |
| Below 2500, validation | 1,795 | 286.5 | 281.9 | 224.6 | 291 |
| Below 2500, combined | 7,477 | 285.1 | 284.2 | 220.7 | 1,250 |
| Below 2000, combined | 6,548 | 279.1 | 277.7 | 202.6 | 849 |
| Below 800 | 106 | 463.3 | 452.5 | 389.6 | 0 |
| 800–999 | 357 | 443.4 | 452.4 | 308.4 | 0 |
| 1000–1399 | 1,812 | 324.4 | 321.6 | 207.7 | 46 |
| 1400–1799 | 2,926 | 240.9 | 238.1 | 167.6 | 407 |
| 1800–1999 | 1,347 | 243.4 | 244.6 | 229.3 | 396 |
| 2000–2499 | 929 | 327.1 | 330.0 | 347.8 | 401 |

Of 7,477 sides, 4,263 moved closer, 583 had unchanged absolute error
and 2,631 got worse, including 1,698 by at least 100. In validation
alone, 413 of 1,795 worsened by at least 100. Among 21 validation
sides below 800 this happened five times. Zero further cuts in the
lowest bands does not protect against raising an overestimate.

Switching builds alone gave 1,257 further cuts including ties
([E310](../E310-engine-switch/RESULT.md) reported 1,254 strictly low).
The similar total under direct conceals 654 new cases and 661 resolved,
with 596 persisting. Before rounding, the full switch reduced mean
error from 284.8 to 220.7 and gave 1,439 further cuts. No individual
safety claim follows.

## Limits and replay

E283, an input to direct, used these training games and validation
for selection. Both roles are exposed. A side is a player in a game,
not an independent person. The two sides can share positions. Do not
interpret these changes as out-of-sample improvement. A paired
migration check cannot replace the independent history safeguards.

At `db41581f`, two clean one-CPU exports took 156 and 151 seconds
for study execution. They reproduced E310, verified the six D004
development score archives, five fitted inputs, source and training
receipts, and matched observation, projection and result hashes.
No new games, searches, test scores, training or production changes.
