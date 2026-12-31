# E324 · Peer percentile visibility

2026-12-31 · [Protocol](plan.md) · [Aggregates](results.json) · [Run](main.json) · [Replay](replay.json)

**Keep the percentile out of the tie-breaking rule.** Below 2000, two
games by the same player had the same smaller-swing estimate in 39
tactical comparisons. The integer percentile favored the cleaner game
12 times, reversed the tactical order 23 times and still tied four
times. The sample was too small for the planned conclusion. Across all
416 comparisons, displaying the percentile reduced agreement by 2.49
percentage points (descriptive 95% interval −4.60 to −0.44).

## What users might see

The [E313](../E313-narrow-peers/RESULT.md) smaller-swing rule tapers
decisions with very little remaining opportunity, preserves the first
50 points of movement and halves additional movement. The alternative
uses the same comparison with similarly rated games, shown on a 1–99
percentile scale. All methods use the same frozen SF19 Lite searches.

Among the 741 sampled general players starting below 2000, the
smaller-swing estimate matched the rounded pregame account rating in
6.94% of games. Its three displayed estimates were identical for 0.96%
of players. For the existing SF19 Peers method the respective rates were
9.09% and 0.98%. No three integer .05 percentiles were identical within
a player. These are weighted figures for this sample of active Lichess
blitz players. They cannot establish why a specific user saw an unchanged
estimate, how the extension behaves against bots or whether a visible
difference is meaningful.

## Cleaner game agreement

Select the largest gap in the rate of adverse legal decisions within
each triple, requiring at least five percentage points. The
[legal audit](../E294-decisive-mistakes/audit.mjs) uses no engine
evaluation, account, result or model prediction. It can miss strategic
errors and misread sacrifices. The reference measures tactical events.
It cannot establish deserved Elo or substitute for human review.

Below 2000, 416 players produced an eligible pair, all supported in
both conditions. Each cleaner game ranked higher earns one point, a tie
earns half. Counts are observed players. Rates restore the D024 general
sampling mix. Fixed means every comparison uses the rating before game
one, while the actual condition uses each game's own pregame rating.

| Method | Higher | Tied | Reversed | Weighted agreement |
|---|---:|---:|---:|---:|
| Account only | 42 | 319 | 55 | 48.46% |
| Existing SF19 Peers | 240 | 21 | 155 | 59.39% |
| Existing peer percentile, integer | 248 | 4 | 164 | 58.88% |
| Hard ending cutoff | 263 | 13 | 140 | 62.84% |
| Narrow .05 | 249 | 24 | 143 | 60.87% |
| Narrow .05, smaller swings | 246 | 39 | 131 | 62.12% |
| Narrow .05 percentile, exact | 258 | 0 | 158 | 59.25% |
| Narrow .05 percentile, integer | 256 | 6 | 154 | 59.63% |

On the 39 smaller-swing ties, weighted correct resolutions reached
25.19% and reversals 68.83%, a net of −43.64 points. Holding the rating
fixed gave the same net on those exact pairs. Among previously untied
pairs, one correct ordering flipped to incorrect and none flipped from
incorrect to correct. The integer percentile disagreed with the legal
ordering in 39.94% overall versus 33.04% for smaller swings. The weighted
share tied dropped from 9.68% to 0.87%. The extra precision of the
unrounded percentile did not improve overall agreement.

On a different subset, the 21 ties on existing SF19 Peers, the .05
integer percentile favored the cleaner game 13 times, reversed seven
and tied once. That changes both the quality measure and the display,
with an effective sample size of only 11.6. It cannot isolate a display
benefit.

| Comparison | Pairs | Existing | Smaller swings | Integer percentile |
|---|---:|---:|---:|---:|
| Main, actual rating | 416 | 59.39% | 62.12% | 59.63% |
| Main, fixed rating | 416 | 59.52% | 61.14% | 59.63% |
| Same result | 174 | 53.12% | 55.85% | 51.63% |
| Exceptional tactical gap | 70 | 58.63% | 63.49% | 62.02% |
| Mating finish vs missed or offered mate | 106 | 59.88% | 60.71% | 60.99% |
| Realized material loss, same result | 178 | 54.75% | 55.55% | 53.85% |

Checks overlap and use actual ratings unless marked fixed. Holding the
rating fixed changed 2.11% of smaller-swing pair orders and zero integer
.05 percentile orders. Opposite tail flags occurred on 8.94% of pairs
for smaller swings versus 15.79% for the displayed percentile. The two
thresholds have different meanings (300 points versus outer deciles).

## Limits and decision

The [E321](../E321-sf19-histories/RESULT.md) test set had already been
examined. This replay used all 877 histories (2,631 games), including
794 general players and 83 supplements below 800. Each general player
has the original inverse sampling weight. Supplements appear only in
the combined below-800 breakdown. All games were supported in both
conditions. The smallest effective reference size across general and
supplemental games was 132.7 sides. The 416 primary pairs had effective
size 269.2. The tied subset fell below both minimums of 50 observed
and 30 effective pairs, with 39 and 25.7 respectively. One reporting
stratum contributed a single tie, so its presence suppresses the net
resolution interval. **The preregistered screen is unresolved.** The
point estimates are unfavorable and the lower agreement bound misses
the −2 point margin. No threshold was relaxed.

No display, scoring or engine changes follow. A useful next test would
compare explicit descriptions of similar game quality against showing
small numerical differences, using independent blinded reviewers.

## Reproduction

From the repository root with the approved E281 source and the E297
prior and E321 frame caches available, run

```powershell
research/experiments/E324-peer-visibility/replay.ps1 -Revision 9b1cdaa06ed0baa1d249b31cace75b484727d433
```

Two clean exports passed test preflight (185 artifacts each), seven
synthetic checks each, E321 membership and E313 model verification.
The scorer checked 81,465 eligible focal decisions, 83,219 skipped
plies and 132,938 stored queries. All 38 scheduled comparisons against
the E313 scorer matched. No new searches or fitting. One worker,
Node v26.13.0, 5,000 paired fixed-mix player bootstrap draws, seed 324.
Study times were 89.525 and 85.582 seconds, peak memory 589,540 KiB.
The matched aggregate SHA-256 is
`0786475c4532dacc08edf9ff57b0069ea6705797011de4ef6406e1e2cf49dafb`.
Aggregate and two run manifests total 439,510 bytes within the 1 MiB
target. Additional checks verified both receipt hashes, all rank and
transition totals and weighted agreement identities. No protocol
deviations.
