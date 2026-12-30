# What changes in the move labels?

2026-12-31 · **Test the move labels separately from the numerical rating.** Changing the build can change a label even when both searches give identical centipawn scores. In a constructed lost position, the 19 Lite review praised a queen giveaway. Both engines recognized the same giveaway when it turned a winning position into a loss. The Brilliant checks worked as designed in these examples.

## Exploratory protocol before running

Use the [local runner](../../../scripts/bench/engine-game-quality.mjs) and the existing [app test harness](../../../tests/helpers/app.mjs). Restore the shipped calibration instead of the harness's mock slope. Keep the opening book empty. This check uses only synthetic inputs. Refer to published summaries for real games. Do not open game records, refit a model or change the extension.

1. Isolate the annotation policy by giving both builds exactly the same score pair for the same quiet non-top move. Use a3 or its Black reflection, with a different legal first choice. Cross best scores of −600, −300, −100, 0, 100, 300 and 600 centipawns with drops of 1, 20, 40, 60, 80, 100, 120, 160, 200, 250, 300, 400 and 600 centipawns. Check color symmetry. Count category changes and transitions into or out of mistake, miss or blunder. These are controlled software inputs, not evaluations of the opening or estimates of real-game frequencies.
2. Use hand-composed positions and their color reflections with the shipped WASM engines. Include a forcing queen sacrifice, the same offer with alternative winning resources, an unsound offer, a tempting queen capture allowing mate, a missed drawing defense, stalemate, a quiet knight retreat permitting a back-rank mate and a quiet pawn ending without a truth label. Verify legal lines independently of the engines. Report the first-pass and verified classifications. For a requested Brilliant check, run the real two-line search and require the scoring evidence to remain intact. Distinguish the mechanical decision from a claim of human brilliance.
3. Use one pinned Lite build at a time with the shipped UCI parser, scoring coordinator and classifier. 18 at depth 16 and Hash 16 MiB, 19 Lite at 20,000 nodes and Hash 32 MiB. Both use skill 20. Targeted verification uses depth 16, Hash 16 MiB and two lines. Limit each engine operation to ten seconds, record failures and preserve all planned cases. Review the observed score pairs under each classification curve as a sensitivity check.

Use the [paired engine benchmark](README.md) and published research to contextualize exceptional performances. Single-position fixtures do not establish strength or game-level quality.

### Exploratory extension after the first eight templates

The two mating offers had additional mating alternatives. The unprotected offer was already lost by both searches. Before the follow-up, add three templates with reflections. Give the defender an additional rook on a8 or knight on d7 in the first position to challenge the alternative win. Remove the opposing queen in the unprotected case to check a giveaway from a better starting position. Preserve all original cases and distinguish the follow-ups.

### Diagnostic after the first comparison

The unprotected offer differed across engines in both colors. On this template only, cross the two normal search settings with both engines. Classify each score pair with both annotation curves. Changing the search setting changes Hash as well as the stopping rule. Keep these alternate settings out of calibrated review and rating calculations.

## What changed when only the scoring curve changed?

The [classifier](../../../analysis.js) uses the fitted outcome slope 0.213677… for 18 and [0.368208 for 19 Lite](../../../lib/public-scoring.js). The game accuracy calculation uses the fitted formula for both. In the 91 fixed score pairs, 31 changed label when we changed only the annotation curve. Five entered the serious group and two left it. The entire result repeated with the colors reversed. The percentages of changed labels in a real review depend on the distribution of positions, not this grid.

| Same score pair for both engines | 18 label | 19 Lite label |
|---|---|---|
| 0 to −60 cp | Good | Inaccuracy |
| 0 to −120 cp | Inaccuracy | Mistake |
| 0 to −250 cp | Mistake | Blunder |

From 0 to −120 cp, the expected-points drop on a 100-point scale is 6.38 on the 18 curve and 10.87 on the 19 curve. This crosses the ordinary 10-point mistake boundary. In a heavily lost position the steeper curve can instead give **less** weight to a further loss.

## What happened with actual searches?

Each row covers one composed board and its color reflection. The two orientations received the same final labels in every row. The three follow-ups were chosen after the first eight results. They are controls, not independent validation.

| Played move or situation | 18 | 19 Lite |
|---|---|---|
| Forced queen offer with a second mate available | Best | Best |
| Added attacking rooks, second mate available | Best | Best |
| Unprotected queen offer, already lost | Blunder | Excellent |
| Take a queen instead of mating, allow immediate mate | Blunder | Blunder |
| Ignore the drawing bishop capture and allow mate | Mistake | Mistake |
| Stalemate instead of mating | Miss | Miss |
| Quiet knight move permits a back-rank mate | Mistake | Mistake |
| Quiet pawn push, no independent strategic verdict | Excellent | Excellent |
| Follow-up with extra defending rook | Best → Brilliant | Best → Brilliant |
| Follow-up with extra defending knight | Best → Brilliant | Best → Brilliant |
| Follow-up giveaway from a winning position | Blunder | Blunder |

