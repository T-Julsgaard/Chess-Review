# E295 · How much credit should a comeback get?

2026-12-30 · Reproduced · **Keep changes in research**

[Interactive report](report.html) · [Finding](../../findings/F039-recovery.md)
· [Plan](plan.md) · [D015](../../datasets/D015-recovery/README.md)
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

## Did game performance improve?

There is a useful signal. **All four estimates of improvement
include zero in their adjusted intervals.** No method cleared the
full test. These are comparisons of research ranks. We have no
independent human ratings.

For 227 players, the two games with the widest gap in the E289
tactical issue rate differed by at least five percentage points.
The audit counts missed clean captures and avoidable exposures.
It can misread sacrifices. A clear lead means the cleaner game
ranked ≥20 percentile points higher. A reversal means it ranked
that far lower. Net separation is the fraction with a clear lead
minus the fraction with a reversal. Counts are equal weight → E295.
Gains are percentage points versus equal weight on these same games.

| Build and method | Clear leads | Reversals | E294 gain | E295 gain [interval] |
|---|---:|---:|---:|---:|
| SF19 Moves only | 107 → 115 | 29 → 28 | 1.8 | 4.0 [−0.9, 9.3] |
| SF18 Moves only | 120 → 124 | 33 → 30 | 1.3 | 3.1 [−3.1, 9.3] |
| SF19 With rating | 115 → 123 | 33 → 32 | 1.8 | 4.0 [−1.3, 9.3] |
| SF18 With rating | 122 → 128 | 38 → 34 | 3.1 | 4.4 [−2.2, 11.5] |

All four cleared the 3-point estimate and reversal limits. In
Moves only, the cleaner game fell into the bottom fifth in 9 of
50 pairs at 1000–1399, up from 7 on both builds. That exceeds the
3-point safeguard. Both With rating comparisons passed the
extreme-score checks. The 1800–2499 slice had only 16 pairs.

- Among 67 general-sample pairs, net gains were 1.5 / 4.5 in
  Moves only and 6.0 / 7.5 With rating (SF19 / SF18).
- Among 103 same-result comparisons, net gains were 4.9 / 3.9
  and 4.9 / 2.9. With the alternative E294 event-free check in
  146 same-result pairs they were 1.4 / 2.7 and 0.0 / 3.4.
- The shipped SF19 With rating display matched the rounded input
  in 82 of 1,035 games. None of the 345 players matched it three
  times. The shipped SF18 path requires a different depth protocol.
  These data do not establish how the original bot game was scored.

### Recovery versus a sustained setback

A drop takes engine expected points from ≥0.35 to ≤0.10. A later
decision with a best move worth ≥0.25 restores full credit to the
entire episode. Only decisions with best value ≤0.10 receive
quarter weight in a sustained unresolved final episode.

A first drop within 15 decisions with at least five more decisions
occurred in 480 / 409 games. A later chance to recover arose in
85.6% / 81.9%. Of those with a chance, 92 / 85 games had a new
sustained setback. For the other 319 / 250 games, the new rule
left raw move quality identical to equal weighting. This follows
by design. Ranks can still move because the reference changed.
An opportunity to recover does not mean the player converted it.

**Mean rank rebound in games that stayed near defeat**, measured
from just after the early mistake to the final score. SF19 had
69 games from 64 players and SF18 had 73 games from 64 players.
Each column uses its own reference. The last column shows games
assigned to the top fifth under equal weight → E295.

| Build and method | Equal weight | E294 | E295 | Top fifth |
|---|---:|---:|---:|---:|
| SF19 Moves only | +38.2 | +17.3 | +16.9 | 10 → 1 |
| SF18 Moves only | +37.4 | +16.2 | +15.7 | 8 → 0 |
| SF19 With rating | +39.5 | +19.4 | +19.9 | 17 → 3 |
| SF18 With rating | +38.6 | +18.1 | +17.9 | 18 → 2 |

This repeats E294's main finding on new players. E295 preserved
most of that reduction while removing the direct discount in
recovered episodes. Short prefixes compared to full games and
selection on an early mistake can produce a rebound mechanically.
The result alone cannot certify better game judgments. Across
all drops, both engines found at least one in 686 games and one
or both found a drop in 786. The first drop agreed within one
decision in 546 games.

## What did a missed mate cost?

**144 missed mates in one occurred in 64 games from 61 players.**
[Legal reply checks](mates.mjs) use board continuations. For the
remaining positions, both builds must agree on the following
expected-point thresholds after the move. Neither an engine score
nor an immediate material flag proves the true game result.

| Most severe category first | Moves | Games assigned | Top fifth SF19 Moves / With | Top fifth SF18 Moves / With |
|---|---:|---:|---:|---:|
| Opponent could mate immediately | 0 | 0 | 0 / 0 | 0 / 0 |
| Stalemate | 3 | 3 | 0 / 1 | 0 / 1 |
| Both engines ≤0.50 | 8 | 7 | 0 / 0 | 0 / 0 |
| Other or uncertain | 1 | 1 | 0 / 0 | 0 / 0 |
| Both engines ≥0.90 | 92 | 46 | 19 / 21 | 20 / 20 |
| Mate next turn after every legal reply | 40 | 7 | 2 / 2 | 3 / 3 |

Count each missed opportunity. Assign each game once to its first
applicable row. Top-fifth counts use E295. A player can miss mate
repeatedly while retaining a win. **132 of 144 opportunities (91.7%)**
still left an immediate forced follow-up or a clear win according
to both engines. Only the forced subset has a board certificate.
The costly groups are too small to judge ranking reliability.
One stalemating game reached the top fifth With rating on both
engines. Separately, among 151 games with an avoidable mate offer,
2 / 1 reached the top fifth in Moves only and 4 / 3 With rating.
Keep exact missed-mate feedback separate from any penalty for
losing a winning advantage.

