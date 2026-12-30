# E312 · What happened to the 852 lower estimates?

2026-12-31 · [Interactive comparison](report.html) · [Plan](plan.md) · [Results](results.json) · [Fitted peers](models.json.gz)

**Keep the gradual weighting idea for further testing. Reject all three
display rules for release.** Among 55,183 observed best-move additions,
the old cutoff lowered 164 displays. Both gradual versions lowered zero.
Scaling the rating adjustment to 75% reduced the number of further cuts
by 38.4%, with worse game ranking in several groups. A direct floor had
a new failure mode. No extension changes.

## Where the cuts came from

The denominator is 2,847 games in which existing SF19 Peers was already
below the recorded rating after rounding both to 50. Of these, the E311
hard cutoff lowered 852 further, affecting **729 players**. This compares
two models on the same game. It does not show 852 errors.

* **809 of 852** were already lower under full-game accuracy without the
  ending rule. The hard model introduced 43 cuts and removed 57 compared
  with full accuracy. The smaller net difference of 14 hides this turnover.
* Only **119 of 852** had a qualifying lost ending. Another 681 had
  some opportunity below .35 without meeting the strict ending criteria.
  The remaining 52 had full weight throughout. Separately, 601 of the 852
  contained a decisive drop followed by at least one later decision with
  best expected points ≥.25. These recoveries overlap the other counts.
* Holding the full-game quality fixed and swapping in the hard model's
  fitted peers removed 46 cuts, bringing 866 to 820. Applying the cutoff
  with that same peer pool added 44 and removed 12, giving 852. This is
  a diagnostic decomposition. Changing the peer distribution alone can
  change estimates even in games with no qualifying ending.
* With WDL unchanged, refitting on the same training pool produced 1,696
  cuts, of which only 125 were at least 100 points. With the hard model
  666 cuts reached 100 points. Frequency and size tell different stories.

## How the alternatives behaved

Gradual uses a fixed weight for each move based on the chances available
**before** playing it. The weight rises smoothly from zero to one by .35
expected points. It retains a decisive mistake from .35 or higher and
increases again after recovery. All variants use a peer pool refitted with
the same weighting. The 75% variant multiplies the adjustment from the
raw account by .75 before rounding. Guard then floors the result at
current Peers whenever current Peers displays below the account.

| Model | Further cuts | Players | Resolved | New | Cuts ≥100 | Cuts ≥300 | Crossed below | All shifts ≥300 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Accuracy | 866 | 741 | 43 | 57 | 680 | 231 | 1059 | 1960 |
| Hard cutoff | 852 | 729 | 0 | 0 | 666 | 228 | 1047 | 1968 |
| Gradual | 757 | 651 | 263 | 168 | 565 | 187 | 932 | 1826 |
| Gradual at 75% | 525 | 472 | 408 | 81 | 353 | 81 | 899 | 1445 |
| Guard | 0 | 0 | 852 | 0 | 0 | 0 | 899 | 1364 |

Resolved and new refer to the original 852. A cut is a further reduction
versus current SF19 Peers. Crossed below counts a different group that
started at or above the rounded account. All shifts ≥300 cover both
directions across all 6,645 games.

* Gradual alone removed 263 original cuts and introduced 168. Its net
  reduction was 95. Reducing the deviation removed 232 more. Of the final
  525 cuts, 444 were from the original 852 and 81 were new. Below 800
  the count went from 33 to 23, including two new cuts. The 75% model
  still moved 899 other games from at or above the account to below it.
* Before rounding, 3,092 current scores were below account. Further raw
  decreases numbered 1,073 for hard, 969 for gradual, 730 for 75% and 100
  for Guard. Guard protects strictly lower displays only.
* Across the unstratified 4,500 games, the 75% and Guard displays matched
  the account 445 times (9.89%) versus 347 (7.71%) for current Peers. This
  exceeds the permitted increase of two percentage points. Gradual alone
  passed this check. All peers were supported. In 648 games total weight
  was below ten, and 613 had fewer than ten effective decisions by the
  squared-sum ratio. Support in the peer database does not guarantee
  sufficient evidence in the individual game.

