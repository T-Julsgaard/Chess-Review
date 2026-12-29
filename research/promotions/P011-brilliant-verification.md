# P011 — Verify decisive sacrifices and explain the offer

2026-12-29. User-authorized production change on local main after review of
the Brilliant audit. Baseline `067d88b4`. No release, automatic research,
new fitted parameters or change to research acceptance.

## Decision

Adopt targeted alternative checks and the narrow forced-mate exception in
[the active policy](../../tools/calibration/BRILLIANT_MOVES.md). Use the
identified piece in two-line Insights, including a stationary piece offered
by declining to save it. The original paired scores remain authoritative.
The [regressions](../../tests/brilliant-verification.test.mjs) cover cached
and fresh results, agreement, conflicts, both colors, variations and the
Insights wording. The selected scope is classification and explanation only.

The four composed examples in the policy were used in development. On the
one-line default the first and third now reach Brilliant, while the easy
alternative in the second keeps Best. The fourth illustrates an explanation
for an existing fork and the effect of verifying a high engine score.
These are checks of mechanics. They do not measure real-world precision,
recall, rating effects, agreement with other services or user satisfaction.
No new games were acquired or used for the comparison. The D001 inspection
preflight refused the changed lib/chess.js reconstruction dependency. The
historical data and provenance records were left unchanged.

## Exclusions

An exploratory diagnostic added non-capturing checks only on the first ply
after acceptance in the material search. It credited nine points for the
clean knight fork and nine for the back-rank control in the regression.
In the latter, every king reply permits Nxa6 but then Rb1 is checkmate.
The search visited 21 and 35 positions respectively, up from one each.
Reject that extension. A legal fork after forced acceptance in an engine
line is useful for explaining the idea without promising material gain.

Do not require a shallow engine to miss the move. For the third composed
position, cold one-line SF18 already found Qg8+ at depth 2 while SF19 Lite
still preferred Rxb4 at depth 8. Both saw mate by depth 16. This is a
search-sensitivity example, with 16 MiB hash, one thread and full skill,
separate from SF19 Lite's normal 20,000-node scoring pass. No independent
human difficulty labels support a threshold or rating bonus. Retain the
existing quality thresholds, voluntary piece requirement and pawn exclusion.

## Integration and limits

The existing idle worker checks two lines at the review depth on eligible
one-line roots. It can pause or stop before verification. An unverified
decision retains its ordinary label, and no new work is scheduled for a
non-candidate in the default review. One-line panel display, Great,
numerical scoring, engine builds and library schema stay unchanged. Saved
alternatives remain context-bound. The library is not rescanned in bulk.
Revert the production commit to roll back the rule. Saved annotation
searches use the existing optional format.

Real Chrome checks used disposable extension copies and isolated profiles.
The four positions ran with both bundled engines at the default one-line
setting, with Insights enabled in regular and Dopamine modes at widths
760, 1024 and 1600. All 48 measurements fit at most two lines. No additional
searches are performed to write explanations.

The implementation and this record share one local commit. The production
suite passed 2,330 tests, source verification passed and lint reported zero
errors and nine warnings. No numerical fitting or historical study replay
was performed.
