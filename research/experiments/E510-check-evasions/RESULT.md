# E510 · Mistakes when escaping check are too rare to require

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June fit

**Reject the mandatory mistake filter.** Even if we knew which
reductions were safe and their ideal sizes, requiring this mistake
would rule out too many beginners to meet either target. Given
similar overall errors, exposure and E503 predictions, making
the mistake did not reliably identify the safer cut.

## What was observed

The two variants shared most players. Replay 3,661 distinct
three-game histories (10,983 games) with saved SF19 Lite 20,000-node
evidence. The primary timed variant had 312,102 nonforced decisions,
20,559 while in check. In 7,665 of these a legal alternative could
allow immediate mate or an uncompensated nonpawn capture and the top
engine reply avoided both. Players chose an exposed reply 706 times.
Only 149 also lost at least 0.10 expected points on both scales.
This short tactical test cannot evaluate every sacrifice.

| Timed rating band | Eligible players | With a choice | With a costly exposed reply | Safe first cuts among those | Already low or equal on display |
| --- | ---: | ---: | ---: | ---: | ---: |
| Below 800 | 58 | 52 | 5 | 5 | 0 |
| 800–999 | 316 | 277 | 21 | 21 | 0 |
| 1000–1399 | 1,750 | 1,414 | 76 | 52 | 21 |
| 1400–1799 | 1,194 | 927 | 34 | 0 | 34 |
| All bands | 3,519 | 2,828 | 137 | 78 | 56 |

A safe first cut from rank R avoids a low start and a rounded tie
and worsens neither raw nor displayed error against the exact blitz
rating before game three. The model cannot see the true band.
All 26 flagged beginners could safely take the first step, but so
could only 52 of 110 flagged intermediate players. In the 1400–1799
band every flagged estimate was already low or equal on display.

## Could ideal use of this evidence meet the targets?

Include all 10,000 general June histories in the assessment, including
unchanged players. B averages three E315 estimates. Report reductions
in average absolute error from B. Each ceiling chooses the best
protected depth from E414 R toward E321 H separately by scale and
player, using the answers. The targets are half of H's gain.

| Required evidence | Below 800 display / raw | 800–999 display / raw |
| --- | ---: | ---: |
| Target | 87.63 / 90.05 | 67.47 / 68.73 |
| Timed rank alone | 26.19 / 25.87 | 18.63 / 20.13 |
| Timed costly exposure | 40.48 / 40.72 | 28.41 / 29.61 |
| Timed opportunity alone | 167.46 / 170.09 | 138.25 / 138.78 |
| Timed unrestricted | 180.16 / 184.32 | 153.60 / 154.52 |
| Plain costly exposure | 31.75 / 33.84 | 18.71 / 20.18 |
| Plain opportunity alone | 160.32 / 165.68 | 134.19 / 135.75 |
| Plain unrestricted | 177.78 / 182.84 | 151.33 / 154.52 |

Only requiring an opportunity leaves enough coverage among these two
filters. That ceiling provides no way to choose the right players.
The unfiltered timed results match [E505](../E505-depth-capacity/RESULT.md).

## Matched comparisons

Of 122 timed pairs, 57 had exactly one safe cut. A costly exposed
response identified it in 26 (45.61%, 95% interval 33.33–57.89%).
E503 identified it in 56.14%. The paired difference was −10.53
percentage points [−28.07, 8.77]. Plain yielded 31 of 61 among
130 pairs (50.82% versus 54.10%, difference −3.28 points
[−21.31, 14.75]). Each analysis had only 13 discordant pairs
involving a beginner, below 20 required. Intervals use 5,000
paired resamples conditional on the matched sample. Neither variant
qualifies for a fit.

## Reproduction and pause

[Main](train.json), [replay](train-replay.json) and [receipt](train-receipt.json)
at `undefined`, run
`4ea3f4411e564ffaa567c771728bea79`. The first 36 histories projected
689 and 719 seconds with the allowance. Actual single-CPU study
times were 96.814 and 94.845 seconds. Both 71,036-byte ignored
counter archives matched, as did receipts, aggregates and normalized
records. The four retained JSON files total 136,044 bytes. All 100
focused tests passed. No protocol deviations, fresh games, new
engine work, release or production edits.

Paused at the owner's request after this study. If resumed, first
test whether successful defenses across several types of threats
provide enough coverage and incremental predictive information.
Keep the existing rank baseline and intermediate protections.
