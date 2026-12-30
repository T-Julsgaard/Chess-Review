# E298 · Do the rankings distinguish better games?

2026-12-30 · Reproduced · **Development only**

[Interactive report](report.html) · [Plan](plan.md) · [Finding](../../findings/F042-performance-loss.md)
· [Full results](results.json) · [Six-game strength comparison](../E297-longer-history/RESULT.md)

**Moves only passed both development comparisons. With rating
failed the under-800 safeguard twice.** The new rule lowered
reversals on both builds, but disagreements between engines
increased. No production change. A percentile is a comparison
of game quality, not an estimate of personal Elo.

## How to read the test

We used the first three games of all 2,215 [D017 players](../../datasets/D017-longer-history/README.md).
The 6,645 games are already part of E297. They are new to engine
searches. 1,500 unstratified players came first, plus 715 additional
players in lower bands. Bands include eligible general players.
All players were below 2500. This is the same development sample
for both methods and both engines. It is not representative of
extension traffic, other time controls or games against bots.

- **Moves only** ranks quality against the global training
  distribution below 2500. No supplied rating enters the ranking.
- **With rating** compares quality with similar-rated peers using
  the E292 distribution, including an expanded reference below 1000.
  The smallest effective support was about 62 on both builds.
- **Original** means the E288 research control, equal weight on
  engine WDL and calibrated expected-points loss. **New** gives
  half the weight to that control and half to bounded centipawn
  loss. Clip scores at ±800, map signed mates to endpoints, ignore
  the first 20 centipawns and reach the maximum penalty by 300.
  A top move has zero loss. Use only nonforced decisions and
  rebuild every rank distribution on the same reference sides.

For each player select the pair with the widest gap in tactical
error rate, at least five percentage points. The automated check
uses legal moves including missed clean captures and avoidable
exposures. It never uses engine scores. The estimated losses are
nonetheless related to material errors. Sacrifices, strategy and
effort can be misread. The 1,179 qualifying pairs are a proxy,
not independent human judgments.

Clear leads require the cleaner game to rank at least 20
percentile points above the other game. Reversals go the opposite
way. Net separation is the fraction of leads minus reversals.
Report the change in percentage points on identical pairs.

| Method | Build | Leads before → after | Reversals before → after | Net gain | Adjusted interval | Full check |
|---|---|---:|---:|---:|---:|---|
| Moves only | SF19 | 527 → 552 | 237 → 199 | +5.34 | +1.53 to +9.25 | Pass |
| Moves only | SF18 | 521 → 575 | 245 → 174 | +10.60 | +6.87 to +14.33 | Pass |
| With rating | SF19 | 534 → 567 | 249 → 206 | +6.45 | +2.63 to +10.35 | Fail |
| With rating | SF18 | 529 → 598 | 248 → 180 | +11.62 | +7.89 to +15.35 | Fail |

The registered minimum was a three-point gain with a strictly
positive lower bound, no more than two points more reversals and
no more than three points more of either extreme error overall
or in groups with at least 30 pairs. Intervals use 20,000
paired player bootstrap replicates, seed 298, 98.75% two-sided
coverage per contrast for a 5% Bonferroni family. Other comparisons
are descriptive. The E295 recovery adjustment scored +1.53 /
+2.97 for Moves only and +2.29 / +3.73 With rating against the
same control. Intervals above compare the new rule to E288 only.

## Who benefits?

Net changes in points. Each pair of values is SF19 / SF18.

| Sample | Eligible pairs | Moves only | With rating |
|---|---:|---:|---:|
| General | 721 | +7.21 / +9.71 | +8.74 / +10.40 |
| Below 800 | 43 | +6.98 / +9.30 | −2.33 / +6.98 |
| 800–999 | 207 | +5.31 / +14.49 | +8.21 / +17.39 |
| 1000–1399 | 335 | +3.88 / +11.64 | +5.97 / +15.52 |
| 1400–1799 | 433 | +5.08 / +9.01 | +4.85 / +7.16 |
| 1800–2499 | 161 | +8.70 / +8.07 | +11.80 / +9.32 |
| Same result within qualifying pairs | 530 | +3.40 / +4.91 | +4.34 / +7.17 |
| Alternative same-result event comparison | 899 | +1.00 / +2.56 | 0.00 / +4.45 |

The alternative takes the first same-result pair with a realized
material exposure or offered or missed mate on only one side.
The smaller benefits here reduce confidence in broad claims.

**Below 800**, With rating put the cleaner game in the bottom fifth
in 5 → 10 of 43 comparisons on SF19 and 7 → 10 on SF18. Increases
of 11.63 and 6.98 points exceed the three-point limit. In Moves
only this happened in 15 → 16 and 19 → 18 cases. The global
ranking already places many beginners low. Passing a change limit
does not make the absolute rate desirable. No threshold was
relaxed for the small subgroup.

## Costs and stability

| Measurement across all games | Original | New |
|---|---:|---:|
| Moves only, builds at least 20 percentile points apart | 201 | 450 |
| With rating, same disagreement | 236 | 534 |
| Moves only, same low / middle / high category | 88.1% | 85.0% |
| With rating, same category | 88.0% | 83.2% |

