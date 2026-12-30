# Rating research · Readiness checklist

2026-12-30. **Ready for design review. No numerical replacement
cleared the release checks.** No production changes, invitations
or external sharing.

[Open the offline preview](experiments/E305-rating-preview/review.html)
in a browser from the local checkout. Select either player’s count.
The overview is a proposal. The details use the same code and evidence
as the isolated Chrome trial. No engine download or login is needed.

## Five cases worth reviewing

1. **Early queen loss**, SF19 Lite. White matched 3 of 12. The
   current peer number is 1600 against a recorded 1500. The proposed
   details explain why the comparison is unreliable. Switch to
   Moves only to see 800. [Trace the arithmetic](experiments/E301-short-reviews/report.html).
2. **Engine line at 3200**. The peer setting falls back to Moves
   only. Even exact agreement can yield 2900. The recorded rating
   stays visible in details. Switch builds to try each engine’s own line.
3. **Other engine’s moves**, SF19 Lite. The same 30 decisions that
   matched SF18 perfectly matched SF19 only 22 times. Its estimate
   was 2600. This reproduces a possibility, without identifying the
   reporting player's game.
4. **Bot score sheet**. Local conversion provided no ratings.
   The estimate is independent of the player's account. Compare
   **One rating missing** to see how each side is handled.
5. **Mate in two moves**. Both settings withhold a number.
   Review whether players want a short-game explanation here.

## Decision record

| Question | Strongest evidence | Remaining work |
|---|---|---|
| Did the rating freeze? | [E299](experiments/E299-independent-ranks/RESULT.md) found 388 matches to the rounded recorded rating in 5,160 games. None of 1,720 players got that match three times. [E300](experiments/E300-browser-ratings/RESULT.md) handled reload, switches and fallbacks | The original game, version and settings are unknown |
| Does game performance stand out? | [F043](findings/F043-independent-ranks.md) rejected all four ranking alternatives across both builds, including checks on 124 pairs below 800 | Retain controls. Require independent human judgments for a claim of exceptional play |
| Are beginners protected? | [E304](experiments/E304-under-800/RESULT.md) found 120 large peer estimate rises in 120 qualifying cases among 1,217 new players below 800. Moves only often fell | Avoid a universal correction. Check beginner and intermediate groups separately |
| Can a single game predict strength? | [E303](experiments/E303-beginner-evidence/RESULT.md) lowered general mean absolute error from 293 to 230 on SF19 and 290 to 229 on SF18. It lowered 173 and 197 already-low or correct predictions. No useful range passed | Reject the substitution. Preserve account strength and separate game evidence |
| What would a player see? | [E305](experiments/E305-rating-preview/RESULT.md) tested the overview and disclosure, including timing and search parity | Decide whether to put first-choice counts in the overview or details. Check comprehension, accessibility and translations before release |
| Is the extension ready? | [Local independent review kit](experiments/E296-protect-strength/review.md) prepared. Zero reviewer judgments claimed | User review before implementation. Separate approval required for recruitment, distribution and handling returns |

[E306](experiments/E306-match-rate/RESULT.md) found the fraction
of first choices ordered tactical pairs less reliably than Moves
only on both engines. Keep these counts as supporting detail.
The proposed peer warning would affect 17.7% of under-800 games
in that sample. No claims of improved comprehension.

The latest independent panels [D018](datasets/D018-independent-ranks/README.md),
[D019](datasets/D019-beginner-evidence/README.md) and
[D020](datasets/D020-under-800/README.md) add 10,037 distinct games
across the three questions. Running two engines and reusing cases
does not increase this count. These are selected Lichess blitz
samples, not a census of extension users. No data from a user's
installation were needed.
