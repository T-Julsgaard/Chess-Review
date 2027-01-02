# E501 · Which information predicts a helpful first step?

2027-01-02 · D025 June fit only · exploratory information diagnostic

[E500](../E500-local-choices/RESULT.md) found little evidence for better
decisions among similar forecasts. Does restoring the original move or
clock features identify which players would benefit from the same
displayed adjustment?

## Frozen design

Recreate E414 and E418, verify the E489 nested archive and reproduce
E493, E497 and E499 predictions and fit proofs. Reuse 10,000 general
histories. Keep B (mean of three direct estimates), H (history model),
R (rank estimate) and their grouped folds. The target is the recorded
blitz rating immediately before game three. E493 extraction uses outer
predictions for held players and E489 predictions excluding both the
player's fold and the outer fold for training. Fit on valid clocks for
both branches. Apply plain fallback for missing clocks. Verify feature
alignment, omission masks, serialization and held label invariance.

Primary question is a single 50-point displayed decrease from timed R
where E418 admits one. Separately test a 50-point displayed increase
toward B when possible. Use E499's first interpolated raw step. Ignore
raw-only raises. Fit displayed absolute error saved divided by 50,
including partial gains and losses. Each eligible training player has
unit weight. Use E418 standardized ridge (0.05), clip to [−1,1].

* Summary uses the first 11 E404 columns (B, H, gap, rounded scores,
  residuals, time control, direct range and median) plus R, rounded R,
  R minus B, R minus H, eligibility and protected score (zero if absent).
* Add 179 E404 move aggregates, 12 E414 clock features, or both.
  Plain uses summary and moves. Summary already includes evidence
  indirectly via the forecasts. Test only incremental information.

## Readout

Primary contrast is mean squared prediction error saved by both blocks
over summary, timed decreases. Report other arms, clock-only and moves
controls, upward decisions, and band results as secondary. Keep the
number of E499 displayed changes in that direction in each held fold
and clock availability cell. Rank high to low prediction with ascending
general row as tiebreaker, even for negative scores. Compare to E499
recipients given the same first step. Neither direction can borrow
volume from the other. These are separate comparisons, not a policy.

Show raw and displayed mean points saved per eligible player against
holding R, helped and harmed counts, new cuts from low or tied R.
Compare the richest model with each control using 5,000 paired
player resamples within actual bands (seed 501, 95% percentile,
minimum 100 eligible rows per reported interval). Freeze decisions
and fits during resampling. These descriptive intervals omit training
uncertainty and repeated study selection. Require positive lower
bounds on primary error saved and displayed gains over summary and
E499, and no loss to either or holding R on either scale in both
1000–1399 and 1400–1799 before pursuing this full combination. Retain
the existing E499 release protections for any future proposal.

## Execution

Run replay.ps1 -Revision <frozen commit>. Two sequential clean archives,
one logical CPU, 6 GiB Node heap, 45 minutes and 32 MiB output per pass.
Verify preflight, hashes, receipts and normalized records. Retain only
aggregates in Git. Ignore local compressed aligned observations, which
contain derived features only and must be guarded for reuse. No new
downloads, engine calculations, evaluation access or production edits.
