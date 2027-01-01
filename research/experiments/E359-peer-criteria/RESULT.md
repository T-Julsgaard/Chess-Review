# E359 · Peers criteria and pair selection

2027-01-01. [Protocol](plan.md). **Prepared for two frozen exports.**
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
