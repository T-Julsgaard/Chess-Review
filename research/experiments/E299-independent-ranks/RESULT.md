# E299 · Independent ranking and stability test

2026-12-30 · Reproduced · **Reject all four combinations for release**

[Plan](plan.md) · [Data](../../datasets/D018-independent-ranks/README.md)
· [Finding](../../findings/F043-independent-ranks.md) · [All results](results.json)
· [Readiness](../../RATING-REVIEW.md)

The Stockfish 18 ordering gains survived, but Stockfish 19 gains
were smaller and uncertain. Under 800, the full peer variant on
SF19 put 16 cleaner games in the bottom fifth, up from 8. The
blend kept cross-engine disagreement within limits. Only the
SF18 peer blend cleared its individual performance checks. We
required both engines to pass. No production changes.

## Does the displayed rating move?

Using the shipped SF19 contextual calculation on 5,160 supported
player-games, 388 (7.5%) matched the recorded rating when both
were rounded to 50. Eight of 1,720 players got one displayed
estimate across all three games. Zero matched their rounded account
rating in all three. This addresses repeated estimates in this
sample of rated Lichess blitz games only. These are offline
calculations. No claim about the original bot game, player mix,
Chrome state or the SF18 contextual path.

## Independent comparison

All 1,720 players have three games. No account from earlier work
appears. General sampling preceded lower-band recruitment. For
961 players a pair differed by at least five percentage points
on the legal-move tactical check. Take the largest difference per
player. A lead means the cleaner game ranks at least 20 points
higher, a reversal at least 20 lower. Net is leads minus reversals
as a share of pairs. These are automated comparisons. They cannot
establish a human preference or account strength.

Control is E288. Full is the [E298 candidate](../E298-performance-loss/RESULT.md),
adding bounded centipawn loss. Blend uses 40% of full and 60%
of control after ranking. Moves ranks against a global distribution.
Peers compares with similar rated players. Fixed reference, 6,300
training sides per engine. Minimum effective local support 71.3.
No fitting here. These ranks are distinct from the shipped Elo
estimate. No extra engine work is implied by recomputing the ranks
from saved observations. Runtime cost needs a separate check.

All changes in percentage points. Adjusted intervals use 20,000
paired player bootstrap replicates, seed 299, 99.375% coverage per
comparison for eight contrasts. Require at least three points gained,
lower bound above zero, reversal growth at most two points and each
extreme error up at most three points in tested groups. Same-result
pairs (455) and the E294 realized-event contrast (693) are descriptive.

| Variant | Leads | Reversals | Net gain | Adjusted interval | Same result | Realized | Performance check |
|---|---:|---:|---:|---:|---:|---:|---|
| Moves full SF19 | 411 → 423 | 188 → 184 | +1.66 | -2.91 to +6.24 | +0.22 | +0.58 | interval, gain, extremes below |
| Moves full SF18 | 410 → 446 | 187 → 144 | +8.22 | +3.85 to +12.59 | +7.91 | +4.47 | extremes below |
| Moves blend SF19 | 411 → 421 | 188 → 179 | +1.98 | -0.83 to +4.89 | +1.32 | +3.17 | interval, gain, extremes below |
| Moves blend SF18 | 410 → 429 | 187 → 171 | +3.64 | +0.83 to +6.45 | +3.96 | +1.30 | extremes below |
| Peers full SF19 | 419 → 440 | 195 → 191 | +2.60 | -2.19 to +7.39 | +2.20 | +4.18 | interval, gain, extremes below |
| Peers full SF18 | 425 → 461 | 201 → 159 | +8.12 | +3.54 to +12.80 | +8.79 | +4.76 | extremes below |
| Peers blend SF19 | 419 → 421 | 195 → 176 | +2.19 | -0.83 to +5.20 | +2.42 | +1.59 | interval, gain |
| Peers blend SF18 | 425 → 434 | 201 → 177 | +3.43 | +0.42 to +6.45 | +3.30 | +2.02 | Pass |

### Below 800

All 124 qualifying pairs. The cleaner game falling into the bottom
fifth accounts for every Moves only extreme-error failure. Four
additional cases mean 3.23 points, just above the three-point limit.
The small differences need replication. The SF19 full peer
variant also flagged four more worse games in the top fifth.

| Variant | Cleaner in bottom fifth | Worse in top fifth | Reversals | Net gain |
|---|---:|---:|---:|---:|
| Moves full SF19 | 44 → 51 | 12 → 13 | 30 → 32 | -4.84 |
| Moves full SF18 | 46 → 51 | 13 → 8 | 29 → 21 | +5.65 |
| Moves blend SF19 | 44 → 48 | 12 → 13 | 30 → 33 | -4.03 |
| Moves blend SF18 | 46 → 50 | 13 → 10 | 29 → 28 | 0.00 |
| Peers full SF19 | 8 → 16 | 22 → 26 | 29 → 39 | -6.45 |
| Peers full SF18 | 12 → 18 | 21 → 17 | 30 → 26 | +7.26 |
| Peers blend SF19 | 8 → 11 | 22 → 19 | 29 → 31 | -1.61 |
| Peers blend SF18 | 12 → 11 | 21 → 16 | 30 → 28 | +0.81 |

The [additional reversal check](safety.md) found the following
subgroup increases above two points, all already rejected.

- Moves full SF19 800–999 +2.01
- Moves blend SF19 Below 800 +2.42
- Peers full SF19 Below 800 +8.06
- Peers full SF19 800–999 +2.68

