# E313 · Can narrower weighting recover performance recognition?

2026-12-31 · [Interactive comparison](report.html) · [Frozen protocol](plan.md) · [Results](results.json) · [Fitted models](models.json.gz)

**Partial recovery. Keep production unchanged.** The most promising balance
was the universal .05 taper with smaller rating swings. It ranked the
cleaner game higher with 64.97% credit, up from 63.95% for broad weighting
and 60.14% for current SF19 Peers. The hard cutoff and Moves only each
scored 66.24%. All five candidates missed the 800–999 safeguard.

The .05 version with smaller swings reduced further drops from 852 to
383 without lowering the display on any of 55,183 observed best-move
additions. Much of that reduction came from shrinking large deviations in
both directions. It can also hide exceptional play. Fewer drops alone
cannot tell us which rating is deserved.

## How to read the comparison

Each rule uses the same fixed 20,000-node Stockfish 19 Lite searches.
No comparison here establishes an improvement over the default SF18 engine.
The [D004 development data](../../datasets/D004-rating-prefix/README.md)
supplied 2,850 training games and 900 separate validation games. Each
quality formula has its own distribution fitted on the same 5,700 sides.
All peers had support. No locked scores were opened.

* **Broad** gives full weight once the best move offers .35 expected
  points. The weight tapers to zero below that. **Narrow** moves that
  threshold to .10 or .05. A move at .05 now gets full weight under
  the latter rule, compared with about 5.5% under broad.
* **After drop** uses the .05 taper only during the run of low chances
  immediately following a decisive error. Earlier weights never change.
* **Smaller** leaves the first 50 points of adjustment intact, then
  halves the excess on either side of the raw account before rounding.
  A 350-point adjustment becomes 200. This is separate from weighting.
* **Zero only** ignores only decisions worth exactly zero. The first
  positive WDL increment gets full weight. This discontinuous diagnostic
  was ineligible for selection. It scored 65.01% overall.

## Recognizing better play

Using the same [D017 development panel](../../datasets/D017-longer-history/README.md)
as [E312](../E312-gradual-peers/RESULT.md), compare up to one pair per
player. Take the largest difference in missed captures and avoidable
exposures per nonforced decision, requiring at least five percentage
points. Higher for the cleaner game earns one point, a tie half. These
are percentages. Samples overlap. Recovery pairs contain at least one
game where a decisive drop was followed by an opportunity of .25 or more.

| Sample | Pairs | Current | Cutoff | Broad | .10 | .05 | After drop | .05 smaller | After drop smaller | Moves only |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 1179 | 60.14 | 66.24 | 63.95 | 65.06 | 65.14 | 65.22 | 64.97 | 65.27 | 66.24 |
| Same result | 530 | 57.17 | 59.81 | 58.30 | 59.43 | 58.96 | 59.15 | 58.96 | 59.25 | 62.08 |
| Unstratified | 721 | 59.99 | 66.44 | 64.77 | 65.95 | 65.88 | 66.99 | 65.40 | 66.50 | 66.37 |
| Below 800 | 43 | 58.14 | 61.63 | 55.81 | 62.79 | 63.95 | 61.63 | 61.63 | 61.63 | 61.63 |
| 800–999 | 207 | 60.14 | 70.29 | 67.63 | 67.15 | 66.67 | 65.46 | 66.91 | 65.70 | 64.25 |
| 1000–1399 | 335 | 60.00 | 65.82 | 64.03 | 64.93 | 65.22 | 66.42 | 65.07 | 67.46 | 67.61 |
| 1400–1799 | 433 | 61.55 | 65.13 | 61.89 | 63.86 | 63.86 | 63.86 | 63.86 | 63.28 | 66.28 |
| 1800–2499 | 161 | 57.14 | 66.15 | 66.77 | 66.46 | 66.77 | 67.08 | 66.15 | 66.46 | 67.08 |
| E311 cut pairs | 346 | 63.73 | 68.50 | 63.44 | 64.31 | 64.74 | 65.75 | 64.16 | 65.61 | 65.46 |
| Recovery pairs | 891 | 60.61 | 65.32 | 63.58 | 64.59 | 64.42 | 64.37 | 64.31 | 64.37 | 65.88 |

The after-drop model with smaller swings scored highest among new models,
65.27%. It came within one percentage point of the hard cutoff. Its
handling of the other 581 long lost endings ruled it out. No candidate
fully recovered 66.24%. Full accuracy without an ending rule scored
66.54% but failed the earlier ending test in [E311](../E311-sf19-peers/RESULT.md).

**800–999 was the only failing subgroup for every candidate.** On 207
pairs the hard cutoff earned 141 wins and nine ties. The .05 smaller
model earned 132 wins and 13 ties. That is seven fewer points after
tie credit, a 3.38 percentage point gap. It still beat current SF19
Peers by 6.76 points there. Below 800, only 43 comparisons qualified.
The subgroup screen limits observed regressions. It cannot establish
that these differences will persist in unseen games.

