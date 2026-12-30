# E294 · Additional checks before scoring

2026-12-30. Diagnostics only. Keep all four registered comparisons.

- For each engine match early drops with ≥5 discounted decisions
  before recovery to early drops with none. Use one game per
  account across pairs, without replacement. Require the same
  starting band, rating within 100, drop timing within five
  decisions, best WDL and size of two-curve loss each within 0.15,
  mean log legal choices over the first ten decisions within 0.25.
  Greedy nearest normalized L1 distance in panel order. Report
  unmatched counts. For length comparisons also report all early
  drops regardless of later recovery. Score prefixes with the
  same reference as full games and prefix-specific peer context.
- Compare a game with a realized clean loss, offered mate or
  missed mate to an event-free game by the same person with the
  same result. First chronological qualifying pair. Independently
  count both engines' first drops within one decision of each
  other. Shared architecture and games limit this agreement check.
- Prepare local blinded review blocks for a separate, prospective
  assessment via the E289 rubric. Take the first same-outcome pair
  per player in chronological pair order, independent of all model
  scores and tactical flags. Order players by a study-specific hash,
  use complete groups of ten and report any remainder. Three
  independent presentation orders. Keep the key and redacted games
  under ignored run directories, verify block hashes on replay.
  No invitations, transfers, responses, human result or distribution
  of coordinator files. These materials require a separate approved
  review before use. The earlier D009 blocks are a separate project.
- Use the same intermediate safety checks for all four methods as
  in the plan. Starting bands index repeated players, per-game rating
  determines peer context. Give both the signed direction and the
  magnitude of movements. Compare absolute scores for the same
  game to isolate reweighting from reference recalibration.
