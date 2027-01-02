# E451 · Keep both checks for early warnings

2027-01-02 · [Plan](plan.md) · June development only · Both alternatives fail

Across the 3,295 games below 1800 without an E377 research marker,
using only the engine's win/draw/loss (WDL) scale almost doubles the
number selected. The extra coverage has a large cost.

| Selection | Notes | Legal hits | Both WDL ≥.30 | Both joint ≥.30 | Both joint ≥.20 | Either joint <.10 | Either best |
|---|---:|---:|---:|---:|---:|---:|---:|
| Original two checks | 1,318 | 271 | 1,267 | 960 | 1,283 | 6 | 0 |
| New when originally silent | 1,170 | 5 | 758 | 7 | 152 | 381 | 2 |
| Fallback combined | 2,488 | 276 | 2,025 | 967 | 1,435 | 387 | 2 |
| Original displaced | 389 | 68 | 362 | 263 | 373 | 4 | 0 |
| Earlier replacement | 389 | 0 | 237 | 2 | 51 | 124 | 1 |
| WDL first | 2,488 | 208 | 1,900 | 706 | 1,113 | 507 | 3 |

Descriptive totals include extra beginners. Joint requires both the WDL
and common pawn curve at 250k nodes per search. A legal hit at the
exact move uses E448's immediate mate or realized avoidable exposure.
It misses longer tactics and positional errors. The deeper engines
are correlated, and keeping a second scale in the validation favors
the original two checks. Even on WDL alone, retention on added cases
was 64.8% versus 96.1% on original cases.

## Registered screens

| 800–999 additions | Players | Notes | Matched legal gain, pp (95%) | WDL ≥.30 (95%) | Joint ≥.20 | Cleaner / worse |
|---|---:|---:|---|---|---:|---:|
| Calibration | 66 | 71 | +2.87 (−0.81 to +8.06) | 46/71 (53.62–75.68%) | 14/71 | 17 / 22 |
| General fit | 60 | 63 | 0 (degenerate) | 41/63 (52.46–77.05%) | 6/63 | 16 / 22 |
| Extra beginners | 56 | 60 | +1.89 (0 to +6.52) | 38/60 (50.85–75.00%) | 3/60 | 18 / 14 |

Both general samples meet support and worse-game exposure requirements
at 800–999. Both miss corroboration, WDL and size requirements.
The all-band guard also fails in calibration (under 800 has two new
notes on cleaner games versus one on worse games) and general fit
(two moves became best at 1000–1399). Earlier selections lose legal
hits and joint .20 counts in every general band. No rescue by the
supplement. See [all strata](train-results.json) for paired changes,
sample sizes, intervals and decisions.

## Reproduction and follow-up

Freeze `27e5cf8c3ac47b6e5fe99038298140c450fcba80`. Run `6b573fb5b81f41a791d9733561e18c57`,
attempt `183c66cffd2945c9893b64d7be36df8e`. The [main](train.json) and
[replay](train-replay.json) passes took 217.609 and 224.380 seconds
on eight workers. They match on [receipt](train-receipt.json), normalized
records, results and 529,361-byte compressed proof per pass. The four
tracked JSON files total 125,288 bytes. Retrieve ignored proofs at
`research/runs/E451/<run>/<attempt>/<stage>/research/runs/E451/<stage>/proof.json.gz`
or follow the plan. Each pass evaluated 1,559 additional decisions,
reusing 21 searches per build. SF19 and SF18 used 2,468 and 2,466
distinct queries respectively including imports. No change in scope.

Next compare the two rating methods on the same players' games with
and without original warnings. A bad move alone cannot establish
a poor game or justify a lower estimate of lasting strength. No change
to scoring, public analysis, accuracy or the extension.