### Paired gains and uncertainty

Gains are percentage points with paired player bootstrap intervals from
20,000 resamples. Current and WDL refit use the planned 99.5% intervals
for ten comparisons. The cutoff and broad columns use descriptive 95%
intervals. WDL refit scored 60.26%. All five candidates beat the two WDL
controls on the planned test. The .05 smaller interval vs broad touches
zero and the interval vs hard includes zero. This does not establish
either superiority to broad or equivalence to hard.

| Model | vs current | vs WDL refit | vs cutoff | vs broad |
| --- | ---: | ---: | ---: | ---: |
| Narrow .10 | 4.92 (0.85 to 9.03) | 4.79 (0.72 to 8.91) | -1.19 (-2.97 to 0.59) | 1.10 (0.21 to 1.99) |
| Narrow .05 | 5.00 (0.89 to 9.25) | 4.88 (0.72 to 9.08) | -1.10 (-2.88 to 0.68) | 1.19 (0.13 to 2.25) |
| After drop | 5.09 (0.98 to 9.20) | 4.96 (0.72 to 9.03) | -1.02 (-2.50 to 0.47) | 1.27 (-0.13 to 2.71) |
| .05 smaller | 4.83 (0.76 to 8.95) | 4.71 (0.59 to 8.82) | -1.27 (-3.05 to 0.51) | 1.02 (0.00 to 2.04) |
| After drop smaller | 5.13 (1.10 to 9.16) | 5.00 (0.98 to 9.03) | -0.98 (-2.50 to 0.55) | 1.31 (-0.08 to 2.76) |

## Downward changes and responsiveness

A further drop means current SF19 Peers displayed below the rounded
account and the candidate lowered it again. Of 6,645 games, 2,847
started below. Resolved and new compare membership with the original
852. The next two columns count further drops of at least 100 points and
further drops below 800. The last two columns count all large shifts against
current Peers and games crossing from at or above account to below it.

| Model | Further drops | Resolved | New | At least 100 | Below 800 | All shifts ≥300 | Crossed below |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Hard cutoff | 852 | 0 | 0 | 666 | 33 | 1968 | 1047 |
| Broad .35 | 757 | 263 | 168 | 565 | 31 | 1826 | 932 |
| Broad at 75% | 525 | 408 | 81 | 353 | 23 | 1445 | 899 |
| Narrow .10 | 753 | 253 | 154 | 574 | 31 | 1885 | 979 |
| Narrow .05 | 736 | 256 | 140 | 569 | 31 | 1919 | 1007 |
| After drop | 792 | 170 | 110 | 615 | 32 | 1946 | 1007 |
| .05 smaller | 383 | 509 | 40 | 227 | 18 | 1476 | 1007 |
| After drop smaller | 404 | 473 | 25 | 250 | 23 | 1461 | 1007 |
| Zero only | 729 | 230 | 107 | 545 | 30 | 2017 | 1059 |

* Narrow .05 alone reduced 852 to 736. Halving excess deviation then
  removed another 353, bringing the count to 383 across 349 players.
  Of the original 852, 343 remained. The count included 40 new cases.
  Of the 383, 28 fell by at least 300 vs 228 with the hard cutoff. The
  separate raw count before rounding was 586 vs 1,073.
* Of the 1,179 pairs, the smaller .05 rule cut the cleaner game 71
  times and the worse game 96 times. Both fell in 11 pairs. The hard
  cutoff counts were 144 and 233. On the 156 pairs with either member
  cut by .05 smaller, its ordering improved in 32 vs current and worsened
  in 25, including 21 outright repairs and 23 outright reversals.
  These are selected groups. The audit cannot adjudicate individual Elo.
* **Exceptional performances need a separate check.** Relative to the
  rounded account, the uncompressed .05 rule displayed 1,223 games at
  least 300 above and 1,071 at least 300 below. Smaller swings reduced
  these to 390 and 369. The estimate can still change while losing
  sensitivity to unusually good or bad play. In 461 games total .05
  weight was under ten and 445 had fewer than ten effective decisions.

### Does adding a best move lower the estimate?

Top drops count visible decreases after a best move following at least
ten decisions. The two broad controls were checked in E312 and are
marked with a dash here. Strict counts changed estimates on 506 long
zero stretches directly following a decisive drop. Other columns count
rises and falls of at least 100 in 581 other long zero stretches. Account
matches use the 4,500 unstratified games. The final two columns cover
all three displays for each of the 2,215 focal players.

