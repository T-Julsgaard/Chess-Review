# E417 · Restrict larger changes to beginner forecasts

2027-01-02. Register before measurement. June development only.
[E416](../E416-four-forecasts/RESULT.md) found good beginner gains
but damage in the upper middle when H replaced B on agreement.
[E414](../E414-single-player-rank/RESULT.md) improved all four
averages with smaller changes but missed beginner targets. Test
whether using H only when it predicts a beginner can combine these
advantages. The 1000 boundary is the existing study band boundary.
No threshold search.

## Inputs and actions

Use E416 admission with verified D001 D002 training permission, D025
June fit only. Reproduce E415 and E416 results from the hash-locked
held score cache. Use all 10,000 general histories, same game-three
rating y, six bands and two scales. B is the mean of three E315
estimates. H is the E321 plain history score. Plain and pace are
the E414 single-player conversions. Do not use y to choose an action.

In the clock-free version, qualify if H and plain are both strictly
below B and D(H) < 1000. Timing additionally requires pace below B.
D is E415 display rounding. On qualification take H in either rule.
Otherwise keep B in the restricted rule, or use the corresponding
E414 forecast in the hybrid. Use exact raw forecasts, then round.
Report the two switches separately against B and the original E414
forecast. Count how many initially at or below target fall further,
including the incremental effect of switching. Report upward as
well as downward switches, since H may exceed the E414 forecast.
Separate rounded ties. Record mean absolute gain, gross harm,
100-point improvements and losses as in E415.

Use paired strata and fixed-mix player draws from E415 for display
gains and gross harm versus B (5,000 draws, seed 415), placing the
two rules in separate fixed comparisons. For the change in gain
relative to E414 use E386 paired player draws with seed 322. Hold
forecasts fixed. Estimates describe the development panel only.

## Coverage diagnostic

Allow perfect choice per person inside the B, plain and pace range
on every row. Additionally allow H on qualifying rows, or in a
separate relaxation whenever D(H) < 1000 even without agreement.
Use E415 exact capacity and minimum required count outside each
range. This is intentionally generous even for the clock-free rule.
If those bounds miss a target it cannot be reached by changing
only the choice of score inside the permitted ranges.

Preserve half of each positive H gain and a positive gain on both
scales in each beginner band. No loss at 1000–1399, 1400–1799,
1800–1999, under 2000 or overall. No further low cuts or lowered
rounded ties. A band below 100 precludes confirmation. Report
average and safety outcomes separately. No production changes,
training, July evaluation or model selection.

## Reproduction

~~~powershell
$d = 'research/experiments/E417-beginner-routing'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

Run twice from clean exports, one logical CPU and 6 GiB Node heap.
Estimate one minute each, limit 15 minutes each. Interrupt and
restart from the pinned revision. E417_CACHE accepts the identical
E415 held.json.gz from either export. Match all input, receipt and
output hashes. Target under 4 MiB aggregate evidence.
