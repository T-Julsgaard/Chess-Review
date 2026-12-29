# F031 · A costly move can be easier to identify than to rank

2026-12-29 · [E287](../experiments/E287-decision-evidence/RESULT.md)
compared the same moves at the same search budget on two Stockfish
builds. In 160 ordinary Lichess blitz games the engines agreed on
the exact largest loss for 238 of 320 players. When SF19's largest
loss exceeded 0.10 expected points on either curve, SF18 agreed that
the same decision exceeded that threshold 293 times out of 312.
Starting with SF18 gave 298 of 308. This is conditional agreement,
not independent proof of a mistake.

Show the position, played move, engine line and review conditions.
Call it a costly moment in this review. A claim that the move was
definitively the worst is harder to support. Keep exact first choices,
score ties and small measured losses distinct. Combining them increased
move disagreement on ordinary and short games. The improvement in the
2200–2499 slice alone does not justify a separate rule.

The [local demonstration](../experiments/E287-decision-evidence/preview.html)
uses synthetic games. Agreement cannot establish whether a player
understands it or what rating a performance deserves. Follow the
[human review plan](../experiments/E287-decision-evidence/comprehension.md)
before making claims about interpretation. Retain the separate
[elite validation requirement](F029-high-ratings.md) for strength.
