# E485 · Both warnings preserve the beginner targets but miss three costly moves

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June

**Keep both warnings experimental.** All 12 targeted Peers flags
survived. The combined change relative to E479 improved five and
worsened two main comparisons for Peers. Moves only improved three
and worsened none. Both methods still praised games containing three
confirmed declines apiece. One was severe. No production changes.

## Compare from the same starting point

The [E484](../E484-material-warning/RESULT.md) result of zero
regressions measured the second filter relative to the first.
Here each row uses all 5,118 main pairs, the same 28,050 games
below 1800 and the unfiltered E479 midpoint additions. The mate
rule checks avoidable mate on the next move. The material rule
requires an avoidable clean capture opportunity and a 0.10 loss
on both original expected-point scales at the same decision.

| Warnings applied | Added highs | Total with E377 | Added cleaner / worse | Pairs improved / worse vs start |
|---|---:|---:|---:|---:|
| Peers neither | 1,166 | 2,356 | 311 / 63 | — |
| Peers mate | 1,157 | 2,347 | 309 / 61 | 2 / 2 |
| Peers material | 1,159 | 2,349 | 311 / 60 | 3 / 0 |
| Peers both | 1,150 | 2,340 | 309 / 58 | 5 / 2 |
| Moves only neither | 874 | 2,064 | 219 / 46 | — |
| Moves only mate | 868 | 2,058 | 219 / 44 | 2 / 0 |
| Moves only material | 871 | 2,061 | 219 / 45 | 1 / 0 |
| Moves only both | 865 | 2,055 | 219 / 43 | 3 / 0 |

With both warnings, Peers retained 682 split and 468 fallback
additions. Moves only retained 484 and 381. All four policies kept
the targeted 12 and five cleaner split additions respectively at
800–999. No main beginner pair changed. For Peers at 1000–1399
in fit, three pairs improved and two worsened. At 1400–1799 two
improved. The net cleaner-minus-worse changes were +0.058 and
+0.100 percentage points, with 95% player bootstrap intervals
[−0.173, +0.345] and [0, +0.249]. Moves only had the same point
changes with intervals [0, +0.173] and [0, +0.249]. No calibration
pair changed. The combined policy clears the net requirement, but
the intermediate losses have not disappeared. Both Peers losses
come from avoiding praise in games that offered immediate mate.
The material proxy can prefer those games despite the mate.

## Audit every exposed piece in the additions

The union across both methods and all samples was 141 exposures
before the mate warning. Six occurred in games removed by that
warning. None of those six decisions had a confirmed 0.10 drop.
The remaining 135 exposures below include the supplement. No
supplement case reached the threshold. Both builds had to confirm
the decline on both scales at 500k nodes. Count only same-move hits.

| Reply following exposure | Events | Confirmed | Material warnings | Confirmed and warned | Both builds rank played move first |
|---|---:|---:|---:|---:|---:|
| Clean capture played | 72 | 5 | 4 | 4 | 29 |
| Declined | 58 | 3 | 2 | 1 | 25 |
| No reply in game | 5 | 1 | 1 | 1 | 2 |
| Total | 135 | 9 | 7 | 6 | 56 |

Peers accounted for 134 events, six of nine caught, and Moves
only for 80 events, two of five caught. The methods overlap.
Both had one warning without dual-engine confirmation, missed
two confirmed declined-capture cases and missed one severe
realized case. Three games per method retained a confirmed drop.
No beginner exposure crossed the threshold. Of the four new
confirmed events without an actual capture, three were at 1000–1399
and one at 1400–1799. The builds differed on one further binary
classification, with SF18 alone reaching 0.10.

Of the 58 actual replies declining the opportunity, in three a
specific clean capture scored at least 0.10 better on both scales
and both builds. Only one of those three coincided with a confirmed
drop on the preceding move. The material event and the reason for
a score decline can differ. This is a selected diagnostic with
related engines, not independent evidence of game quality.

## Exceptional pairs and next test

Among the 955 exceptional pairs, the added worse-game highs stayed
at nine for Peers and seven for Moves only. In each method two
also gained praise on the cleaner game. The remaining seven and
five were worse-only highs. None tied because of an old E377 high.
Existing flags on other games remain untouched. Both methods fail
the direction and full-detection requirements.

Next check every focal decision on both sides of those pairs
against matched positive controls. Include every changed comparison
and the 12 protected beginner pairs. Compare deeper whole-game
loss with and without the adverse material decisions. This can
identify disagreements with the proxy without fitting to these cases.

## Reproduction

Freeze `3f5699038d830eaa8c6e0a7bb8ac298c8262321f`, run and attempt
`df2b714f00c34232ac00c9ff4f160176/095c037a7520483d953a39a759f05bef`.
[Main](train.json) and [replay](train-replay.json) took 184.701 and
186.701 seconds. At 353 move requests per build, SF19 reused 208
and added 277 distinct searches, SF18 reused 209 and added 274.
The two builds recorded three and two exact-score recoveries.
The [receipt](train-receipt.json), normalized records, aggregates
and compressed 84,863-byte proofs matched across exports.
Four tracked JSON files total 745,662 bytes. All 657 tests and
source and engine checks passed. No protocol deviations.