## Did the gradual strength correction help?

**The answer depends strongly on whom we measure.** Of 345 players,
141 started below 1000. Only six of the first 120 unstratified
players did. The overall targeted mix improved by 16.8 / 19.3
points, while the general sample worsened by 6.8 / 7.4. The
general intervals include zero but both estimates exceed the
5-point harm limit. The group is too small to establish typical
user impact. Starting bands include those first 120 players.

Mean absolute errors in Lichess blitz points against pre-first
rating. E284 is the three-game mean. E289 applies a deduction
each game, E294 uses a hard rule on history and E295 uses gradual
weighting. Positive gain favors E295 over E284. Only the two
below-800 gains are primary strength comparisons.

| Build and band | Players | E284 | E289 | E294 | E295 | Gain [interval] |
|---|---:|---:|---:|---:|---:|---:|
| SF19 general | 120 | 176.6 | 182.5 | 183.9 | 183.4 | −6.8 [−17.0, 2.1] |
| SF18 general | 120 | 175.4 | 183.1 | 183.5 | 182.7 | −7.4 [−17.6, 1.2] |
| SF19 below 800 | 76 | 320.8 | 243.1 | 270.6 | 252.5 | 68.3 [38.6, 94.6] |
| SF18 below 800 | 76 | 311.2 | 232.2 | 256.2 | 239.5 | 71.7 [40.9, 99.5] |
| SF19 800–999 | 65 | 271.0 | 223.5 | 254.7 | 236.6 | 34.4 [9.6, 58.4] |
| SF18 800–999 | 65 | 271.4 | 219.5 | 245.9 | 231.8 | 39.5 [15.7, 62.8] |
| SF19 1000–1399 | 90 | 193.6 | 195.5 | 210.2 | 206.4 | −12.8 [−27.2, 0.0] |
| SF18 1000–1399 | 90 | 191.1 | 191.6 | 201.0 | 200.9 | −9.8 [−24.2, 2.9] |
| SF19 1400–1799 | 78 | 146.1 | 158.7 | 148.1 | 152.3 | −6.2 [−13.6, −1.1] |
| SF18 1400–1799 | 78 | 140.5 | 155.5 | 144.8 | 146.6 | −6.1 [−13.5, −1.2] |
| SF19 1800–2499 | 36 | 201.8 | 204.4 | 201.8 | 201.9 | −0.1 [−0.5, 0.0] |
| SF18 1800–2499 | 36 | 208.1 | 211.3 | 208.1 | 208.2 | −0.1 [−0.2, 0.0] |

- Below 800, misses over 300 points fell from 46 to 27 and 41
  to 23. Mean bias remained +198 and +187. Only 23 and 24
  predictions fell below 800. No-clock gains were 86.8 and 88.0.
- SF19 missed the 10-point limit at 1000–1399. In that band,
  51 of 71 reductions helped on each build, yet aggregate error
  increased. Large mistakes can outweigh many small corrections.
  At 1400–1799, 33 and 31 of 39 reduced estimates were already
  too low. Only 6 and 8 reductions helped. One additional
  estimate in this band fell below 800 on each build.
- For a separate single-game comparison in the general sample,
  the shipped Moves only error was 281.6 / 290.6. Earlier
  research model E284 achieved 214.6 / 216.5. This is roughly
  a 24–25% reduction, predating E295. Three-game averages cannot
  be substituted into a single-game review.

## Decision and next step

No candidate cleared all registered requirements. Keep E284
as the strength control. Stop tuning global downward corrections
on enriched beginner samples. Use separate representative
development data to predict when a correction could overshoot,
including loss magnitude and uncertainty. Compare on fresh
accounts before considering deployment.

For performance, keep the recovery hypothesis for independent
blind assessment. All four point estimates improved, with
uncertainty remaining. Avoid a blanket missed-mate penalty.
[Prepared blind review](../E289-beginner-validation/human.md)
still requires review authorization and actual independent
judgments. No participants were contacted.

Both builds' observations were frozen at `8014350f`. [Scoring](test.json)
and [clean replay](replay.json) took 242 and 244 seconds and produced
identical [results](results.json). The [interactive report](report.html)
passed 48 Chrome checks across 320, 390 and 1200 px. No searches
or evaluation jobs remain.

## Reproduce

Registered acquisition at `34976305`, July inventory and protocol
at `187ebf99`, weighting code at `8f341fb8`, frozen [training
reference](train.json) and mate checks at `8e42099a`, [D015
membership](../../datasets/D015-recovery/manifest.json) at
`061f3d37`, comparative scoring and [reference replay](reference-replay.json)
at `496f7b59`. Both older quality scores matched for 6,300 training
sides on each engine. No new fitting on test players.

From the repository root in PowerShell, with the guarded snapshot
and verified D006, D014 and D015 frame caches available, run

```powershell
$dir = 'research/experiments/E295-recovery'
node --test "$dir/*.test.mjs"
& "./$dir/replay.ps1" -Task reference
& "./$dir/replay.ps1" -Task study
node "$dir/browser.mjs"
```

The replay scripts run the corresponding data preflight, export
committed dependencies, check registered inputs and write to
distinct paths under `research/runs/E295/`. The reference replay
checks its compressed bytes. Compare the study result SHA-256
with [the first run](test.json). Preserve checkpoints and receipts.
The prior isolated research branch and checkout were absent.
Research stayed on local main. No deployment, outreach or human
validation.
