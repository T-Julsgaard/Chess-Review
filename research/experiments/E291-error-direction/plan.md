# E291 · Predict the direction and cost of a correction

2026-12-30. Baseline 6084e7f3. Development only. No production,
new acquisition, outreach, previous confirmation labels or new
searches. The prior isolated research checkout and branch are still
absent. Keep research changes scoped on local main. Follow
[F034](../../findings/F034-beginner-peers.md). Separate both modes.
Do not infer a game's performance Elo from its recorded rating.

## Data and budget

Guard D001 and D002 through the pinned source. Reconstruct D004
training (2,850 games) and validation (900), plus only the 300
reserved D010 reference games registered by D011. Use existing
matched 20,000-node observations for both engines. D011 test stays
closed. No E289 augmented classifier. Both sides together. Verify
disjoint accounts, hashes, legality and order. The E284 board model
and E289 original detector were fit on D006. The E290 board model
also used the other 1,400 D010 games. Check development parity with
E290. Keep compact feature checkpoints with no identifiers. Estimate
under 20 minutes and 60 MiB of derived checkpoints per run. Smoke
check the inputs before processing all rows. Reproduce in a clean
export and compare deterministic hashes separately from timings.

## Moves only

E284 is the control. Obtain predictions for the D004 training sides
from five whole-game folds, rebuilding the E283 engine component on
the other four with its already selected hyperparameters. Combine
with the disjoint frozen E284 style model. No E283 training predictions
on their own games. Score D004 validation and D010 with frozen E284.
D004 validation has influenced earlier tuning and is development data.

Train a second stage on D004 out-of-fold predictions. Compare using
only D004 to adding D010 reference examples, keeping any evaluated
D010 fold out of that fit. Predict the sign of errors and expected
absolute error change from bounded corrections. Compare small tree
ensembles to a transparent low-dimensional model. Use own move
statistics, board habits and engine evidence only. No actual rating,
opponent rating, game result, identity or sampling group at inference.
Bound clock changes by 100. Verify hidden-clock invariance and
preserve high estimates. Freeze grid and diagnostics before scoring.

Development screen per build, all relative to E284. Require ≥30 MAE
gain below 800, lower absolute bias and improved hidden-clock MAE.
No MAE loss at 800–999, 1000–1399, 1400–1799 or overall D004
validation, no >5 loss at 1800–2499 and no >1 percentage point
increase in sub-800 estimates among intermediates. Show tradeoffs
when nothing qualifies. Use individual bands on D004 validation and
D010 reference pooled for beginners. For 1000+ and overall use D004
validation only. No inference from post-selection comparisons.

## With rating

For each D010 fold exclude both players of every target game from
peers. For D004 validation use all 300 D010 reference games. Compare
E290 expanded against opponent-balanced versions at the same support.
Reweight training peers by rating gap and individual rating using
D004 as the target mix. Do not require the user's opponent rating.
Return to E289 local at 1000 and preserve exact identity above.
Also report D004 validation alone since the D010 sampling design
can distort tail frequencies. Measure quality CRPS and both fifths
separately below 800 and at 800–999. Require full coverage, ≥1%
pooled CRPS gain, no band CRPS loss or increase in summed fifth
frequency error, and no loss on pooled D004 validation beginners.
Estimate future independent sample sizes before further collection.

## Cost and exit

Benchmark marginal scoring on cached inputs and time board feature
extraction separately. Report machine, sample counts, median and
p95, not a browser latency claim. No added engine calls. Keep the
<1% full-analysis target for future integrated tests on multiple
PCs. If a family clears development on both builds, plan separate
fresh confirmation before claiming improvement. Otherwise record
the limiting tradeoff and avoid a costly confirmation of a failed
candidate.
