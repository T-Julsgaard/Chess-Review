# E384 · Two earlier games rarely give a stable comparison

2027-01-01 · [Plan](plan.md) · [Results](transfer-results.json) · [Main](transfer.json) · [Replay](transfer-replay.json)

**Stop after D018.** In 1,070 general histories below 2000, Stockfish
19 Lite supported a directional comparison for only 15 people.
Stockfish 18 agreed on eight. There were no opposite directions,
but abstentions left every retention rate below the required 70%.
Each direction needed at least 40 players per build. The larger
D026 panel remained closed for this study.

## What was compared

Count large losses relative to opportunities under two evaluation
scales. Require game three to differ from **each** earlier game
by at least five percentage points in the same direction on **both**
scales. The three games must have enough comparable opportunities.
The recorded starts were ordered. The games need not be consecutive.
The measure does not imply a trend or a change in playing strength.

| Build | Fewer losses | More losses | Insufficient opportunities | Imbalanced games | Mixed / tied / small differences |
| --- | ---: | ---: | ---: | ---: | ---: |
| 18 | 6 | 7 | 188 | 818 | 31 / 5 / 15 |
| 19 Lite | 6 | 9 | 206 | 808 | 25 / 3 / 13 |

Both engines agreed on four of six fewer-loss comparisons. For
more losses, the same four shared cases represent 4/7 from 18 and
4/9 from 19. The four fewer cases and four more cases are distinct.
Limits for these ratios were withheld for insufficient support.
Of 56 general players below 1000, 19 produced no direction. Even
the expanded samples yielded just one comparison in 147 below 800
and one in 199 at 800–999 per engine, with none shared.

## What prevents a personal explanation

* Comparing game three only to game one or only to game two gave
  88 or 98 directional calls with 19. Of these, 73 or 83 dropped
  away with both references required. The two one-prior directions
  never directly conflicted below 2000. Most of the lost coverage
  came from requiring comparable games.
* Rotating the target among all three games gave 18 fewer-loss and
  20 more-loss calls in 3,210 assignments with 19. The observed
  frequencies on game three differed from those rates by 0.00
  [−0.34, +0.37] and +0.22 [−0.19, +0.65] percentage points.
  Both intervals include zero. These rotations illustrate a
  random-order comparison, without assuming real order is random.
* In the four shared more-loss cases, the engines agreed on 48
  of 59 incident plies identified by either. They shared **zero
  of 23 pivotal plies** where removing one incident changed the
  comparison. In the four shared fewer-loss cases these counts
  were 54/78 and 5/8. This holds positions and opportunity counts
  fixed. It cannot say how the games would have continued.
* In 19's six fewer-loss cases the separate legal check was
  unresolved all six times. Of the nine more-loss cases, it
  confirmed three and left six unresolved. Do not treat this
  diagnostic as independent human judgment.

## Verification

Two isolated exports at `42175aab` took 176.21 and 184.83 seconds.
Both verified the same 1,720 histories, 5,160 games and 165,841
nonforced focal decisions per engine. The run records, receipts,
observation and result hashes matched. Seven synthetic tests passed
per export. All evidence came from retained observations. No new
searches, player history collection or production changes.
