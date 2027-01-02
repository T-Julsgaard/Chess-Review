# E486 · Whole-game loss favors many of the disputed flags

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June

**Deeper analysis supports 10 of 12 targeted beginner comparisons
and many disputed intermediate flags. It also supports both
intermediate regression concerns.** A material count alone cannot
settle a whole-game judgment. Keep the existing gates and record
the disagreement. No changes to the extension or scores.

## What was compared

The 41 distinct players contributed two games apiece and 2,184
nonforced decisions. One game in each pair was cleaner according
to the corrected material proxy. The other had a higher rate of
avoidable exposures or missed clean captures. The disputed cases
are the nine exceptional pairs where [E485](../E485-exposure-audit/RESULT.md)
added praise on the latter side in Peers. The seven Moves only
cases were a subset. Both methods praised both games in two cases.
For comparisons below use “praised” for the game receiving the
specified addition. A comparison does not imply the other game
had a low flag.

For every evaluated decision each engine searched the position
at 500,000 nodes, restricting to the played move when needed.
Compute nonnegative expected-point loss on WDL and the fixed curve,
averaging over decisions in each game. Require agreement in all
four measurements to declare a preferred game. “Split” includes
partial ties. No primary comparison was tied on all four. Overall
preference does not establish that a game met a high absolute bar.

| Selected comparisons | Pairs | Lower average loss in praised game | Lower in other game | Split | Praised game also wins on substantial error rate and worst drop |
|---|---:|---:|---:|---:|---:|
| Peers 800–999 targets | 12 | 10 | 1 | 1 | 10 |
| Peers disputed, only one praised | 7 | 5 | 1 | 1 | 5 |
| Moves only disputed, only one praised | 5 | 4 | 1 | 0 | 4 |
| Peers cleaner-only controls | 9 | 8 | 0 | 1 | 8 |
| Moves only cleaner-only controls | 7 | 6 | 1 | 0 | 6 |

The two dual-praise pairs had mixed primary evidence. Their
substantial error rates and worst drops both favored the cleaner
game. All controls matched the same band and sample without
reuse within method. The controls and groups across methods can
overlap. The largest group above has only 12 observations.

## Beginner and intermediate evidence

Of the 12 targets, seven of eight fit and three of four calibration
pairs favored the cleaner, praised game. The contrary result was
in fit, the split in calibration. The praised sides had six
substantial drops in 314 decisions (1.9%), including one severe
drop. The other games had 40 in 262 decisions (15.3%), including
17 severe. Removing every adverse material decision from each
game still favored the praised game in nine, the other in one and
split in two. These pooled counts describe decisions. The primary
comparison gives each pair one vote.

Among the nine disputed pairs, eight were intermediate. On the
primary average the flagged, higher-material-error game was better
in four of those eight, worse in one, and mixed in three. The
remaining pair was in 800–999 calibration and favored that flagged
game. Across all nine, just one of 24 material events on the
disputed side was also a substantial engine loss. The cleaner
games had 21 substantial declines in 302 decisions versus six in
189 on the disputed side. Among the seven Peers single-praise
disputes, the largest single drop favored the praised side in all
seven, and in five the mean still favored it after removing
material events. The praised games were often shorter. This
selected sample cannot separate game length, difficulty and skill.

## Did the warning changes help?

Compare every main pair where removing added highs changed the
pairwise difference between E479 and E485. A proxy improvement
means the warning removed praise on the side the material test
ranked worse. A proxy regression removed praise on its cleaner
side. Compare the deeper mean independently of that designation.

| Change in proxy ordering | Pairs | Removed game had higher loss | Removed game had lower loss | Split |
|---|---:|---:|---:|---:|
| Peers improved | 5 | 3 | 1 | 1 |
| Peers worsened | 2 | 0 | 2 | 0 |
| Moves only improved | 3 | 1 | 1 | 1 |
| Moves only worsened | 0 | 0 | 0 | 0 |

In **both Peers regressions**, the removed side also won on
substantial error rate and worst drop. Its 79 decisions had three
substantial declines, none severe. The counterparts had nine in
51 decisions, four severe. The original warning was for allowing
immediate mate. A better average can coexist with a decisive
mistake. Do not waive that warning solely on average performance.

Next audit whether the mate warnings removed praise for throwing
away a viable position or for shortening an already forced loss.
Check both builds at the same move using the retained searches,
report uncertain evaluations separately and keep the original
warnings visible. A separate human reference remains needed.
No selected comparison can certify rating calibration or release
readiness.

## Verification

Frozen source `78fc0feaed5eda385a6654921e6ece033be63d58`, run
and attempt `e8abc1d15df84120bc066190713fd580/8710005b4233409ea617e7d76883b03f`.
[Main](train.json) and [replay](train-replay.json) took 990.383
and 942.129 seconds respectively. SF19 required 3,294 distinct
searches with 28 recoveries, SF18 3,285 with 26. Each reused 31
exact prior searches per pass. The [receipt](train-receipt.json),
normalized records, aggregated findings and 614,603-byte compressed
proof matched. Both reproduced the preceding six analyses. Four
tracked JSON files total 285,040 bytes. All 662 tests, source checks
and engine hash checks passed. No protocol deviations.
