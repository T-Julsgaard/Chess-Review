# Tactical checks for Stockfish 19 Lite

## Protocol recorded before engine measurements

Use the [local runner](../../../scripts/bench/engine-tactics.mjs) on 13 hand-built chess positions and their color-swapped vertical reflections. Reflections test direction and score signs. Count them as repeated checks of the same ideas. No human games or imported puzzles. Check static legality and turn order with the extension's chess rules. Historical reachability of the setups is outside this check.

* Six mate-in-one templates cover a stalemate trap, castling, en passant, knight promotion and two opposed knight threats. Two mate-in-two templates cover rook and queen endings. Enumerate legal moves, accepting every move that forces mate within the specified horizon. A mate in two must survive every legal response and have no faster mate at the root.
* Two defenses must convert to an immediate draw while all alternatives allow mate next move. Two forced replies have a single legal answer. One promotion trap requires avoiding an immediate draw and confirming the queen stalemate under restricted search. This last test cannot establish which remaining move wins.
* Six deliberate blunders per color have an independent proof of losing at least half a game point. Two turn a forced win into stalemate, two miss mate and allow immediate mate, and two allow immediate mate instead of securing a draw. Test each via a restricted search at the original root. A drop of at least 0.20 expected points using the shared public curve counts as detected. Report whether exact mate distances and forced draws agree with the board. This threshold is diagnostic and separate from user-facing move labels.
* Compare the pinned Lite builds using single-threaded cold searches, one line, skill 20 and WDL enabled. Use 18 at depth 16 and Hash 16 MiB, 19 Lite at 20,000 nodes and Hash 32 MiB. Verify the legal principal move, exact score and WDL. Retain recovery counts when an unrestricted move needs a second exact search. Cap each job at 10 seconds, kill stalled workers, count failures and retain all positions. Run one worker per build, at most two at a time.

This is a deterministic implementation check. No fitting, tuning or promotion. Do not rank engine strength or infer practical failure rates from this small constructed panel.

## Result, 2026-12-30

**Both builds solved every short tactical objective and detected every deliberate blunder.** Each completed 52 cold searches across 26 positions, counting both unconstrained and restricted choices. The two detailed runs reproduced every recorded row exactly.

| Check | 18 Lite | 19 Lite |
|---|---:|---:|
| Correct objective | 26/26 | 26/26 |
| Correct distance for forced mates in one or two | 16/16 | 16/16 |
| Serious blunder detected | 12/12 | 12/12 |
| Smallest observed drop on a proved blunder | 0.493 | 0.500 |
| Exact mate or draw score at root when prescribed | 16/20 | 16/20 |
| Exact mate or draw score for the restricted move when prescribed | 22/24 | 22/24 |
| Timeouts, failed searches or exact-score recoveries | 0 | 0 |

Only one recommended move differed. On the White queen-net board, 18 chose Kf7 and 19 chose Qb7. Both force checkmate in two, as does Qg3. A check requiring identical first moves would have incorrectly penalized one engine. Both builds chose knight promotion for immediate mate and rook promotion to avoid stalemate on the other promotion board. Both found the en passant mate and verified that castling also mates on a board where the ordinary rook move mates.

Both builds chose the drawing capture in all four bishop defenses. The captures leave only a king and bishop against a king. The same material remains after the two forced bishop captures. In these six checks the moves were right, yet the root evaluations differed from an exact draw by up to 19 centipawns on 18 and 10 on 19. All six restricted stalemates scored exactly zero. Where the rules establish a terminal result, prefer that fact over a small evaluation residual.

These are easy short combinations by design. Long quiet defenses, sacrifices, ambiguous positions, engine stalls, actual UI labels, performance ratings and coach strength still need separate tests. In particular, passing a threshold on extreme errors says little about subtler mistakes near the threshold. Neither the 26 cases nor the repeat runs are independent samples from real games.

## Reproduce from the repository root

```powershell
node scripts/bench/engine-tactics.mjs --prove-only
node scripts/bench/engine-tactics.mjs
node scripts/bench/engine-tactics.mjs --details
```

The first command checks the setups and reflected solution sets without invoking Stockfish. The normal run returns counts as pairs of successes and eligible cases. The last includes every root and restricted result. A failed search, missed objective or missed blunder returns a nonzero exit code. The exact-score comparisons are diagnostics. No network, external data, or tablebases are needed. The script uses the [existing engine harness](../../../tools/calibration/engine.mjs) and its pinned hashes, the [legal move generator](../../../lib/chess.js) and the [published expected-points curve](../../../lib/public-scoring.js).
