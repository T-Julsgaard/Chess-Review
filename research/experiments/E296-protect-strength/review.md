# Independent game review · Local coordinator guide

2026-12-30. Preparation only. No participants, outreach or labels.
Never give a reviewer the results, repository, coordinator page or
key. This study does not authorize distribution.

## What to open

From the repository root, open `research/runs/E296/review-kit/index.html`
in a local browser. Only the generated page has a schedule. The
tracked [source](index.html) is an empty template. Try the two authored
practice pairs first. The practice file exercises the controls and
cannot measure reviewer reliability. Nothing is submitted online.
A download is the only persistent answer copy. Save before closing.

The [study](study.mjs) generates the kit before computing any test
scores. Its private `coordinator.json` lives **outside** the kit in
the original test run folder. It holds game indices, randomized orders,
side swaps and file hashes. It contains no answer labels. The
[generator](kit.mjs) works only with game records admitted for E296.
Rerunning the guarded study reconstructs the kit. Never change a
packet after assignment.

## Design

1. Take each player's first pair with the same result, checking
   games 1–2, 1–3 and 2–3 in that order. Both games use the same
   clock setting. Shuffle by a fixed hash and retain up to 200 pairs
   in complete tens. No engine score, mistake count or agreement
   threshold selects a pair. This subset differs from the automated
   contrast in [the plan](plan.md).
2. Three schedules each cover the same pairs once, independently
   shuffled with randomized A/B placement. Each HTML block contains
   ten pairs. Only the side being judged, positions and moves
   accompany a neutral block code. No explicit results, account IDs,
   clocks, ratings or model answers. Final positions may reveal
   results. Public move sequences are potentially identifiable.
3. Judge the player at the bottom of each board using the
   [existing rubric](../E289-beginner-validation/human.md).
   Visit all positions, then rate each game and state a preference,
   tie or uncertainty. Focus on the decisions the player made.
   An opponent's gift is weak evidence of exceptional play.
   No engine, external search or discussion.
4. Save the completed block locally. The organizer checks one
   selection of JSON files at a time, with no persistent record.
   The first valid return per block counts. A duplicate raises
   a warning and would need adjudication before analysis. The
   checker verifies structure only. It cannot authenticate files,
   verify independence or judge review quality.

## Before any future human study

Get separate authorization for recruitment, distribution and data
handling. Finalize and register the study before inviting anyone.
Use qualified independent reviewers with conflict checks and no
exposure to predictions or results. Pilot workload and fatigue on
unscored material. Randomize blocks within schedule. Each reviewer
stays on one schedule, with a different reviewer for each of the
three presentations of a pair. Use breaks and an assignment log
separate from answers. Supply only an isolated assigned block.

Freeze the comparisons and a power calculation for the actual
assignment structure. Proposed analysis follows the earlier
[human protocol](../E289-beginner-validation/human.md). Undo A/B swaps
using the private key. Require two of three votes for a preferred
game, account for ties, exclusions and missing data, and measure
reviewer agreement before assessing either ranking method. Use
paired comparisons on common support with uncertainty accounting
for shared players, blocks and reviewers. Evaluate exceptional and
poor separately with explicit denominators, precision, recall and
false alarms. Three votes per pair do not create three independent
game pairs. One result alone cannot validate a personal-best claim
or support an Elo conversion.

## Local checks

`node research/experiments/E296-protect-strength/browser.mjs`
generates synthetic files in a temporary scratch folder. With
`local` appended it checks the generated organizer and practice
pages only. Both modes use a temporary Chrome profile and synthetic
responses. No real reviewer file is opened.
