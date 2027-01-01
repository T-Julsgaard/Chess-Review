# E389 · When can the unchanged Moves only estimate be shown reliably?

2027-01-01. Development diagnostic. A selection rule may withhold the
existing SF19 estimate. It may never change the number, replace it with a
research score or silently report an account rating. Study feasibility
**before** learning any rule. No extension changes or individual guarantee.

## Motivation and scope

[E315](../E315-moves-recognition/RESULT.md) found fewer large average
errors from its new point estimate, but also more cuts to already-low
estimates. On D020 alone, published SF19 Moves only exceeded the recorded
rating by at least 300 for 840 of 1,217 beginners. At most 377 of those
1,217 could be within 200. Showing at least half the sample, 609, would
therefore allow at most 61.91% within 200 even with perfect selection.
Rounding the estimate to 50 cannot fix an error of 300. This motivating
bound does not establish June feasibility. E319 studied board-only
history means, E318 a beginner alert and E317 ranges. Here the number
is fixed and the primary question is **one game's actual display**.

Use only June fit players and precomputed evidence as in E383. Require
the same frozen D001 D002 training permission, D025 manifest, inventory,
membership, E325 feature digests, E315 and E321 external models and
E376 training digest. Independently recheck all D017 identities against
the D025 reservation. Parse the mixed June archive under the guard, read
only role on excluded rows, unpack only fit rows and reproduce the full
E383 general comparison of shipped versus E315 on the first game,
including the paired interval hashes. Reproduce the same comparisons
on each separate supplemental group. No retraining earlier models or
loading E383 trees. No player or opponent repeats between histories.

Use only the first focal game for analysis, one observation per player.
No later game informs features, selection, target or band. H and later
direct estimates enter the archived integrity check only. Include all
10,000 general players. Keep the 76 targeted players below 800 and 369
at 800–999 separate as descriptive checks, never in the general sample,
fit, feasibility decision or threshold selection. All studied labels
are previously exposed. No new searches, data acquisition or reopening
of any validation or test cohort.

## Baselines and necessary capacity

S is the published SF19 Moves only estimate with the original 20,000
node evidence. B is E315 direct, analyzed independently for context
only. Neither is modified. For each, the primary hit is absolute
error **at most 200** between its current 50-point grid display and
the exact recorded pregame Lichess blitz rating. Also report raw score
against exact target, and display against rounded target as separate
sensitivities. Count boundary changes due to each rounding step. Report
signed error, MAE, high and low misses, and errors of 300 or more. Retain
the E383 direction audit for switching from S to B separately. Showing
S or withholding it never lowers S. Withholding is a missing estimate,
not a successful prediction or an error reduction.

Report all general players, all below 2000, below 800, 800–999,
1000–1399, 1400–1799, 1800–1999, 2000–2499, 1800–2499, and targeted
groups. At 20%, 25%, 50%, 75% and 100% shown, set k to the fraction
times sample size n rounded up. Report the most favorable hit rate
min(1,h/k) for h hits, along with missing hits for 70% reliability.
This ceiling assumes knowledge of every target. It is not a usable
selector. The maximum number that could be shown with at least 70%
hits is M = min(n, floor(10h/7)). All boundary tests use integer counts.

### Stop gate before any fitting

Only S on the primary scale can open the gate. Borrow E319's 70%
hit-rate and 25% general / 20% within-band screen. Require 25% also
for general below 2000, at least 30 displayed per mandatory group,
and at least 50 general players observed in each of the six disjoint
bands. Require the availability and 70% standard in each band,
splitting 1800–2499 at 2000. A sparse band is unresolved. Also sum
the six M values, and the first five M values, to verify both combined
availability floors under the individual constraints. These maxima
are simultaneously attainable **for an oracle on this sample** by
taking every hit then filling each band to M. Pooling preserves 70%.
Nothing here establishes that a label-free policy can approximate
this result. A failure or missing support stops before any supervised
fit. No other coverage or tolerance is an alternative gate. In any
event the 63 general players below 800 fall short of E319's 75 minimum
for any beginner safety inference. A feasibility pass cannot waive it.

## Conditional investigation only if the gate passes

Use the five deterministic E380 player folds on general ordinal. Each
player gets a single held prediction. Use general players in the other
four folds for training. Fit one fixed binary-outcome booster using
E322 unit weights and settings (240 depth-four trees, 0/100 hit labels,
Huber transition 250, shrinkage 0.05). Fit the identical comparator
using only S. The full model uses the 118 E315 game inputs and B.
Exclude account and opponent rating, outcome, identities, sampling
fields, time traces, future games and the actual hit. Include the
unchanged time control and increment. Also use the other folds' hit
frequency as a constant control. Divide each booster forecast by
100, clip to [0,1] and test at **0.70 or greater** with no threshold
selection, postfit calibration or retraining. The clipped values are
scores for an experiment, not calibrated probabilities.

Report on all players the mean squared hit-probability error (Brier),
mean score and observed hit rate, plus selected and withheld counts
and risks on both primary and raw scales. As a secondary check select
the highest S-only reliability scores within each held fold, matching
the number selected by the full model. Break ties by SHA-256 of
`E389:` plus zero-based general ordinal, then ordinal. Neither bands
nor outcomes can enter that ranking. Targeted stress checks use the
mean probability score over the five folds at the same fixed threshold,
one vote per person and no equal-count comparison.

Require the full selector's actual coverage and hit-rate floors above,
general Brier gain of at least .005 over the constant, no per-band
loss above .02 versus constant and positive general Brier gain over
S-only. Report paired 95% Brier gain limits for general and below 2000
with 5,000 deterministic player draws, seed 389 and fixed true-band
counts. Require a positive general lower limit versus both controls.
Report actual false-confidence rates including severe errors, even
on failure. These intervals condition on the realized folds and fits.
The gate uses the same players for feasibility. No safety, platform,
strength, performance or generalization claim follows. Do not select
another rule or commission an independent panel on these results.

## Reproduction

Freeze code and protocol before inspecting the outcomes. At repository
root with the pinned E281 source available run

```powershell
$study = 'research/experiments/E389-visible-reliability'
node --test --test-concurrency=1 "$study/reliability.test.mjs"
& "$study/replay.ps1" -Revision (git rev-parse HEAD)
```

Two sequential independent clean exports with preflight and guarded
receipts, one logical CPU and 6 GiB Node heap. Budget 1–3 minutes per
pass for checks and capacity, roughly 2–8 additional minutes if fitting.
Verify the first 36 inputs, E383 parity and the stop gate before invoking
any learner. If opened, check the first fold and stop before scaling if
the projected total reaches 30 minutes per pass. Require matching
receipts, scientific records, aggregates and any fitted tree artifacts.
Retain no player-level observations or predictions. Expect <8 MiB per pass.
Stop on missing or mismatched proofs, documenting any failure.
