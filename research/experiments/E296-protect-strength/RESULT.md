# E296 · Can a second estimate prevent harmful reductions?

2026-12-30 · Reproduced · **Research only**

[Interactive comparison](report.html) · [Finding](../../findings/F040-protected-history.md)
· [Plan](plan.md) · [Dataset](../../datasets/D016-protected-history/README.md)
· [Offline review guide](review.md) · [Previous study](../E295-recovery/RESULT.md)

## Decision

**Reject the safeguard and the unguarded correction.** On the same
380 test players, the safeguard blocked every proposed reduction.
It prevented 70 and 74 cuts to already-low estimates on Stockfish 19
and 18 and skipped all 184 helpful cuts on each build. Both clock
routes failed. Keep the existing research control. No game ranking
change cleared the performance checks.

## Strength under the microscope

Mean absolute error in Lichess points. Each pair is SF19 / SF18.
The new guard produced exactly the base values in every band.
Positive gain means lower error for E295 relative to E284.

| Sample | Players | Base and guard | E295 gain | E295 cuts to already-low estimates |
|---|---:|---:|---:|---:|
| General | 200 | 189.3 / 186.2 | −4.2 / −3.7 | 51 / 53 |
| Under 800 | 70 | 344.2 / 334.2 | +92.6 / +92.5 | 2 / 2 |
| 800–999 | 54 | 276.1 / 271.4 | +42.6 / +40.8 | 4 / 2 |
| 1000–1399 | 90 | 184.2 / 182.3 | −2.5 / −2.6 | 11 / 13 |
| 1400–1799 | 116 | 155.3 / 151.3 | −4.8 / −4.8 | 46 / 49 |
| 1800–2499 | 50 | 249.9 / 248.2 | −1.8 / −1.5 | 7 / 8 |
| Pooled | 380 | 226.5 / 222.2 | +20.8 / +20.6 | 70 / 74 |

The general sample had **no** starters under 800. The pooled
improvement obscures an increase in general error. Below 800,
E295 helped 64 of 70 on each engine, worsened six and crossed
below the target nine times. E284's signed bias in that group
was +342.4 / +332.5. In general it was −26.0 / −25.8.
The same correction moves those groups in different directions.

| E295 outcome across all 380 | SF19 | SF18 |
|---|---:|---:|
| Base at or below target | 125 | 127 |
| Reduced | 264 | 269 |
| Reduced while already low or correct | 70 | 74 |
| Crossed from above to below | 24 | 25 |
| Helped / worsened | 184 / 80 | 184 / 85 |
| Added error among those worsened, sum / worst | 3,426 / 194 | 3,253 / 197 |
| Errors ≥300, base → corrected | 114 → 92 | 111 → 90 |
| Visible reductions at nearest 50 / already low or correct on display | 149 / 30 | 137 / 22 |
| Already low or correct and cut without clocks | 68 | 76 |

A crossing can still reduce absolute error. We count it separately.
For the guard, every reduction, crossing and harm count was zero,
also with clocks removed and at the 75th-percentile sensitivity.
The two under-800 gains and their paired intervals were exactly
zero. Both builds miss the requirements for 30 cuts, a 20-point
gain, a positive lower bound and a positive no-clock gain. There
are **no cuts** from which to estimate safety conditional on acting.
Even under independent trials, zero harms among 125 / 127 at-risk
players would leave one-sided 95% upper limits of 2.37% / 2.33%.

In the general group, averaging three shipped Moves only estimates
gave 210.0 / 212.5 points of error versus E284's 189.3 / 186.2.
This compares the same three-game window. A single shipped estimate
averaged 275.1 / 276.7 error against the pre-first target. Extra
history contributes to accuracy. The three-game result cannot be
promised for a single review.

## Why did the guard never act?

