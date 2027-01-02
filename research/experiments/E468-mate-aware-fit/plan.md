# E468 · What changes when training respects a delivered checkmate?

2027-01-02 · D025 June development · [E467](../E467-mating-decision/RESULT.md)

## Question

Separate the effects of updating a tactical benchmark from training
with the corrected comparisons. Use E467's verified one-bit edits
only. Never remove earlier mistakes. The original data and code
remain frozen. This is a research comparison of single-game
performance, not a new account strength predictor.

## Controls

Verify E452–454, E460, E462 and E466 aggregate hashes. Require the
two E467 legal replay masks and normalized records to match. Verify
the mask hash and length before indexing in the E453 order. Check
the number of changes, replay E467's entire benchmark report, require
at least one relevant edit in general fit and verify original and
corrected E324 memberships. No new searches or reclassification.
Train only on general June fit, keeping each outer fold fully
excluded from training and the quality reference. Keep all other
settings fixed, including E454's optimizer and regularization, E460
ranks and E462 aggregate scoring. Use E454's original selection of
one widest pair per player separately for each set of labels.

## Comparisons

Lock the outcomes before training. On the exact same scores, compute
the E467 changes in selection. Refit the curve using revised training
pairs. Compare both E462 pooled Peers and its pooled account-free
performance percentile to the old fit and RMS separately on each
of the following groups. All paired changes use the same players
and game pairs on both sides.

* Original and revised choices, including the corresponding E377
  incomplete and E314 exceptional cohorts. Keep general fit,
  calibration and extra beginners separate.
* Unchanged E324 mate control, including the original opposed and
  aligned comparisons. Also check the original E466 material choice
  without requiring the same result. No reselection of these controls.
* Verify RMS, current SF19 and Moves only scores unchanged. Count
  display movements by band and whether the edited games themselves
  fall, tie or rise. No implication that a training label correction
  should mechanically raise all affected games. Record flat histories,
  matches to rounded account and changes of 300+ Peers points.
  Retain learned curve diagnostics separately. No grid selection.

## Decision

For each pooled display require E462's RMS protection checks on
revised choices and report the same checks on the historical ones.
Require positive 800–999 agreement change in both general samples
with strictly positive lower 95% limits, nonnegative changes below
800, incomplete 800–999 and all, incomplete and exceptional pairs
in both intermediate bands. No strict reversal of a joint RMS and
learned win, no aggregate increase over RMS in flat triples or,
for Peers, matches on the 50-point account grid across both general
samples. Additionally require nonnegative change versus the old fit
on the revised 800–999, incomplete intermediate, mate and material
comparisons (last two aggregated across bands per general sample).
Inspect the small cells. Ties count half. Use E452 whole-player
paired 5000-draw intervals with seeds starting at 468 in report
order, omitted under 40 players or for degenerate limits. Intervals
condition on fit. Even a pass is for independent follow-up only.
Never use the historical failure as a reason to undo a confirmed
benchmark correction. No fresh-month evaluation or production edits.

## Verification

Run `./research/experiments/E468-mate-aware-fit/replay.ps1 -Revision <full freeze hash>`
from the root with E281_SOURCE, E453 run
`b1f95b5282274b1f90f5eb205f6b0f7c` and E467 run
`1f71874bd540494cb66d39eff8ad3be4`. Two independent clean exports,
one logical processor, 6 GiB heap, inherited pilot under 180 seconds,
1800 seconds per pass. Estimate 3–6 minutes each, under 4 MiB per
tracked file. Restart interrupted runs from scratch. Require matching
normalized records, receipts, scores and targeted checks.