| Model | Top drops | Strict changed | Other +100 | Other −100 | Account matches | All three identical | All three match account |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Hard cutoff | 164 | 0 | 258 | 157 | 290 | 8 | 0 |
| Broad .35 | – | 0 | 0 | 0 | 327 | 7 | 0 |
| Broad at 75% | – | 0 | 0 | 0 | 445 | 18 | 1 |
| Narrow .10 | 0 | 0 | 0 | 0 | 326 | 11 | 0 |
| Narrow .05 | 0 | 0 | 0 | 0 | 301 | 13 | 0 |
| After drop | 0 | 0 | 171 | 95 | 301 | 7 | 0 |
| .05 smaller | 0 | 0 | 0 | 0 | 301 | 23 | 0 |
| After drop smaller | 0 | 0 | 132 | 62 | 301 | 24 | 0 |
| Zero only | 0 | 0 | 0 | 0 | 310 | 6 | 0 |

None of the new rules penalized a best move in the prefix audit. The
after-drop variants still counted otherwise lost endings whenever the
trigger was absent. The .05 smaller model matched the account on 301
of 4,500 unstratified games, below the limit of 437. It displayed the same
estimate three times for 23 players. None matched their rounded account
on all three games. This does not rule out an unchanged number for an
individual user, or measure bot games.

### Decision

| Candidate | At least 66.24% | Within 1 pp or better | Missed checks | Subgroups failing |
| --- | ---: | ---: | ---: | ---: |
| Narrow .10 | No | No | subgroups, 25% fewer cuts | 800–999 |
| Narrow .05 | No | No | subgroups, 25% fewer cuts | 800–999 |
| After drop | No | No | subgroups, 25% fewer cuts, other endings | 800–999 |
| .05 smaller | No | No | subgroups | 800–999 |
| After drop smaller | No | Yes | subgroups, other endings | 800–999 |

The 25% reduction target is at most 639 further cuts. All models passed
the top-move, strict ending, responsiveness, large change, coverage and
below-800 cut checks. No candidate cleared the full set. The point recovery
targets are reported separately from the release safeguards.

## Strength and move feedback

On the separate 150 later outcomes, the recorded rating continued to
predict best. Lower scores are better. The smaller .05 model gained
0.174 nats vs current Peers but lost 0.106 nats vs account (95% interval
for the loss 0.020 to 0.195). All five failed the strength screen.

| Forecast | Log loss | Brier |
| --- | ---: | ---: |
| Recorded rating | 0.689 | 0.236 |
| Current SF19 Peers | 0.969 | 0.311 |
| Hard cutoff | 0.995 | 0.320 |
| Broad .35 | 0.985 | 0.321 |
| Narrow .10 | 0.985 | 0.321 |
| Narrow .05 | 0.981 | 0.320 |
| After drop | 0.984 | 0.317 |
| .05 smaller | 0.795 | 0.277 |
| After drop smaller | 0.796 | 0.276 |

**Potential reach of neutral feedback.** Of 62,530 nonforced validation
decisions, 38,982 were non-top. Of those, 37,482 had finite centipawn
scores. Both lines had zero expected points on 6,325. Of these, 3,427
fell in the standard Excellent bucket before contextual overrides.
Adding a best score of −500 cp or below and a decline of at least
150 cp left 171 potential cases across 100 games. The legal capture audit
flagged 21. Of the 171, 40 moved a queen or rook without capturing and
**seven** allowed an immediate capture of that same piece. These checks
precede the final labels, material and rescue safeguards. Seven is not
a count of proven misclassifications. See the [synthetic wording
tests](../../../docs/benchmarks/2026-12-30-engine-retirement/LOST-FEEDBACK.md).

## Verification and next action

[Main run](train.json) · [Clean replay](replay.json) · [Replay script](replay.ps1)

Code and plan were frozen at `05b9e701`. With local guarded sources and
E297 membership available, run D001 D002 train preflight in the pinned
source root before the main command in train.json. Replay repeats
preflight and six synthetic tests in a fresh committed export. Each used
two legal workers. Main `train-1798674360000` took 463 seconds and export
`replay-1798674383409` took 467 seconds under `research/runs/E313`. Each
retained under 700 KiB excluding the export. Inputs, code, receipts, fitted
bundle and results matched. Aggregate SHA-256 follows.

```text
7ab42a14a900f35fa3376ff2b452ac3ec837f12df9477e5084914171bd152d70
```

Run `node research/experiments/E313-narrow-peers/verify-report.mjs`
for aggregate, display and slider checks without game access.

**Next study** — reserve fresh 800–999 players and freeze an analysis
of pairs where the hard cutoff and .05 model disagree. Separate lost
endings, recoveries and ordinary games. Compare the internal performance
percentile with the rounded rating ordering. Check independent blind
judgments of exceptional games before treating the compressed display as
an improvement. Do not select another cutoff using this exposed panel.
No user data, games or invitations were sent. No numerical promotion.