### Can another best move lower the estimate?

We checked all 55,183 adjacent prefix additions of a top move after at
least ten nonforced decisions. Of these, 13,146 had zero expected points.
The hard cutoff reduced the quality input 190 times and the displayed
estimate 164 times. Both gradual versions had no declines and preserved
all 506 strict ending prefixes. The Guard model protected every displayed
deficit on the completed games but produced **314** drops on top moves and
changed 131 strict endings, including 73 rises and 24 falls of at least
100. As current Peers reaches the account band, Guard can abruptly switch
off. Do not apply a floor that depends on crossing this threshold.

## How well did the models recognize better play?

The [D017 development panel](../../datasets/D017-longer-history/README.md)
contains three games each for 2,215 focal players below 2500. The E311
legal-move check tests missed clean captures and avoidable exposure.
Select at most one pair per player with a gap of at least five percentage
points in error rate. A tie earns half credit. This evidence can misread
sacrifices and miss strategy. It is not independent human judgment.

| Sample | Pairs | Current | Cutoff | Gradual | 75% | Guard | Moves only |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 1179 | 60.14% | 66.24% | 63.95% | 64.33% | 64.29% | 66.24% |
| Same result | 530 | 57.17% | 59.81% | 58.30% | 58.30% | 59.53% | 62.08% |
| Unstratified | 721 | 59.99% | 66.44% | 64.77% | 65.05% | 64.56% | 66.37% |
| Below 800 | 43 | 58.14% | 61.63% | 55.81% | 54.65% | 56.98% | 61.63% |
| 800–999 | 207 | 60.14% | 70.29% | 67.63% | 67.15% | 67.87% | 64.25% |
| 1000–1399 | 335 | 60.00% | 65.82% | 64.03% | 65.07% | 65.07% | 67.61% |
| 1400–1799 | 433 | 61.55% | 65.13% | 61.89% | 62.36% | 61.78% | 66.28% |
| 1800–2499 | 161 | 57.14% | 66.15% | 66.77% | 67.08% | 66.77% | 67.08% |
| At least one E311 cut | 346 | 63.73% | 68.50% | 63.44% | 64.31% | 63.58% | 65.46% |
| At least one recovery | 891 | 60.61% | 65.32% | 63.58% | 63.69% | 63.58% | 65.88% |

Of 1,179 pairs, 346 contained at least one original cut. The cleaner game
was cut in 144 of 477 already-low cases and the worse game in 233 of 601,
with both cut in 31 pairs. Against current Peers the hard model improved
57 pair outcomes and worsened 38, including 46 outright repairs and
32 outright reversals. These are whole-model changes on a selected group.
They cannot isolate the effect of one individual adjustment. The 75% model
cut 89 cleaner games and 129 worse games.

Gain in percentage points on all pairs with adjusted intervals from
20,000 player resamples and six planned comparisons (99.167% per contrast).

| Model | Gain vs current | Gain vs WDL refit |
| --- | ---: | ---: |
| Gradual | 3.82 (0.13 to 7.55) | 3.69 (-0.08 to 7.46) |
| Gradual at 75% | 4.20 (0.51 to 7.97) | 4.07 (0.30 to 7.85) |
| Guard | 4.16 (0.47 to 7.76) | 4.03 (0.38 to 7.63) |

Gradual failed the lower-bound check against the WDL refit and fell more
than two points behind hard overall. The other two passed the primary
ranking check. All three lost more than two points against hard below 800,
at 800–999 and at 1400–1799. Only 43 pairs qualified below 800. Treat the
size of that drop as uncertain. No model beat Moves only overall.

### Strength remains a separate problem

On the 150 designated later outcomes from [D004](../../datasets/D004-rating-prefix/README.md),
lower losses are better. None of the candidates passed the strength gate.
Guard improved on current Peers but remained worse than the account.

