# E334 · Can a player lose Brilliant without a real choice?

2026-12-31. Preregistered follow-up to [E323](../E323-brilliant-evasions/plan.md), [E326](../E326-brilliant-verification/plan.md) and [E328](../E328-real-brilliant-labels/plan.md). The in-check change and the rule for testing a local save are fixed. Register before examining E332 outcomes. No tuning, production changes, reviewer contacts, fresh game collection or opponent searches.

## Fixed question and decision

For a focal player responding to check, does the current app award Brilliant on a voluntary-offer rationale when no legal move could avoid a local material loss on that piece? The candidate removes only the shortcut in `couldBeSaved` that treats a currently unattacked piece as safe while the player is in check.

The primary count is **completed current Brilliant awards lost by the candidate on changed cases with no legal local save**. One or more constitutes evidence of the specified mechanism on this fresh panel. Report distinct histories and games as well as decisions. Zero means no instance found. Treat a missing eligible set as uninformative.

Require zero lost Brilliant awards on locally savable offers, zero additions, preservation of every unchanged positive control, no award change with unknown local proof, complete paired coverage and identical original scores in both arms. Count confirmations of voluntary positives only when the independent oracle finds a save and the app awards Brilliant after book checks. Zero such controls leaves retention unverified. Report unresolved checks separately. A failed guard does not change the measured count. Success would justify further review of the local rule, without implying general precision, aesthetic merit or permission to release.

## Admission and selection

Use the August D025 test games and designated focal side only. Require D001 and D002 test preflight and [E332](../E332-fresh-brilliant-offers/plan.md) guarded admission with E325 holdout and E330 training locks, complete replay, provenance, ordered membership, raw and decoded artifact hashes and frozen SF19 observations. Neither E325 nor E330 test outcomes are required. No training on August observations. Use all records in these disjoint groups.

1. Every in-check difference in the board offer or score-screen category, including removals, additions, replacement pieces and other changed offer details. Retain all of these even when score gates already reject Brilliant.
2. Every unchanged in-check **ordinary** offer passing both screens, as a positive-control group. Preserve controls withheld for opening theory in the denominator of the screen and report them separately.

Reject duplicate targets, out-of-range indices, wrong player, non-check or forced positions in the selection, changed cases outside check, or mismatched scores, move history, board offers and categories. Do not select by book, final app outcome, acceptance by the opponent, rating, local proof or search result.

## Reproduction correction · 2026-12-31

The first committed export at `74dadbe4` stopped during the inherited
synthetic tests before opening the study panel. Include the missing
E328 summary module imported by those tests in the exported files and
code inventory. Repeat both clean exports. Selection, implementation
of the comparison, outcomes and decision rules are unchanged.

## Matched evaluation

Use the shipped classifier in separate current and candidate instances via the E326/E328 application harness. Load only legal standard-start histories through the played move. Omit players, ratings, clocks and results. Check the original prior board, actual played capture or quiet move, promotion identity, full UCI history and resulting position. Verify the [CC0 opening dictionary](../../../ATTRIBUTIONS.md#opening-book) from [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings), bundled Git blob `115b43483947fced8677f973cf9b2c4da3a11f5e`, and the E320 application calibration binding. Do not fetch replacements.

Reuse the exact compact paired focal best and played scores. The missing opponent scores cannot change the earlier book, forced and Brilliant tests. Do not infer the ordinary fallback category or estimate ratings. Re-run a primary search only where a decisive candidate in either arm needs missing top PV, bound, rank and depth evidence after checking opening theory. Use one fresh, hash-verified SF19 Lite worker, WDL, skill 20, cold Hash 32 MiB, 20,000 nodes, one line, exact recovery and an exact restricted search if the move differs. Require identical original best move, centipawn or mate and WDL observations. Both arms share the same primary.

Use the actual one-line panel setting with review depth 16 and Hash 16 MiB. Service the union of target verification requests once, from the full starting history, using a fresh SF19 Lite worker at depth 16 with two lines and skill 20. Submit only to requesting arms via `rememberAnnotationSearch`. Record rejected, pending and conflicting checks. Do not label an unresolved verification as an award. Validate score immutability and the independently screened offer after classification, without revising the labels. Compare Brilliant versus other, not other categories.

For every offered piece in either arm, use E328's independent, bounded exhaustive legal check of all evasions, credit for material captured or promoted, and same-square capture and recapture minimax. A legal outside move allows stopping an exchange. Treat the 20,000-node cap, ambiguous piece identity and either production budget exhaustion as unknown. Report replaced targets separately and retain both proofs. A legal material save can permit mate or otherwise be unsound. A local proof cannot establish the practical merit of an alternative.

## Reporting and reproduction

Report current and candidate first and final awards, genuine local saves, unavoidable losses, unknown proofs, correct and adverse removals, additions, changed explanations, opening-book outcomes, top versus non-top, stationary offers and verification counts. Separate changes from controls and general from supplemental players. Show below 2000 and bands by initial history rating. Count sampled decisions only. These selected, dependent cases cannot estimate population frequency. No inferential intervals or multiple-candidate search.

Freeze the study and upstream records before measurement. From the repository root with installed project dependencies and the E325/E332 cache prerequisites, run `./research/experiments/E334-fresh-brilliant-labels/run.ps1 -Revision <full-freeze-hash>`. Require two sequential clean git exports, synthetic tests including missing prior-score checks, E326's two positive/negative development templates, pinned guards and byte-identical aggregate and compressed observations. Store commands, source and protocol digests, receipts, settings, costs and compact anonymous evidence. Never print game rows. One CPU-heavy worker at a time, 15 seconds per search operation, up to 30 minutes per export, 6 GiB Node heap and 16 MiB retained evidence. No randomization. Stop on operational or integrity failure and record deviations. Browser interaction, cache invalidation, interruptions and live panel timing remain outside this check.
