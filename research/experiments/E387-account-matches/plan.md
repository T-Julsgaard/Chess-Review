# E387 · Does a displayed estimate follow the account through three games?

2027-01-01 · Frozen descriptive audit of exposed July histories. One CPU. No fitting, tactical selection, engine searches, changes to the extension or release decision.

## Why this is a separate question

A number can equal the recorded account rating in every game while changing from game to game. It can also stay constant without ever matching the account. A printed estimate in steps of 50 cannot literally match an off-grid integer. Separate these outcomes on the **same three games** for each player.

* [P012](../../promotions/P012-rating-fallback.md) documented a real older error. Insufficient peer support could return the recorded rating with an unadjusted flag that was ignored. The [current route](../../../lib/calibrated-review.js) accepts an adjusted comparison only, otherwise trying Moves only when evidence permits. No missing estimate counts as a match here.
* [E299](../E299-independent-ranks/RESULT.md) found eight constant SF19 contextual displays in 1,720 D018 histories and zero histories matching the rounded account all three times. [E309](../E309-depth-context/RESULT.md) found 38 matches when rounding both numbers and two exact header matches in 676 SF18 validation sides. [E300](../E300-browser-ratings/RESULT.md) separately tested rendered numbers, converter, fallback, reload and mode changes. Its scenarios cannot measure the frequency of a repeated display.
* [E335](../E335-peer-confirmation/RESULT.md) counted per-game rounded matches and constant triples separately. Its [underlying bins](../E330-peer-quality/metrics.mjs) do not say how often the account matched all three times. [E341](../E341-move-response/RESULT.md) measured one altered decision in first games only. Here use all games unchanged, all opponents and outcomes, no intervention or contrasted pair. The two earlier studies saved no reusable row table for this calculation.

## Admission

D001 and D002 test permission through the existing pinned snapshot. Use [D026](../../datasets/D026-fresh-confirmation/README.md) July standard rated blitz triples at one clock in increasing recorded start order. These are selected games, potentially with others intervening. Reuse E335 signed test games and sparse focal node scores, roster and enrollment replay. Use D025's full reserve and E330's separate June reference. Validate hashes, protocol, role, clock, masks, player disjointness, registered counts, E335 and E341 matched runs and model bindings. Recheck all legal roots and repeated queries, including previously completed segments when resuming.

Primary group of 7,201 natural players starting below 2000. Secondary overall natural frame of 8,000 and starting bands below 800, 800–999, 1000–1399, 1400–1799, 1800–1999 and 2000–2499. Report expanded below 800 with 15 extra targeted histories separately. Use the actual integer pregame header in each game. No live rating, alternate account assignment or person-level identity prediction.

## Frozen methods

1. Shipped SF19 Peers, WDL game quality and the published contextual model. Record adjusted support separately. A failure is missing for this method even if the application would use Moves only.
2. Shipped SF19 Moves only from the same nonforced choices.
3. E315 direct, frozen SF19 one-game estimate without the optional guard. No account inputs.
4. E335 RMS Peers using E330 June reference, E313 softening and actual-header support requirements. The raw output means **after** softening, before display. No RMS output on unsupported games.

Use E315 game features on complete focal histories with null clock samples as in E341. Assert equality with the separately decoded nonforced move fields. Validate raw peer projections against E330 and the E335 per-game rounded matches and constant triples for both primary peer methods on its original actual-and-fixed support. The first header affects only this replication check and group membership. Reproduce the E341 first-game count of decisions and E335 all-game query coverage. Any discrepancy stops the run before publication.

## Prespecified outputs

For each method and group count supported games and complete histories. For each of three projections retain the same raw estimates throughout. Raw means strict numeric equality without clipping, unit means round the estimate to a single integer after clamping to 0–5000, grid means the application rule of nearest 50 after clamping, ties upward. The latter two are deterministic renderings. Unit is a sensitivity only. No rounding recommendation or extra precision claim.

* **Literal** compares to the original integer header. **Band** compares after applying the same projection to the header. Unit and raw have the same header. Grid literal implies grid band, and is impossible off grid. Count game matches among all supported games and separate on-grid and off-grid headers. Include counts of clipped estimates.
* On complete triples count exactly 0, 1, 2 and 3 matches. Cross-tabulate **all three match** against **the same estimate three times**, separately for literal and band. Report how many constant estimates or three-match histories had varying raw estimates and how many survive unit rendering. A score can follow all three changing headers. A constant estimate can coincide with a constant account, or neither. Keep the four cells.
* In the primary group give the grid cross-tabs within three disjoint header patterns. The original integer is constant, it changes within one rounded band, or the rounded band itself changes. Also count how many headers are multiples of 50 in each history. Give complete-player 95% Wilson score intervals for literal, band and constant triple proportions as descriptive sampling context only. A zero count cannot establish impossibility.
* For the primary group give paired histories gaining or losing each of these grid outcomes when comparing RMS to shipped Peers and direct to shipped Moves only. Exclude an incomplete side of either pair and give counts. This measures visibility, never whether a changed estimate was deserved.

A reported all-three match describes these headers and scores, not an account lookup or the cause of the uninstall. D026 has at least ten choices, headers under 2500, no bot-import metadata, no SF18 depth-16 search and no saved UI state. Sparse focal searches cannot stand in for a complete application review. The study cannot reproduce a user's session, measure extension-wide prevalence or test unsupported 3200 contexts.

## Execution and interruption

After committing source, run `powershell -NoProfile -File research/experiments/E387-account-matches/replay.ps1 -Revision <full hash>`. Two isolated committed exports, main and replay, run sequentially. Budget about 15–35 minutes per stage, with a two-hour limit per invocation and stage. Stop on a 36-game scoring pilot projecting over two hours per stage. Process 24,045 games in each stage and reuse existing signed score archives. No engine workers. Allow room for two extracted copies of the admitted compressed inputs, model packages, temporary archives and local checkpoints. The aggregate per stage is capped at 8 MiB.

Record the printed 32-character run ID. Interrupt with Ctrl+C. Repeat the command with the same revision and `-Resume <run ID>`. Each attempt uses fresh exports. Revalidate receipts, exact code, model and input hashes. Reuse only contiguous verified prediction checkpoints for that revision, environment and stage. Each segment contains up to 250 whole players. Keep the hash chain, exact offsets and stage identities separate. Discard incomplete temporary writes by ignoring their names. Reject corruption, gaps, mixed contexts and concurrent writes. After a failed integrity check start a fresh run and preserve the original evidence. On completion compare exact result and receipt bytes plus deterministic run metadata and observation hashes. Keep per-game checkpoints private under ignored research runs. Retain verified summaries and run proofs only.