A [post-test diagnostic](diagnostic.json) used only the separate
[calibration reference](train.json), excluding each player when
computing their own bound. A [clean export](diagnostic-replay.json)
matched the diagnostic at `90ff9f9a`. No test replay for tuning. Only 2 of
600 starters were below 800 and 22 below 1000. Among the 60 lowest
board predictions only one was below 800 by recorded rating. Their
actual 10th to 90th percentiles spanned 925 to 1628. The median
90th-percentile margin added 458 points and the median upper
estimate was 1613. Even the sensitivity margin added a median 222.
An estimate must exceed that player's upper estimate by at least
50 in both routes to lower it. These large margins help explain
why this approach was impractical. We did not isolate which
condition blocked each test decision.

Leave-one-out bounds still fell below 62 of 600 calibration ratings.
On the held-out panel the bound missed 24 of 380, all in the general
group and 20 in the highest band. The low pooled miss rate masks
who is represented. Calibration on too few beginners and substantial
overlap in the move signal limit individual protection. The result
does not show that changing the percentile fixes the problem.

## What we measured

The [June Lichess blitz window](terms.md) excludes games and accounts
through D015. From 516,248 records we took eligible groups in hash
order. Three rated games by the same player at the same time control
with distinct opponents, both ratings below 2500 and within 200,
normal finishes, no bot titles and at least ten nonforced decisions
per side. No result or stability filter. Each account appears in
one group only. This active-player sample cannot establish safety for
Chess.com, other clocks or engine-perfect games against bots.

- **Calibration** used the first 600 players without rating quotas.
  The clock-free E290 board predictor was frozen. For each query
  use the nearest 60 calibration triplets by average board estimate,
  including distance ties. Add the conservative empirical 90th
  percentile of actual minus estimated rating. This is a local
  heuristic. The predictors share moves and can be wrong together.
- **General test** took the next 200 players without rating quotas.
  **Supplement** added 180 players across the four lower bands.
  Band results include general players. Pooled averages overweight
  beginners. All three games contribute to each strength estimate.
  The target is the player's recorded pre-first Lichess blitz
  rating. It is an imperfect proxy for strength.
- **Moves only** starts with E284 averaged over three games. Compare
  the E295 gradual deduction against a guard that needs room above
  the upper estimate with and without clocks. Limit the cut to the
  smaller room, 100 points and the proposed deduction. Skip cuts
  below 50 points. Evaluate missing clocks separately. No test
  result or rating enters the decision.
- **With rating** returns the supplied strength unchanged and keeps
  game quality separate. The tests verify identity and absence.
  Knowing a target would make it trivial to cap a deduction at the
  gap above it. Scoring that against the same target would exaggerate
  accuracy. No claimed strength gain from reading the profile.

The six primary comparisons use 20,000 paired player-level bootstrap
samples at seed 296. Two-sided intervals use 99.17% nominal coverage
each for a 5% Bonferroni family. Both engines use identical games.
Other comparisons, including the shipped baseline and ranges, are
descriptive. See [the decision criteria](plan.md).

## Did game performance improve?

The automated check uses legal moves and tactical opportunities
independent of the engine evaluations. For each player take the
pair with the largest adverse-event rate gap of at least five
percentage points. There were 203 qualifying pairs. A cleaner game
at least 20 percentile points ahead counts +1, the reverse −1,
otherwise zero. Compare equal weighting with E295, which gives
less weight to later moves after a sustained collapse and retains
full credit for recovered episodes. Use the same frozen reference
for each weighting variant. Moves only ranks globally. With rating
compares against peers. Changes and intervals in percentage points.

| Method | Engine | Net before → after | Change | Adjusted interval | Pairs improved / worse |
|---|---|---:|---:|---:|---:|
| Moves only | 19 | 22.2 → 22.7 | +0.5 | −6.4 to +7.4 | 15 / 14 |
| Moves only | 18 | 26.1 → 26.6 | +0.5 | −5.4 to +6.4 | 11 / 10 |
| With rating | 19 | 20.7 → 23.2 | +2.5 | −4.9 to +9.9 | 19 / 14 |
| With rating | 18 | 25.6 → 31.0 | +5.4 | −0.5 to +11.8 | 17 / 6 |

None had a strictly positive adjusted lower bound. Only With
rating on SF18 reached the three-point minimum. In 34 pairs at
800–999, the cleaner game fell into the bottom fifth more often
by 5.9 points for Moves only on SF19 and 8.8 / 11.8 for With
rating. With rating also exceeded the three-point limit at
1000–1399 on SF19 and 1400–1799 on SF18. A tactical proxy can
misread a sacrifice or miss strategic pressure.

