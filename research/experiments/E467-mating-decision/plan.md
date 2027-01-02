# E467 · Checkmate instead of taking material

2027-01-02 · D025 June development · [E466](../E466-tactical-sensitivity/RESULT.md)

## Question

A move can deliver mate and bypass an available clean capture. E289
can mark that as an adverse decision. Determine whether this happens
in the data, how many of E466's 86 disagreements it explains, and
whether correcting only that event changes the failures for beginners
and intermediate players. The original analysis scores and labels
remain intact. This is a separate benchmark audit.

## Legal verification

Reproduce the E452–454, E460, E462 and E466 hashes and compare the
June fit and calibration game archives against the E453 input hashes,
D025 manifest and joint membership digest. Verify all triples in
order including samples, roles, ratings, folds and decision counts.
No other month or new search. Include all 29,385 focal games from
the original 9795 histories starting below 1800.

* On every archived nonforced focal mate and both games of every
  pair shared by the mate and material-rate comparisons in either
  order, replay the full history with pinned chess.js and E294.
  Require the original game facts to match. Distinguish E294's
  aggregate missed (missed mate) from event.missed (missed capture).
* Independently replay the last move of each identified focal mate
  from its legal history. Require a genuine checkmate with more than
  one legal option and an exact E289 event match. Confirm that a
  legal alternative satisfies E289 clean, the played move does not,
  and no drop, missed mate, offered mate or realized loss occurs on
  that ply before removing one adverse count. Preserve every earlier
  event, the number of decisions and all other fields. Never credit
  a missed mate, an ordinary check or a forced choice as an edit.
* Keep the edited flags as a one-byte-per-game array in each ignored
  output, hash and compare the two arrays. Never expose histories.

## Comparisons

Within the original 248 common general comparisons, report aligned
and opposed separately, always orienting the display toward the
game delivering mate without a missed or offered mate. Count edits
in either game (both can end in mate), sole versus additional earlier
events in that mating game, and whether the same two games still
conflict, no longer satisfy the five-point gap, tie, or agree. Report
changed E324 selection separately, since a third game can intervene.
An earlier error does not invalidate a real mate. Neither a mate nor
the rule alone establishes which entire game is stronger.

Keep the original E324 evaluation. With scores frozen, repeat
selection from all three games, including initially ineligible
players, after the one-event correction. Verify unchanged E324 mate
pairs and identical scores under the mate-only control. Count
entries, exits, replacements, reversals, exceptional gains and losses.
Preserve incomplete and exceptional subsets on their respective
chosen pairs. Compare RMS, half and pooled for Peers and the
account-free percentile on both original and revised choices, plus
current SF19 Peers, Moves only and Direct for context. Recheck
original changes against E466. Show the original and revised E460
direction checks in general fit and calibration separately. Include
extra beginners separately. Bootstrap paired player differences
with 5000 draws as in E452, seeds beginning at 467 in output order.
Omit intervals below 40 or for degenerate limits. Combined general
figures are descriptive. No retraining, release or change to a
previous outcome. If a legal defect occurs, test a corrected
training objective prospectively while retaining the original
evaluation for comparison.

## Execution

Run `./research/experiments/E467-mating-decision/replay.ps1 -Revision <full freeze hash>`
from the root with E281_SOURCE and ignored E453 run
`b1f95b5282274b1f90f5eb205f6b0f7c`. Two independent clean exports,
one logical processor, 6 GiB heap, inherited pilot under 180 seconds,
first 50 legal audits projecting under 1200 seconds for all requested
audits and 1800 seconds per pass. Estimate 2–6 minutes each, under
4 MiB per tracked file and 29,385 bytes for each ignored mask.
Restart interrupted runs from scratch. Require matching normalized
records, receipts, scores, masks and targeted checks. No production
edits.
