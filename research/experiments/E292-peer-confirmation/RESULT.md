# E292 · Fresh test of beginner peer comparisons

2026-12-30 · Reproduced · **Small confirmed average gain, hold the candidate**

On 500 new players, both builds predicted the distribution of game
quality better when peers were weighted by similar game conditions.
The average absolute percentile change was about 1.3 points. The prespecified
decision required a gain of at least 1% on each build and no worsening
of the frequency of extreme rankings in either rating band. SF18
missed the size target. SF19 missed the below-800 frequency check.
No production change. No tuning on this sample.

[Plan](plan.md) · [Results](results.json) · [Finding](../../findings/F036-peer-confirmation.md) · [D012](../../datasets/D012-peer-confirmation/README.md)

## Primary comparison

Lower continuous ranked probability score (CRPS) indicates a
better prediction of the observed quality distribution. A gain of
0.02 means a reduction of 0.02 in this score. It has no Elo units.
The control is E290 expanded using the same two-curve quality and
peer database. Each rate is relative to that build's own control.

| Build | Control | Candidate | Absolute gain, adjusted 97.5% interval | Relative gain | ≥1% and positive lower bound |
|---|---:|---:|---:|---:|---|
| SF19 | 1.82617 | 1.80593 | 0.02024 [0.00979, 0.03095] | 1.108% | Yes |
| SF18 | 1.67927 | 1.66333 | 0.01594 [0.00714, 0.02488] | 0.949% | No |

The lower bounds are positive for both. The 1% threshold applies
to the observed relative gain. Neither interval establishes that
the true effect exceeds 1%. These builds share players. Do not treat
them as two independent samples. Intervals use 20,000 paired
bootstrap resamples of games within each band, seed 292 and a
two-sided Bonferroni adjustment for two builds. Each band contributes
250 players. The pooled result describes this equal mix.

## How rankings changed

The last column sums both absolute deviations from 20% in percentage
points. All four band scores improved. The tail rule is stricter.

| Build and band | CRPS reduction | Top fifth | Bottom fifth | Combined deviation |
|---|---:|---:|---:|---:|
| SF19 below 800 | 1.54% | 20.0% → 19.2% | 15.2% → 15.2% | 4.8 → 5.6 |
| SF19 800–999 | 0.66% | 16.4% → 16.4% | 17.6% → 17.6% | 6.0 → 6.0 |
| SF18 below 800 | 1.23% | 19.6% → 20.4% | 14.8% → 15.2% | 5.6 → 5.2 |
| SF18 800–999 | 0.66% | 16.0% → 16.4% | 21.6% → 20.8% | 5.6 → 4.4 |

On SF19 below 800, the top fifth contained 48 instead of 50
players. The change fails the exact rule, without establishing
systematic harm. Both models assigned fewer than 16% to the bottom
fifth below 800. The test did not establish which individual games
deserved an extreme rating. A top, middle or bottom classification
changed on 10 of 500 SF19 games and 12 of 500 SF18 games. Mean
absolute percentile movement was 1.35 and 1.26 points respectively.

All 500 focal estimates had full support on both engines. Minimum
effective count was 86.4, above the 30 minimum. All 55 additional
sides at 1000+ matched the control exactly per engine. The E291
development check covered a further 1,736 such sides. This identity
is mechanical because the new weights fall to zero at 1000. It
does not establish that the shipped rating or a new moves-only
estimate is unchanged.

## Study design and reproducibility

- [E291](../E291-error-direction/RESULT.md) identified one shared
  setting from 18. Freeze it before sampling. The new distribution
  mixes equal parts uniform and Gaussian weights on the expanded
  support. Log decision count bandwidth 0.65, mean log legal choices
  bandwidth 0.5. No dependence on a player's observed loss to choose
  peers. Use E290's original transition between 900 and 1000 and
  preserve all ties. Compare the old rank, score and support against
  the original implementation for every evaluated side.
- Plan `9af2ebd8`, membership `a8c791b0`, scoring `bad3b4b0`,
  observations `053aaf97`. Sample one side by hash before band
  selection. All 1,000 accounts are disjoint from earlier groups,
  including development. This is still June–August 2026 Lichess
  blitz, normal games within 200 rating points, no BOT titles and at
  least ten nonforced decisions per side. No inference to other time
  controls, sites, bots or future months. See [eligibility and costs](../../datasets/D012-peer-confirmation/README.md).
- [Original](test.json) and [clean replay](replay.json) agreed
  byte for byte. Collection took 823 seconds. The original analysis
  took 96 seconds, replay 95. Both are offline validation workloads.
  [Local CPU measurements](../E291-error-direction/RESULT.md#pc-cost)
  cover individual scoring components. No new searches are needed
  by this comparison at inference. The full browser performance
  target still requires a separate benchmark.
- Reproduce with the pinned snapshot, D006 frames, Git objects and
  committed observations from the repository root. Compare the
  printed results SHA-256 with the run record. Do not rerun searches.
  Receipts and checkpoints are under `research/runs/E292/`.
  The prior isolated research branch and checkout were absent.
  Path-scoped research commits on local main. No jobs remain active.

```powershell
& ./research/experiments/E292-peer-confirmation/replay.ps1 -Task study
```

**Next decision.** Retain the indexed estimator as a research
candidate. Test why the bottom fifth is underrepresented below
800 using development games, including game length, early endings
and support. Conditioned rankings can discount unusually short,
excellent games. Compare exceptional cases against the
[blind review protocol](../E289-beginner-validation/human.md)
before making a performance claim. Keep D012 closed. No human
ratings, bot validation, promotion or rollout.