### Does the score ever change?

The supported shipped SF19 contextual calculation rounded to the
supplied rating in 39 of 600 general games. Only one of 200 players
saw the same rounded number across all three, and none matched
their own rounded input every time. These are offline scoring
calculations. No bot, live extension session or unsupported
fallback was tested here. A recurring UI or fallback issue is
still possible. See [the fallback record](../../promotions/P012-rating-fallback.md).

Of 191 general players whose profile range was at most 25 points,
118 / 124 had a 40-point or greater percentile spread with the
recovery version of Moves only, and 125 / 129 for With rating.
These are game ranks on a 0–100 scale. Large movements show
responsiveness and cannot validate the judgments.

## Independent assessment

361 players had a same-result pair. The deterministic selection
kept 200 pairs before scoring, three schedules of 20 ten-pair
blocks. The local coordinator page, practice file and all 60
blocks matched the key inventory byte for byte in the original,
replay and local kit (4,833,081 bytes each set). Only the organizer
and practice files were opened for browser checks. The key stays
outside the kit in `research/runs/E296/test-1798602082667/`.
[Guide and limitations](review.md). No invitations, responses or
human validation. The offline [report](report.html) passed 84 Chrome
cases at 320, 390 and 1200 px, across every sample, engine and
clock toggle. [Test](test.json) and [clean replay](replay.json) took
309 and 312 seconds with identical [results](results.json).
No engine or evaluation job remains.

## Next decision

Keep profile strength separate from game performance. Do not patch
the previous estimate downward based on a weak beginner signal.
Before spending more engine time, use fresh development accounts
to check whether **additional games** improve the ability to identify
when the estimate is already low. Include a large beginner stratum
and representative sampling with known selection weights. Simulate
the rate of harmful and useful actions on development data first.
If the rule still abstains or harms players, stop before a new
confirmation run. A hard individual guarantee requires leaving
a known rating alone or abstaining when strength is unknown.
Keep D016 closed. Assess game performance with independent blind
judgments only after separate authorization.

## Progress and reproduction

Across E289–E296, **8,481 distinct new games and 13,198 accounts**
including opponents. The [previous count](../E295-recovery/RESULT.md)
was 5,541 games and 9,278 accounts. D016 adds 2,940 games and 3,920
accounts. In total 5,281 games have both engines' observations and
3,200 contributed to training or calibration without fresh engine
searches. Repeat-player evaluation now covers 1,197 three-game
players across four test samples. Different sampling designs
preclude pooling scores. Count shared games and replays once.

[Acquisition](terms.md) at `f886ddc7`, [protocol](plan.md) at
`16168c1c`, [guard](protect.mjs) at `fc2606bf`, frozen
[membership](../../datasets/D016-protected-history/manifest.json) at
`b2786e69`. [Calibration](train.json) and [clean replay](reference-replay.json)
frozen at `73f662e9` and `f3a0a0fc` produced identical compressed
bytes and receipts in 66 and 57 seconds. [Scoring](study.mjs) and
[review tools](kit.mjs) at `394e5c6e`. Both observation archives
frozen at `9d3dc660`. See [cost and checkpoint recovery](../../datasets/D016-protected-history/README.md).

From the repository root in PowerShell, retain the guarded snapshot
and verified D006, D014, D015 and D016 frame caches.

```powershell
$dir = 'research/experiments/E296-protect-strength'
node --test "$dir/*.test.mjs"
& "./$dir/replay.ps1" -Task calibrate
& "./$dir/replay.ps1" -Task study
& "./$dir/replay.ps1" -Task diagnose
node "$dir/browser.mjs"
node "$dir/report-check.mjs"
```

Replay includes purpose-specific preflight and clean exports to
separate paths under `research/runs/E296`. Compare the study result
hash against [the original run](test.json) and verify the separate
coordinator key and inventory using the result's review checksum.
The original isolated branch and research checkout were absent.
Research stayed on local main. No production changes or outreach.