### Net gain by starting band

Each pair of values is SF19 / SF18. General includes all starting
bands and overlaps the rows below. The full panel includes extra
lower-rated players. Do not treat it as representative traffic.

| Sample | Pairs | Moves full | Moves blend | Peers full | Peers blend |
|---|---:|---:|---:|---:|---:|
| General | 607 | +3.29 / +8.40 | +3.46 / +3.79 | +3.95 / +7.74 | +3.13 / +3.46 |
| Below 800 | 124 | -4.84 / +5.65 | -4.03 / 0.00 | -6.45 / +7.26 | -1.61 / +0.81 |
| 800–999 | 149 | -2.68 / +11.41 | 0.00 / +7.38 | -0.67 / +14.09 | +4.03 / +6.04 |
| 1000–1399 | 290 | +5.52 / +10.69 | +3.45 / +4.83 | +6.21 / +8.28 | +1.38 / +3.45 |
| 1400–1799 | 270 | +0.74 / +3.33 | +0.74 / +2.22 | +1.85 / +2.96 | +0.74 / +1.85 |
| 1800–2499 | 128 | +6.25 / +11.72 | +9.38 / +3.13 | +8.59 / +12.50 | +8.59 / +6.25 |

### Agreement between engines

All games / general only. Wide gaps are at least 20 rank points.
Limits are +1 point in wide gaps, +0.5 in average absolute gap,
and at most one point of lost agreement on bottom, middle or top.
Full changed wide disagreements from 174 to 374 games for Moves
and 204 to 428 for Peers. Blend produced 168 and 194 respectively.

| Variant | Wide gaps | Mean gap | Category agreement | Check |
|---|---:|---:|---:|---|
| Moves full | +3.88 / +3.00 | +1.83 / +1.49 | -4.34 / -4.17 | Fail |
| Moves blend | -0.12 / -0.28 | +0.16 / +0.03 | -0.27 / +0.14 | Pass |
| Peers full | +4.34 / +4.14 | +2.04 / +1.75 | -3.80 / -3.11 | Fail |
| Peers blend | -0.19 / -0.33 | +0.18 / +0.08 | -0.19 / +0.33 | Pass |

## Separate question · playing strength

Average three predictions per person and compare to their recorded
rating before the first game. Mean absolute error in Lichess blitz
rating points, SF19 / SF18. Plain removes clock features from E284.
E284 uses available clock evidence. Bias is prediction minus rating.
This descriptive comparison uses no supplied rating as a predictor.
A short run of games cannot establish true playing strength.

| Starting band | Players | Shipped Moves only | Plain | E284 | E284 bias |
|---|---:|---:|---:|---:|---:|
| General | 1200 | 218.2 / 214.9 | 184.7 / 183.7 | 182.0 / 180.2 | -10.7 / -12.3 |
| Below 800 | 147 | 464.5 / 440.8 | 377.9 / 367.3 | 344.1 / 333.4 | 339.8 / 329.0 |
| 800–999 | 199 | 396.6 / 382.8 | 300.8 / 298.6 | 277.5 / 274.4 | 270.6 / 268.3 |
| 1000–1399 | 461 | 255.6 / 251.3 | 182.0 / 181.1 | 176.2 / 174.5 | 129.6 / 128.7 |
| 1400–1799 | 583 | 145.6 / 148.3 | 142.9 / 143.0 | 144.7 / 143.6 | -11.2 / -13.6 |
| 1800–2499 | 330 | 238.5 / 227.7 | 220.3 / 219.3 | 217.9 / 216.0 | -197.9 / -196.0 |

E284 reduced errors of at least 300 in the general group from
340 to 236 / 327 to 228. Below 800, 81 / 79 of 147 still missed
by at least 300. Near 1400–1799 the improvements over shipped
were just 0.9 / 4.7 points and Plain did slightly better than
clock-aware E284. Higher up the bias reverses. No uniform deduction.
Next investigate conservative strength uncertainty using independent
beginner data and test what the browser actually displays.

## Reproduction

[Collection](../../datasets/D018-independent-ranks/test-scores.json)
took 84 minutes. [Test](test.json) and [clean replay](replay.json)
ran at `adc82a6a` in 399 and 400 seconds. Receipts, code, frozen
inputs, collection and aggregate SHA-256 matched exactly.
From the repository root with verified caches, use PowerShell.

```powershell
$dir = 'research/experiments/E299-independent-ranks'
node --test "$dir/*.test.mjs"
& "./$dir/replay.ps1" -Task panel
& "./$dir/replay.ps1" -Task study
```

The [script](replay.ps1) runs the matching data preflight and
writes to a fresh export. Compare the printed aggregate hash with
[test.json](test.json). All E299 processes finished.

## Search recovery

From the repository root in PowerShell, one controller only. If
an unfinished run needs to stop, request a pause and wait for
paused status and process exit before shutdown. The controller
checks for a pause between engine queries. An incomplete game
can restart. Complete games are verified from atomic checkpoints.

```powershell
$study = 'research/experiments/E299-independent-ranks'
node "$study/collect.mjs" status
node "$study/collect.mjs" pause
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE -eq 0) { node "$study/collect.mjs" resume }
```

Preserve `research/runs/E299/search/` and the D018 caches and
earlier dependencies listed in [the dataset](../../datasets/D018-independent-ranks/README.md).
Admission and provenance checks repeat on resume. Never overwrite
a finished inventory. After completion use the clean scoring replay.
