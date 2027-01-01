# E346 legal-choice features

2027-01-01. The parent study supplies the guarded standard chess implementation, an ordered array of UCI moves and the focal color. The feature extractor has no file, engine or model input. It never uses a rating, clock, game result or observed continuation to describe a candidate.

`choices(Chess,line,color)` returns one `{ply,played,options}` object per focal position with at least two legal moves. Both indices start at zero. The first White move is ply 0. Each option corresponds to one move in the maintained `Chess._moves()` order, including all underpromotions. Only the index `played` identifies the observed choice. Every alternative is scored from the same unmodified prefix. Forced moves and opponent moves update the prefix. An illegal history fails instead of producing a partial sample.

The frozen `names` array supplies the column order. Each option is a numeric vector of 32 values in [−1, 1]. Unless a scale is specified, a feature is 1 when true and 0 otherwise. Values use the mover's perspective. The ordinary rook move is the reference piece category.

| Column | Meaning |
|---|---|
| pawn | A pawn moves, including promotion. |
| minor | A bishop or knight moves. |
| queen | A queen moves. |
| king | A king moves without castling. |
| castle | Either legal castle. |
| forfeitCastle | A noncastling move removes at least one of the mover's remaining castling rights. |
| develop | A minor leaves the home rank. This can include a redeployed piece. |
| openingQueen | Opening weight on a queen move. |
| openingFlank | Opening weight on a pawn move from the a, b, g or h file. |
| openingRepeat | Opening weight if moving from the destination of the player's preceding move. |
| reverse | The exact reverse of that preceding displacement. |
| retreat | The piece moves toward its own home rank. |
| centralize | Destination centrality minus starting centrality, divided by 6. |
| centerControl | Number of d4, e4, d5, e5 attacked by the moved piece, capped at two and divided by two. |
| endKing | King centralization times the remaining-material phase weight. |
| advancedPawn | A pawn reaches its relative sixth, seventh or eighth rank. |
| capture | A capture, including en passant. |
| captureValue | Captured material divided by 9. |
| recapture | The preceding move was a capture and this move captures on its landing square. |
| promotion | Any promotion. |
| check | Check on the resulting board, including discovered check. |
| threat | Highest geometric attack by the moved piece on an opposing nonking piece, divided by 9. |
| fork | The moved piece geometrically attacks at least two opposing nonpawns, counting the king. |
| sourceRisk | The original nonking piece is attacked and either undefended or attacked by a cheaper unit. Geometric only. |
| attacked | The opponent can legally capture the moved piece immediately. |
| lower | At least one such legal capture uses a strictly cheaper unit. |
| defended | Another friendly piece geometrically covers the destination after the move. |
| loose | At least one legal capture of the moved piece leaves no legal immediate recapture of the taker. |
| trade | Captured and resulting mover have equal material value and a legal take is available. |
| exchange | Immediate credit minus local reply loss, divided by 9 and clipped to [−1, 1]. |
| freeCapture | A capture after which the moved piece cannot immediately be captured. |
| safeThreat | The threat value when local reply loss is zero, otherwise zero. |

### Scales and limits

Opening weight starts at 1 for both players, decreases by 0.1 per full move and stays at zero after move ten. Centrality sums each square's file and rank distances from the nearest board edge on that axis. Corners score 0 and the four central squares 6. Endgame weight is 1 minus the pre-move total material phase divided by 24, floored at zero. For that total, each queen is 4, rook 2, bishop or knight 1, and other pieces 0. Captures and promotions update this total on the actual prefix.

Immediate credit includes the captured piece and any promotion gain above one pawn. Material values are 1, 3, 3, 5 and 9. Kings rank above queens when comparing attacker costs. For each legal reply capturing the moved piece, subtract the largest immediate legal recapture credit on the taker's landing square. Local reply loss is the largest of those differences or zero, whichever is greater. Legal checks include pins, newly opened rays and en passant on a different landing square. For hypothetical promoting captures only, a queen maximizes immediate credit. All promotion choices occupy the same square and can be removed by the same direct recaptures. The actual choice set keeps all four promotions.

Geometric flags include pinned defenders and attacks already present. Castling uses the king as the moving piece, while whole-board check also reflects the rook. The short exchange stops after one reply and one recapture. It omits off-square threats, longer combinations, forced continuations and mate value. A nominally free capture can be a serious mistake. These are descriptive cues for a conditional choice model. They do not establish tactical correctness, intent or a player's true rating.

### Synthetic verification and cost

Run `node --test --test-concurrency=1 research/experiments/E346-choice-habits/choices.test.mjs`. The tests cover order and future independence, forced replies, repeat moves, castling, pins, checks, forks, both colors, en passant and promotions. A slower reference generates every legal reply and recapture for over 5,000 alternatives on four deterministic walks. Direct attacks are separately compared with the maintained library.

A one-worker development timing using eight deterministic 70-ply walks, both sides, 12 repetitions after warming up gave 210,816 alternatives in about 0.91 seconds. Walks start with seed 346 and use the same generator as the differential test. That projects to roughly 155 seconds for 36 million options on this host for feature extraction alone. This is a synthetic timing estimate excluding admission, fitting, memory pressure and replay. Consume each side's rows promptly. Holding every vector in ordinary JS arrays would require at least 8.6 GiB for numeric values alone at that scale.
