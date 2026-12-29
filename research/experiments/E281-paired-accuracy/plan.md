# E281 · Paired human outcomes and choices

Frozen design, 2026-12-29. User requested a larger two-engine calibration
study. This is a single numerical experiment, separate from coach work.
No scheduler. No new checkout or branch. The historical research checkout
and ref are absent here. Run data admission in the existing isolated source
snapshot and keep the study commits path-limited on the existing branch.
Keep other staged work intact. Shared baseline 574e5d63, including P012.
The active **accuracy** comparator on both engines is the published
0.21367705872097242 slope and 21.42704255760559 inverse temperature.
SF19's separate annotation curve and old E011 comparator are not the baseline.

## Scope and sample

E008 had a CP development win against another baseline, E011 did not
confirm it, E004's WDL context gains were small and E272 only tested
synthetic aggregation. Here we use new players and matched roots with both
engines, actual production searches and a paired choice task. Test whether
per-engine refitting predicts human results and decisions materially better.
No ratings as features. Outcome prediction is observational. A random legal
alternative is not a second human assessment of move quality.

D003 is a deterministic derivative of verified D002 raw frames, not a new
download. Use the original D001/D002 admission code, chess parser, manifests
and evidence at 8be6edde5a84eddf6988c477613e068e11af0277. The newer Chess960
parser fails the pinned reconstruction check. Do not patch the check or
replace any historical input. Select with the frozen selectCohort function
at 600 per month, excluding *all* D001/D002 game IDs and lowercase player IDs
before selection. Reconstruct from registered frames on every invocation.
Retain the hashes, locators, roles, exclusions and dependency receipt.
The pre-existing selection and split salts now operate on disjoint players.
June–August 2026 public standard rated Lichess blitz only. Preserve both
colors, no player reuse. Each month contributes 300 training, 100 validation,
200 test. The 600 test games double E011. For a difference SD of .08 the
standard error is about .0033 nats. Small effects and subgroup differences
can remain unresolved. No optional stopping or sample extension.

One eligible decision per game. From nonforced plies 11, 31, 51, 71 that
exist, take the smallest SHA-256 of E281:ply:gameID:ply. If none exist,
use the same rule across all nonforced plies. Pick one uniformly sampled
alternative by the smallest SHA-256 of E281:foil:gameID:ply:uci among
other legal moves. No score, result or player feature informs either choice.
This symmetric sampling makes the conditional logit comparison meaningful
without conflating it with a full legal-choice likelihood. Limited to the
sampled decisions, including the survivorship of later plies.

## Searches and resource plan

Same history, played move and alternative across SF18 depth 16 Hash16,
SF19 Lite 20,000 nodes Hash32 and secondary SF18 20,000 nodes Hash32.
Use the maintained single-thread harness, maximum strength, MultiPV 1,
full startpos history, UCI WDL, cold hash per search, no tablebases.
Use exact PV recovery as in the app. At each root collect the unrestricted
best and both restricted moves, reusing the root if it matches. Deduplicate
identical queries within configuration. New histories must not silently
reuse a different protocol. Save CP or signed mate, PV, depth, nodes,
recovery, timings, networks and hashes separately from model output.
Missing or illegal data stop assessment. Report all engine calls and exclusions.
Pilot on four authored opening histories measured about 31–33 ms per
fixed-node search and 223 ms per depth search serially. Up to 16,200 primary
queries before reuse and recovery, roughly 26 serial minutes at pilot speed.
Plan up to 12 concurrent engines, allow 90 minutes and 80 MiB of compressed
observations. Check a small training-only batch before the bulk run.

## Frozen predictions and assessment

For each protocol separately, fit a positive CP slope on game points
(win 1, draw .5, loss 0, mover relative) at the root, excluding mates
on the union of protocols from CP assessment. Estimate by fractional
Bernoulli log likelihood. Fit a positive choice inverse temperature on
the difference of the played and sampled alternative expected scores.
Mates count as 1/0 in choice predictions. Solve both by monotone derivative
bisection on [.001,2] and [.01,100] respectively. Boundary solutions fail.
Compare with current fixed parameters, plus training-only constant outcome
and 50% choice controls. Report a secondary slope-only ablation. The test
includes signed mates in a separate all-root Brier diagnostic. Use identical
observations for paired deltas. A move-quality shift diagnostic uses the
actual public exponential transform with top move override, never as truth.

Lock the registered inputs and evaluation implementation before assessment.
Train only on 900 games. No tuning. Validation and one terminal test look
in a single deterministic job, no manual label inspection. Fit and test
cannot change the selection, stopping rule or thresholds. Require each
production protocol separately to clear both outcome and choice gates for
a joint recommendation. Require mean baseline minus candidate log loss
at least .01 nats for outcomes and .02 for choices, no Brier regression,
positive validation gain, and positive lower ends of Bonferroni-adjusted
98.75% paired percentile intervals (four primary comparisons, 10,000
game resamples, fixed seed 281). Require a gain against the simple control
and no mean log-loss deterioration over .02 in any group with at least
50 eligible games. Groups by mover rating below 1400, 1400–1799 or 1800+,
ply up to 31 or later, color, month and clock increment zero or positive.
Report smaller groups as unresolved. One observation per disjoint game
makes game the resampling unit. Secondary SF18 matched-budget results,
engine disagreement and displayed move-score changes are descriptive only.
Repeat assessment and independently check targets, fits and scores before
reporting. Do not promote a displayed game percentage on these endpoints
alone. A full-game usefulness target and independent reproduction would
also be needed. No new beta, aggregation or rating rollout on a failed gate.

## 2026-12-29 pre-search amendment

The original ply list copied the published SF18 schedule and would sample
only White except for forced-move fallbacks. Add the immediately preceding
even ply for each scheduled ply (10/11, 30/31, 50/51, 70/71) to make the
color guard meaningful, before any engine searches on D003 or outcome
summaries. The hashed choice rule, game counts, exclusion rules, split
and normalized digest are unchanged. Only eligibility counts, origin checks
and the aggregate cohort digest were inspected. Update the panel source
fingerprint for that amendment and reuse the same admitted data handle for
cache lookup. No change to the original archive or preflight code.

## 2026-12-29 supplementary checks before assessment

The pilot and collection progress are visible. No study predictions, scores,
choice outcomes or test results have been inspected. Keep every primary
decision above. Add two descriptive checks to distinguish the sampled-choice
task from what the extension reports. Neither can rescue a failed gate.

1. Apply the fixed and refitted parameters without further tuning to all
   legal moves at the 400 D001 SF18 depth positions and 600 D002 E008 SF19
   positions. Report mean multinomial negative log likelihood per game and
   separate original validation results. These archives were previously
   exposed and SF18 training positions favor its published model.
2. Measure the effect on actual displayed percentages. Use D001's 125
   full SF18 depth games and mirror them with SF19 at 20,000 nodes, same
   settings as above. Reuse matching prior keys and verify legal histories.
   First time a few training games. Expect about 15,000 further searches,
   under 30 minutes and 30 MiB compressed using up to 12 workers. Report
   mean scores and shifts, paired cross-engine disagreement, exact top
   matches, and sensitivity to unchanged alpha versus unchanged beta.
   Report the share of decisive games where the winner has higher accuracy
   only as a sanity check. Neither the result nor engine agreement establishes
   that a particular percentage is correct. Keep draws in all other measures.
   No choice of new model, threshold or approval based on this evidence.