Each build requested eight two-line verifications. Four had a second mating line and remained Best. In the other four, the runner-up was evaluated at least five pawns worse than equality for the mover. The winning offer became Brilliant. The rules engine independently checked that the queen must be taken and the attacker can then mate immediately. The assessment of alternative lines comes from a finite engine search. All 16 verification results were accepted without changing the paired scores, primary lines, numerical review or accuracy state. These setup positions have no eligible full-game rating.

### Why a queen giveaway can look excellent

On the unprotected offer both engines already returned zero WDL expected points for their best move and for the played move. 18 saw a forced mate against the player after giving away the queen. 19 Lite at 20,000 nodes saw a worse centipawn value. The latter went from −964 to −1270 cp for White. That changes the 19 annotation curve by just 1.87 percentage points, inside Excellent. The 18 curve gives 5.09, inside Inaccuracy. The upgraded queen-hang control went from +629 to −688 cp on 19 Lite, enough to reach Blunder.

| Search on the already-lost position | 18 curve, White / Black | 19 curve, White / Black |
|---|---|---|
| 18 depth 16 | Blunder / Blunder | Blunder / Blunder |
| 18 at 20,000 nodes | Inaccuracy / Inaccuracy | Inaccuracy / Inaccuracy |
| 19 Lite depth 16 | Blunder / Good | Blunder / Excellent |
| 19 Lite at 20,000 nodes | Inaccuracy / Good | Excellent / Excellent |

Depth 16 exposed a forced mate in one orientation on 19 Lite and a centipawn score on its reflection. A larger search budget alone did not remove the discrepancy. A finite mate report is not an independent proof of a long line. The overenthusiastic wording and the punishment for walking into mate are separate policy questions. Test neutral wording when a lost position offers no measurable comeback and check actual material and mating consequences before awarding praise. Avoid blanket penalties for offers that may create practical chances.

## Existing evidence and remaining gaps

* **Game reviews.** The [three-game browser check](README.md) found 92 first-pass label changes in 251 positions, including 17 serious-group crossings. It contained no targeted Brilliant checks. [E310](../../../research/experiments/E310-engine-switch/RESULT.md) found a 2.93-point mean absolute accuracy difference on 2,549 supported sides below 2500. Neither result establishes the right label for a particular decision. The synthetic grid cannot attribute individual changes in those games.
* **Exceptional performances.** In [E285](../../../research/experiments/E285-engine-performance/RESULT.md), the shipped Moves only median for 24 engine-play scenarios per build was 3100 when judged by the same build. The cross-build medians were 2550 for play by 18 and 2500 for play by 19. [E286](../../../research/experiments/E286-deeper-review/RESULT.md) found that 18 of 35 selected large losses fell below or reached the 0.10 boundary on deeper review. An engine match rate is search-specific.
* **Real players.** [E298](../../../research/experiments/E298-performance-loss/RESULT.md) and [E311](../../../research/experiments/E311-sf19-peers/RESULT.md) used 1,179 qualifying within-player comparisons. Material opportunities and avoidable exposures provide an automated comparison that can misread strategic sacrifices. The 19 Lite ending rule increased the cleaner-game ranking score from 60.14% to 66.24% against the current 19 peer model. It did not establish superiority to the 18 default or measure human judgment.
* **Verification quality.** In [E278](../../../research/experiments/E278-coherent-brilliant-validation/RESULT.md), seven of 31 final secondary-line inspections with supported top lines had a bound or depth issue. These were metadata checks, not seven false Brilliant awards. Preserve the exact equal-depth requirement. This runner bypasses the scheduler and cannot test interruption, caching, or partial progress.

Before changing the default, sample disagreements in close and already-decided positions separately. Blind independent reviewers to the engine, account rating and result. Include quiet defensive resources, strategic trades, missed tactics and sound offers. Count both withheld and undeserved positive labels. Use separate held-out decisions to evaluate any proposed adjustment. Do not equate public accuracy, tactical labels, game performance and account strength.

## Reproduce

Run from the repository root with development dependencies installed.

```powershell
node scripts/bench/engine-game-quality.mjs --grid-only
node scripts/bench/engine-game-quality.mjs --diagnostic-only
node scripts/bench/engine-game-quality.mjs
```

The default JSON output includes the grid, both full synthetic panels and the alternate-budget diagnostic. A Node pipe substitutes for browser worker transport. The [UCI parser](../../../engine/uci.js), [scoring coordinator](../../../lib/calibrated-search.js), classification logic and verification acceptance run from the project. Display and saving are stubbed. A fresh worker is used per paired root and per verification, so this does not benchmark browser latency. All 44 normal build/position combinations, 16 verifications and four alternate settings completed. The repeated panel reproduced the score pairs and labels. Failures are retained and return a nonzero process status.
