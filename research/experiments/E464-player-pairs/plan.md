# E464 · Sensitivity to the chosen games

2027-01-02 · D025 June development · [E463](../E463-grid-sensitivity/RESULT.md)

## Why

E324 takes one pair with the widest legal tactical rate gap from
each three-game history. This may obscure what happens on other
games by those same players. Before trying another change to the
formulas, check whether relative gains and losses are specific to
those selected extremes. The remaining comparisons may share games.
They cannot be used as independent validation.

## Population and denominators

Reproduce the E452–454, E460 and E462 aggregate hashes, reference
calculations and held-player exclusions. Keep the 9795 players in
their original groups, including the 445 extra beginners separately.
Enumerate (0,1), (0,2), (1,2). Orient cleaner game first. Use the
E293 absolute adverse-decision rate difference at least .05 minus
1e−12 and the original E324 choice with its first-in-order tie
rule. Verify selection, exceptional status, exact selected counts
and order changes against E460 and E462. No missing scores allowed.

For each original selected cohort (all, E377 incomplete in either
selected game, exceptional under E314) report the following.

1. The original chosen pair per player.
2. All qualifying pairs for exactly those players. Compute the mean
   for each player first and average players equally. Cohort labels
   belong to the selected pair. A different pair need not qualify
   as incomplete or exceptional.
3. Among those same players with another qualifying pair, show their
   chosen and remaining changes and the paired difference (remaining
   minus chosen). Never give zero credit for an absent comparison.
4. Supplementary check with incomplete and exceptional filters applied
   directly to each eligible pair. Show pair and player denominators
   and overlap with the original selected cohort. Do not mix these
   populations or substitute them for the original checks.

Report the number of histories with zero, one, two or three eligible
pairs and tied largest gaps. For the all-player cohort also separate
remaining pairs tied for the largest gap from smaller ones. Check that the selected pair appears
exactly once for every qualifying player.

## Analysis

Evaluate learned, half and pooled displays against their RMS
counterparts for Peers and the account-free percentile. Use displayed
order, half credit for ties. For each of the four summaries report
within-player agreement changes and descriptive 95% paired player
intervals. Resample contributing players with replacement, keeping
their complete comparisons together. Use 5000 draws per comparison,
E452's generator, seeds starting at 464 in output order and
zero-based sorted ranks 124 and 4874. Omit intervals below 40
contributors or if endpoints coincide. For the common-player check
also bootstrap the difference of changes directly.

Check E460 direction requirements separately on the chosen pair
and the player-weighted all-pair view of the same original cohorts.
Require positive 800–999 agreement change, nonnegative below 800,
on incomplete 800–999 and on all, exceptional and incomplete
comparisons in each intermediate band in both general samples.
Check whether the direction of **any** protection failure flips
to passing when expanding the comparison, and whether remaining
pairs differ from chosen on common players. No change to prior
outcomes, no deployment, no rescue by extra players. Intervals do
not adjust for many checks or refitting. E454 used the selected
contrasts of the training players. All later-month results stay out.

## Execution

Run `./research/experiments/E464-player-pairs/replay.ps1 -Revision <full freeze hash>`
from the root with E281_SOURCE and ignored E453 run
`b1f95b5282274b1f90f5eb205f6b0f7c`. Two independent clean exports,
one logical processor, 6 GiB heap, inherited pilot under 180 seconds,
1800 seconds per pass. Estimate 2–4 minutes each and under 4 MiB per
tracked file. Restart interrupted runs from scratch. Require matching
normalized records, receipts, scores and targeted checks. Reuse
all observations. No additional engine time or runtime edits.
