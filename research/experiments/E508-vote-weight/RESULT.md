# E508 · Reweighting the votes cannot retain the beginner targets

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June fit

**Close the E507 vote approach.** Even a separate monotone rule for
every vote count and perfect hindsight over adjustment depth cannot
reach the original beginner targets. The timed ceiling at 800–999 is
22.39 displayed points saved, with 67.47 required. Do not include
these reference votes in any developer comparison or release.

## How much weight helps?

Start from [E503](../E503-first-step-safety/RESULT.md) and use only
the votes from [E507](../E507-held-ordering/RESULT.md). Each column
uses the same out-of-fold predictions, with the best mixture chosen
in hindsight. Positive numbers are decreases in Brier loss.

| Weight on fraction of votes supporting a cut | Timed | Plain |
|---|---:|---:|
| Original E507 | −0.003932 | −0.006466 |
| Best single weight | 0 | 0.000009 |
| Best nondecreasing by vote count | 0.00000011 | 0.000047 |
| Best unrestricted by vote count | 0.000183 | 0.000378 |

For timed, subtracting the geometry control from the vote prediction
and adding that direction to E503 gave initial improvement slope
−0.000744 [−0.001649, 0.000173]. Plain gave −0.000620 [−0.001537,
0.000331]. No positive weight improved either unclipped quadratic
along that direction. Limits use E507's 5,000 conditional cluster
draws. These are development diagnostics, not generalization tests.

## Can any decision rule in this family pass?

For each vote count independently, select a player only if everyone
with equally or more favorable safety and vote fraction is selected.
Use E505's full denominators across 10,000 general June histories.
Allow the best possible depth toward H from rank R for each admitted
player independently on each scale. Compare reduction in mean absolute
error against the E315 three-game mean B. The target is exact rating
before game three. Strict requires E503 safety from R. Relaxed only
excludes cutting raw or displayed R at or below target, crediting any
positive gain despite other violations.

| Selection | Below 800 display / raw | 800–999 display / raw |
|---|---:|---:|
| Required | 87.63 / 90.05 | 67.47 / 68.73 |
| Timed strict | 28.57 / 28.65 | 22.39 / 23.77 |
| Timed relaxed | 28.57 / 28.65 | 22.39 / 23.77 |
| Plain strict | 28.57 / 31.02 | 15.34 / 16.72 |
| Plain relaxed | 31.75 / 34.39 | 15.34 / 16.72 |

Only one timed beginner below 800 and six at 800–999 could be
selected under strict protection. Of the eligible players, 52 of
58 and 218 of 316 received no vote. Changing weight cannot add
evidence for those people. This result is limited to selection by
these scores within count. Keep strength estimation separate from
the practical single-game comparison. Next research should test
new information from the games before revisiting selection.

[Main](train.json) and [replay](train-replay.json) reproduced
the E507 aggregate and forecasts. Frozen revision
`1979c07e014aa68d9b8ba5857f3d2fbd6c83b59d`, run
`b4cf77c2cd9549c19a6be8ed9431cde8`, one logical CPU for
85.406 and 84.635 seconds. [Receipts](train-receipt.json), results
and normalized records matched. The four JSON files total 142,561
bytes. All 801 tests and source and engine checks passed before
the separate developer comparison work. No deviations, engine
calculations, production edits in this study or July access.
