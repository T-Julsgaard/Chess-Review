# E359 · Peers criteria and pair selection

2027-01-01. [Protocol](plan.md). [Results](test-results.json) · [Main](test.json) · [Replay](test-replay.json)

**The choice of benchmark changes the answer.** On D018 below
2000, the displayed RMS Peers margin over the current SF19 Peers
formula changes sign. Replacing the default would be premature.

| Ordering proxy | Selected players | Selected margin | All eligible | Eligible but unchosen |
| --- | ---: | ---: | ---: | ---: |
| SF18 WDL | 399 | −10.03 | −10.28 | −12.14 |
| SF18 fixed curve | 516 | +4.46 | +4.51 | +6.21 |
| Legal mistakes | 560 | +4.38 | +3.45 | +2.70 |

Values are percentage points with half credit for ties and equal
weight per player within a column. The sign persists outside selected
pairs. The WDL to fixed-curve swing was +14.48 points (descriptive
95% interval +9.44 to +19.52). Player composition contributed +5.57,
restricting to cross-eligible comparisons +4.11, selection 0.00 and
the criterion itself +4.81 (−0.70 to +10.32). Rounding explains the
sum difference. Of 286 common players, 181 had identical selections
and directions, 19 opposite directions on the same pair and 86
different pairs. For WDL versus legal mistakes, the corresponding
counts were 29, 41 and 131. Just 96 pairs from 89 players satisfied
all three criteria. Only 46 were unanimous.

Switching engines with a fixed rule gave much more consistent
directions conditional on both passing the comparison checks. Of
483 SF18 WDL pairs, 360 qualified with SF19 and 343 agreed. Player-
weighted agreement was 95.02% for WDL and 95.65% for the fixed curve.
Abstentions, shared engine lineage and correlated errors matter.
This does not independently establish a correct human ranking.

In the frozen decomposition of the −10.03 WDL margin, switching
loss scale contributed −6.64 and aggregation −9.40. The weighted
quality convention recovered 5.26 and rounding 0.75. Account and
mapping contributions averaged zero. On 288 jointly eligible SF18
pairs from 250 players, matching the scoring scale to the criterion
yielded only +1.47 for RMS (−0.47 to +3.40). Neither a mapping-only
fix nor a change of scale resolves the benchmark choice. E355's
quiet comparison remains underpowered.

Both isolated exports of `d639702f` reproduced E355 and agreed on
the aggregate (`93224c76`, 206.176 and 205.528 seconds). No engine
searches. This is diagnostic reuse of the same observations.

## Reproduction

No real data or engines were run during preparation. Eight synthetic
tests check eligibility, abstention, missing support, both raw scales,
player weighting and covariance, complete reproduction on an artificial
example, and exact decomposition of both game selection and scoring
steps. One early test assigned synthetic scale predictions whose
order did not match its intended labels. Correcting the fixture made
the expected agreement hold. No numerical field evidence was used.

From the repository root, set `$revision` to the full committed source
revision including E355 evidence. Reuse E355's pinned source and the
existing E297 exclusion roster and E299 frames. Do not fetch new data.

```powershell
$study = 'research/experiments/E359-peer-criteria'
node --test --test-concurrency=1 "$study/study.test.mjs"
& "./$study/replay.ps1" -Revision $revision
```

This runs both exports sequentially with one CPU affinity and test
preflight in each. The runner reports the two output locations under
`research/runs/E359/` and checks receipt, code, source, selector,
observations, protocol, environment and results. The E355 aggregate
must reproduce exactly, including its original bootstrap. If either
run is interrupted, repeat the same command into fresh directories.
Record any failure before revising.

## Reading the aggregate

Start with `groups.under2000`. Multiply ordering credit or a difference
by 100 for percentages or percentage points. Gaps go from the first
criterion to the second. For example, `differences.wdlCurve.values.actual_rmsMinus_shipped`
shows the change in the displayed RMS advantage over shipped when
moving from WDL to the fixed curve. Its native difference is the sum
of player mix, cross-eligibility restriction, pair selection and
criterion. The opposite and different-game components are a separate
breakdown of the common-player difference. Do not add them twice.

For each criterion compare `decisions` native, all and notChosen.
Inspect the component sums in `components` for the effects of scale,
aggregation, peer mapping and display. `diagnostic.sf18` shows
identical pairs judged by both SF18 criteria. `match` is the matched
scale advantage. `diagnostic.votes` shows agreement with majority
direction only when all three criteria speak. A sole dissenter
does not establish which judgment is correct. Missing interval
limits include thin cells and constant contrasts. The quiet-pair
gate and unresolved findings of E355 remain unchanged.
