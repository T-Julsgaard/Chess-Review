# E319 · History and confidence

2026-12-31 · Development only · **Confidence screen failed**

[Protocol](plan.md) · [Aggregates](results.json) · [Main](main.json) · [Replay](replay.json)

**Keep this confidence claim out of the extension.** At all four history
lengths the rule flagged zero of 2,215 players. Coverage among flagged
players is undefined. All estimates were still evaluated. At six games
the estimated probabilities closely matched the overall rate while
missing important differences between groups.

The target is the pre-first-game Lichess blitz rating in the previously
examined [D017 panel](../../datasets/D017-longer-history/README.md).
These are retrospective E290 board-only estimates among players with
six eligible games. They do not measure SF19 performance, public scoring,
game quality or any individual player's true long-term strength.

## What longer histories changed

Each cell gives mean absolute error in points and the percentage within
200 points. General is the unstratified group. Rows by true starting band
also include supplements and overlap with general. Do not average the rows.

| Group | Players | 1 game | 3 games | 5 games | 6 games |
|---|---:|---:|---:|---:|---:|
| General | 1,500 | 237.6 / 50.6% | 201.4 / 56.7% | 191.4 / 59.4% | 187.8 / 60.1% |
| Below 800 | 57 | 461.4 / 12.3% | 442.4 / 8.8% | 436.9 / 5.3% | 435.0 / 7.0% |
| 800–999 | 284 | 373.8 / 24.6% | 359.7 / 19.0% | 352.9 / 19.7% | 352.7 / 18.3% |
| 1000–1399 | 583 | 246.3 / 48.5% | 214.4 / 51.1% | 208.4 / 53.9% | 204.0 / 55.7% |
| 1400–1799 | 856 | 190.9 / 60.7% | 151.6 / 71.0% | 139.3 / 74.3% | 134.8 / 75.0% |
| 1800–2499 | 435 | 277.6 / 40.2% | 248.5 / 43.9% | 240.4 / 46.9% | 237.5 / 46.9% |

Five games captured about 73% of the general improvement from three
to six. The mean gain from three to five was 10.0 points (descriptive
95% paired interval 6.7 to 13.4). The sixth added 3.6 (1.9 to 5.4).
Three to six gained 13.6 (9.9 to 17.4), helping 862 players and hurting
638. In 313 cases an estimate already at or below the target fell further.

Beginner mean error fell slightly from three to six, while fewer
beginners finished within 200 points. The mean gains were 7.4 points
below 800 (−14.4 to 30.2) and 6.9 at 800–999 (−1.6 to 15.5). The first
band remains below the 75-player minimum and only two came from general.
These are exploratory intervals on fixed estimates in an exposed sample.

## Confidence failed at six games

Each rotation used 900 general players for fitting and 300 different
general players for calibration. All assessments came from the remaining
fold. Actual bands were available only for audits. Positive bias means
the estimate was high. Misses exceed 200 points in the indicated direction.

| Group | Predicted within 200 | Actual hits | Mean bias | High misses | Low misses |
|---|---:|---:|---:|---:|---:|
| General | 60.1% | 901 / 1,500 | −18.5 | 262 | 337 |
| Below 800 | 60.6% | 4 / 57 | +435.0 | 53 | 0 |
| 800–999 | 60.2% | 52 / 284 | +352.7 | 232 | 0 |
| 1000–1399 | 59.5% | 325 / 583 | +183.9 | 253 | 5 |
| 1400–1799 | 59.9% | 642 / 856 | −20.0 | 80 | 134 |
| 1800–2499 | 60.7% | 204 / 435 | −223.2 | 2 | 229 |

Six-game Brier error was 0.239900 versus 0.240249 for the unconditional
control, a gain of 0.000350 against 0.005 required. No band lost more
than 0.02. Sparse bins triggered fallback for 62 general players.
The rule missed both the general 25% issuance target and all band
minimums of 20% and 30 flags. No selected group exists to check 70%
coverage. None of the thresholds were relaxed.

**Next step.** Keep five games as a comparison length for a richer
predictor. Test whether observable move patterns can separate beginner
overestimates from already-low estimates on independent data. Do not use
the true band to assign confidence, lower all estimates, or infer that
the average gain protects individual players.

## Reproduction

Two independent clean exports of the same frozen revision reproduced
the aggregates byte for byte. Run from the repository root with the
existing E281 verified source available.

```powershell
research/experiments/E319-history-confidence/run.ps1 -Revision 96aa042b9a68be72fcf7e961c9771cc94a7bbbba
```

Node v26.13.0, single worker, no engine searches. D001/D002 train
preflight passed for 185 artifacts per run. Both receipts matched the
E297 binding. Five synthetic tests passed twice and all nine E297
reference means agreed to one decimal. Study times were 11.848 and
15.093 seconds including guarded reads. Peak process memory was 657,416
KiB. Aggregate SHA-256 was
`229e0a4ca1b5246c2d6c447eb8b801192935a69301af93a6d065f54f9ccecc0b`.
Aggregate plus two manifests total 33,194 bytes within the 100 KiB target.
The guarded E297 derivative is reused in place. No new observations,
threshold changes, protocol deviations or production changes.