There were no opposite extreme flags between engines for the
new Moves only rank and one for the new peer rank. Wins placed
in the bottom fifth fell from 476 to 451 / 463 to 422 for Moves
only, 381 to 345 / 378 to 323 With rating. Losses placed in the
top fifth fell from 210 to 163 / 200 to 120 and 270 to 203 /
231 to 155 respectively. Denominators are 3,244 wins and 3,111
losses. Winning can still involve poor play. In the 1,399 / 1,322
games with sustained collapses, bottom-fifth Moves only labels
rose from 265 to 353 / 269 to 394. Whether those judgments are
fair needs independent review.

## The original complaint

The supported shipped SF19 contextual calculation rounded to
the input in **522 of 6,645 games (7.9%)**. One of 2,215 players
matched their input on all three. Four saw a constant rounded
display. All 6,645 were supported. This makes persistent matching
unusual in these ordinary offline games. It does not resolve
the individual bot case, UI state or [fallback behavior](../../promotions/P012-rating-fallback.md).
The shipped SF18 path needs separate depth evidence. These
fixed-node comparisons do not substitute for it. No perfect
full game by the focal player occurred here. Synthetic tests
verify full credit on exact top moves. No inference of 3200 Elo.

## Why did the weighting matter?

The primary analysis counted **211,096 nonforced decisions** per
build. Of those, 78,892 / 79,165 matched the engine's first move.
There were 9,269 / 6,743 gaps of at least 300 centipawns after
clipping. The original secondary check for combined loss ≤0.02
returned zero by construction. Its minimum possible value was
0.05124 for such a gap. We specified an unreachable threshold.
That diagnostic cannot explain the rank gains. We retained the
original result and documented the [mathematical reason](diagnostic.md).
None of the primary tests use that diagnostic.

A separate [post-result check](diagnostic.json) frozen at
`b3a096f7` and [clean replay](diagnostic-replay.json) found
2,026 / 1,442 of these decisions lost at most 0.02 on the engine
WDL component alone (21.9% / 21.4%). All of these started at
expected points ≤0.10 or ≥0.90. WDL loss was zero in 1,238 /
1,042. The control's calibrated curve already responds in these
cases. The candidate changes their weight. It also changes the
weight of less severe errors. This analysis does not isolate a
cause for the observed gains.

Both builds agreed on only 5,975 of the 10,037 decisions that
either counted as a large gap. That is a further reason to
measure stability before any change to user-facing scores.
[Primary evaluation](test.json) and [clean replay](replay.json)
took 558 and 560 seconds and reproduced the same aggregate
SHA-256. No additional engine search for the follow-up.

## Progress and decision

Ten studies since E289. **21,771 new games, 28,703 accounts**
including opponents across training, calibration and evaluation.
Of those games 11,926 now have both engines' observations.
Count D017 just once across E297 and E298. See the [earlier
count](../E297-longer-history/RESULT.md). Different samples and
targets prevent pooling the scores. The [interactive report](report.html)
combines the latest two studies. Its 168 desktop and mobile checks
cover all samples, methods, engines and clock modes.

Keep the bounded loss as a development candidate for Moves only.
Do not promote it for either method. Next, independently confirm
the global comparison with a build-disagreement check fixed in
advance, and investigate bottom-fifth calibration below 800 on
separate development players. Keep the existing paired games
and [local review kit](../E296-protect-strength/review.md) blind.
A majority review would require separate authorization. No basis
here for adjusting the profile rating, promising an Elo prediction
from one game or lowering an already-low estimate.

## What ran and how to reproduce

Local main after `6a5b3a2d`. The isolated research branch and
checkout were absent. Registered design and collector at
`1e1eeacf`, [loss](loss.mjs) and [reference computation](reference.mjs)
at `97db6e18`, [scoring](study.mjs) and [reference](train.json) at
`ef99a1bf`, [clean reference replay](reference-replay.json) at
`93f6a454`. All 6,300 training sides matched the original and E295
scores exactly on both engines. The reference build and clean
replay took 109 and 112 seconds. [Search inventory](../../datasets/D017-longer-history/first3-scores.json)
at `eab22035` used 12 workers. [Timing and sizes](../../datasets/D017-longer-history/README.md).

From the repository root in PowerShell, with the guarded snapshot
and verified caches available, replay the frozen observations.

```powershell
$dir = 'research/experiments/E298-performance-loss'
node --test "$dir/*.test.mjs"
& "./$dir/replay.ps1" -Task reference
& "./$dir/replay.ps1" -Task study
& "./$dir/replay.ps1" -Task diagnostic
node "$dir/report-check.mjs"
```

[Replay](replay.ps1) runs train preflight, exports committed code
and evidence, and writes under a new directory in `research/runs/E298`.
Compare the aggregate SHA-256 with [the first run](test.json).
The file name distinguishes scoring from the training reference.
Both use the development role. No extension changes, outreach or
human judgments. No search or scoring processes left running.

## Search recovery

From the repository root in PowerShell, one controller only. If
an unfinished run needs to stop, request a pause and wait for
paused status and process exit before shutdown. The controller
checks for a pause between engine queries. An incomplete game
can restart. Complete games are verified from atomic checkpoints.

```powershell
$study = 'research/experiments/E298-performance-loss'
node "$study/collect.mjs" status
node "$study/collect.mjs" pause
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE -eq 0) { node "$study/collect.mjs" resume }
```

Preserve `research/runs/E298/search/` and the D017 caches and
earlier dependencies listed in [the dataset](../../datasets/D017-longer-history/README.md).
Admission and provenance checks repeat on resume. Never overwrite
a finished inventory. After completion use the clean scoring replay.
