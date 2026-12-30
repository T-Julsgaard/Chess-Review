# E295 · How much credit should a comeback get?

2026-12-30. [Plan](plan.md) · [D015](../../datasets/D015-recovery/README.md)
· [Previous experiment](../E294-decisive-mistakes/RESULT.md)

## Today's progress in context

Seven studies from E289 through E295. Count each newly admitted
game once. E291 reused earlier observations and D011 reused 300
of D010's games for the beginner reference. Replays and two
different engine builds do not double the sample.

| Dataset | New games | Distinct accounts | Main use |
|---|---:|---:|---|
| [D009](../../datasets/D009-beginner-validation/README.md) | 490 | 810 | Same-result comparisons and ordinary games |
| [D010](../../datasets/D010-beginner-training/README.md) | 1,700 | 3,400 | Additional beginner training |
| [D011](../../datasets/D011-beginner-peers/README.md) | 400 | 800 | New peer comparison test |
| [D012](../../datasets/D012-peer-confirmation/README.md) | 500 | 1,000 | One focal beginner per game |
| [D013](../../datasets/D013-repeat-players/README.md) | 729 | 972 | Separate performance from strength |
| [D014](../../datasets/D014-beginner-triplets/README.md) | 687 | 916 | Early mistakes and history |
| [D015](../../datasets/D015-recovery/README.md) | 1,035 | 1,380 | Recovery, missed mates and general sample |
| **Total** | **5,541** | **9,278** | **Training and evaluation combined** |

Of those, 4,141 games have both engine builds' observations.
The other 1,400 contributed to training without additional searches.
We now have 2,451 games from 817 distinct three-game players.
The accounts column includes opponents. These studies have different
sampling designs. Do not pool their scores as one benchmark.
[Earlier research](../../findings/F034-beginner-peers.md) grew
the reference below 1000 from 364 to 924 performances. Independent
human ratings have yet to be collected.

## What was held out?

A new contiguous July window from the [CC0 Lichess database](https://database.lichess.org/).
Exclude all games and accounts through D014. Select 120 repeat
players first without rating quotas. Then separately enroll 75
of the planned 80 additional starters below 800, 60 at 800–999,
60 at 1000–1399 and 30 at 1400–1799. The general sample is a
check on targeted results, restricted to eligible repeat players
in one time window. It does not represent extension traffic or
different time controls.

All 345 focal players contributed their first three eligible
standard rated blitz games in the window against different opponents
on the same time control, both sides below 2500 and within 200
points. No result or stability filters. Normal finishes, no bot
titles, at least ten nonforced decisions per side. Both builds
use the same games. Starting bands include general players too.

## Two different questions

- **Performance in this game.** Moves only ranks quality against
  the D004 training reference below 2500 without using a player's
  rating. With rating uses E292's condition weighting and expanded
  reference below 1000. Rebuild each distribution on identical
  reference games. Compare equal weight, E294 and E295. E295
  reduces the weight of later near-lost decisions only if there are
  at least five after a drop with no subsequent recovery opportunity.
  All decisions in recovered episodes retain full weight. The drop
  itself always counts in full. A postgame calculation can do this
  using existing engine observations.
- **Estimated playing strength.** Target the recorded pre-first
  Lichess blitz rating. The estimate uses three games. Compare
  the average E284 prediction against the E294 hard rule and
  E295's gradual correction. The latter uses both the mean
  and median size of the beginner signal, tapering from 1200
  through 1600. It has no access to the actual rating or results.
  No inference about universal Elo, Chess.com or one bot game.

See the [registered thresholds](plan.md). All six primary tests
use paired differences at player level and 20,000 bootstrap
draws with seed 295. Each two-sided interval is 99.17% after
Bonferroni adjustment for a 5% family error rate. Other checks
are descriptive. Fewer than 30 eligible players is unresolved.

## Status

Sampling and reference reproduction complete. Search and
verification underway. Follow [D015](../../datasets/D015-recovery/README.md)
for pause and resume. Once both builds finish, lock observations
and run the one test plus independent clean replay.
