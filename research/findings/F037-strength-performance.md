# F037 · What three games reveal about performance and strength

2026-12-30 · Reproduced · Research only

[E293](../experiments/E293-strength-performance/RESULT.md) followed 243
previously unseen players for three eligible Lichess blitz games each.
[Selection](../datasets/D013-repeat-players/README.md) and
[eligibility](../datasets/D013-repeat-players/admission.json) were frozen
before engine collection. Both builds used the same games. All figures
below give Stockfish 19 first, then Stockfish 18.

Recorded rating spanned 49 points on average. The E284 strength
estimate spanned 334 and 338. Averaging three predictions reduced
absolute error against the starting rating by 36.8 [27.5, 46.9]
and 35.6 [26.3, 45.6] points versus choosing one game uniformly.
Both cleared the 20-point requirement with positive lower bounds
adjusted across six comparisons. Opposing errors cancel when
averaged. Against the first game alone the gains were uncertain.
At 800–999 three-game estimates still ran 326 and 321 points high.

Among 135 players with a clear difference in tactical issue rates,
Moves only performance put the cleaner game ≥20 percentile points
ahead more often than strength rank did. It also put it that far
behind 11.9 and 12.6 percentage points more often, above the 3-point
limit. With rating produced no gain over E290 expanded on this test.
None of the four performance comparisons passed. This audit of legal
captures and material loss cannot replace [independent review](../experiments/E289-beginner-validation/human.md).

Use the [preview](../experiments/E293-strength-performance/preview.html)
to review separate game evidence and recorded rating. Show the
comparison population and nonforced engine choices. Keep one-game
strength estimates, personal ranges and exceptional labels out of
production pending validation. The under-800 shortfall from
[F036](F036-peer-confirmation.md) remains open with just three eligible
players. First check a fresh source period for repeat beginners and
study how early decisive mistakes affect short and long games.
