# E305 · An evidence-first rating preview

2026-12-30. Research-only design and regression audit in disposable
Chrome profiles. No package, real install, runtime edits, invitations
or model changes. The extension's calibrated review and search settings
are the sole sources for this preview. Test what a user would see,
rather than inferring a strength label from one game.

## Design rules

Present observed first-choice matches as a count over nonforced
decisions. Use the actual rating evidence for Moves only and SF19
context. For SF18 context use the primary search, including on a
return from Moves only. Never request a missing search. Distinguish
primary and fixed-node searches. Explain exact matches, the limits
of one game, recorded account rating, actual method, missing ratings
and unsupported peers. Never assert identity, intent, fairness,
forced loss or playing strength from agreement.

Offer comparison details by activating the count. Keep the existing
calculation intact. Identify what the rounded value estimates. Do
not show a number with fewer than ten decisions. Do not present a
precise SF19 peer estimate when the E302 strict ending applies.
Explain the engine evidence instead. A high count is no substitute
for a calibrated skill prediction. Do not silently lower a rating.
The SF18 contextual path lacks a corresponding fixed-node screen.
A candidate for user review only, including the choice of replacing
the overview Elo with a count. English display prototype, no release
or human-comprehension claim.

## Frozen comparison

Use the [E300 controlled cases](../E300-browser-ratings/plan.md)
and [recorded outputs](../E300-browser-ratings/test-results.json).
No raw human games. Load a fresh git export of the original engine
and assets, only patch the exported display for the prototype.
Exercise both sides in two builds, both modes, reloading, switching
and the automatic fallbacks. Replay on a second disposable export.
Verify every rating, recorded input, eligible count, engine,
top-choice count, search plan and visible state against E300.
Check the new UI content on both sides, focus and close, automatic
fallback and suppressed values. No additional engine request
per disclosure. Confirm that opening the dialog does not change
batch identity and that the pure summary has no engine dependency.

Measure computation separately on completed state, after warmup,
seven batches of 100 two-player summaries per case. Require the
95th percentile of per-batch means across all cases to be at most
2 ms per pair. Compare complete review times descriptively with
E300. Do not claim a population latency change from two runs.
Check desktop and narrow layouts, accessibility names, switching
and no external resources in the local preview. Keep all evidence
in research. No editing or shipping production until user review.