| Forecast | Log loss | Brier |
| --- | ---: | ---: |
| Recorded rating | 0.689 | 0.236 |
| Current SF19 Peers | 0.969 | 0.311 |
| Hard cutoff | 0.995 | 0.320 |
| Gradual | 0.985 | 0.321 |
| Gradual at 75% | 0.866 | 0.295 |
| Guard | 0.857 | 0.292 |

## Real-game disagreements between the engines

SF19 Lite always used 20,000 nodes. At equal nodes we compared 900 D004
validation games. The depth-16 comparison reused a subset of 338 games.
Do not add the two samples together. A large loss drops at least .25 WDL
expected points between best and played searches. Subsets for immediate
mate overlap the capture categories.

| 18 budget | Decision subset | Count | Both large | 18 alone | 19 alone | Same best move |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 20k | All | 62530 | 4290 | 931 | 1369 | 41409 |
| 20k | No capture flag | 60740 | 3836 | 886 | 1355 | 40095 |
| 20k | Allowed avoidable mate in one | 193 | 32 | 2 | 1 | 150 |
| 20k | Played mate | 235 | 0 | 0 | 0 | 235 |
| 20k | Capture flag | 1790 | 454 | 45 | 14 | 1314 |
| 20k | Missed mate in one | 118 | 10 | 1 | 0 | 118 |
| Depth 16 | All | 22144 | 1676 | 360 | 484 | 14940 |
| Depth 16 | No capture flag | 21469 | 1493 | 351 | 475 | 14460 |
| Depth 16 | Allowed avoidable mate in one | 70 | 9 | 0 | 0 | 47 |
| Depth 16 | Played mate | 86 | 0 | 0 | 0 | 86 |
| Depth 16 | Capture flag | 675 | 183 | 9 | 9 | 480 |
| Depth 16 | Missed mate in one | 33 | 3 | 0 | 0 | 33 |

On the 22,144 decisions at review budgets, 844 (3.81%) crossed the large
loss threshold. Of these, 687 were moderate losses on the other engine
and 157 were below .05. At equal nodes 2,300 of 62,530 (3.68%) crossed.
The independent legal audit identifies concrete tactics, not the correct
WDL penalty. Missing one mate can leave another win. Allowing mate can
occur in an already lost position. Other disagreements can include both
tactical and positional decisions. These counts do not measure false
positives, Brilliant accuracy or which engine is stronger. See the
[separate classifier probes](../../../docs/benchmarks/2026-12-30-engine-retirement/GAME-QUALITY.md).

## Reproduction and follow-up

[Main run](train.json) · [Clean replay](replay.json) · [Runner correction](RUNNER.md)

Protocol and models frozen at `4c457ac3`. Both initial runs stopped before
the panel because the validation call was stale. The corrected runner at
`4ff6b26d` bound both SF18 validation inputs. All four fitted bundles were
byte-identical across attempts (260,336 bytes per compressed bundle).
5,700 D004 training sides and 1,800 validation sides. No locked scores,
new game searches, new downloads or reviewer contact. This is reuse of
development evidence. The two successful runs matched inputs, code, receipt
and aggregate SHA-256.

```text
380e741a89e8e669884b7f7e9ce7fff38ac27aa01309e960577ce7ceb530296f
```

With the local guarded snapshot and E297 membership, run D001 D002 train
preflight in the pinned source root before the main command in train.json.
[Replay](replay.ps1) repeats preflight and tests in a committed export.
Under `research/runs/E312`, `train-1798673497042` took 428 seconds and
the export's `replay-1798673520158` took 430 seconds, with two audit
workers each. Each retained under 400 KiB excluding the export. Run
`node research/experiments/E312-gradual-peers/verify-report.mjs` to check
hashes, cut overlaps, tactical tables and the offline controls.

**Next study** — isolate whether downweighting all low-opportunity moves
discards useful information before recovery. Test a much narrower taper
close to zero against gradual and full accuracy, holding the adjustment
scale fixed. Keep the best-move invariant. Check exceptional games,
beginners and disputed cuts on new blind comparisons before promotion.
