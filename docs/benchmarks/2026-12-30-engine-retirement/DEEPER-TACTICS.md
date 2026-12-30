# Quiet mates in three

## Plan before engine searches

Use the [dedicated synthetic runner](../../../scripts/bench/engine-deeper-tactics.mjs) to test whether a quiet move is found when the shortest possible mate requires three moves. Two queen endings, each repeated with colors and ranks reversed. A chess-rules-only screen on constructed three-piece boards found two roots with every fastest move quiet. The defending king is on h8 and the attacking king and queen are on e6/d3 or d6/g3. Use both. There are no imported games and no engine-based selection.

Check all legal first moves and all necessary defenses through five plies using the local chess rules. Count a choice as correct if it forces mate within that horizon. Require every fastest move to be a quiet move and rule out any faster mate before invoking either engine. Compare the reported mate distance separately. A slower win can still be good chess. Failure to find the fastest mate alone does not establish a blunder.

Use the pinned single-threaded builds at their review settings, one at a time. Cold root with one line, skill 20, WDL and a ten-second hard cap per board. Compare SF18 depth 16 with Hash 16 MiB and SF19 Lite 20,000 nodes with Hash 32 MiB. No tablebases. Count failed searches. Preserve both directions and all acceptable moves.

## Result, 2026-12-30

19 Lite chose a fastest mating move and reported the exact mate distance in all four cases. 18 chose a fastest move in three and reported the exact distance in one. Repeating the eight engine searches reproduced the same results. All completed without recovery or timeout.

| Attacking pieces | Every fastest move | 18 Lite choice and reported distance | 19 Lite choice and reported distance |
|---|---|---|---|
| White Ke6 Qd3 | Kf6, Qd7, Qg3 | Qd7, mate in 4 | Kf6, mate in 3 |
| Black Ke3 Qd6 | Kf3, Qd2, Qg6 | Qd2, mate in 3 | Kf3, mate in 3 |
| White Kd6 Qg3 | Ke7, Ke6, Ke5 | Ke5, mate in 4 | Ke5, mate in 3 |
| Black Kd3 Qg6 | Ke2, Ke3, Ke4 | Kc4, mate in 12 | Ke3, mate in 3 |

After 18's Kc4 on the last board, White's only reply is Kh2 and Black cannot force mate in the remaining two moves. This was also checked via public legal move and SAN calls. The five-ply proof does not establish how many additional moves are necessary. On two other boards 18 found a shortest first move but overestimated the distance. Move selection and the mate number shown to a player are distinct checks.

The proof uses the extension's legal move generator, independently of Stockfish. At each attacking turn at least one choice must force mate. At each defensive turn every legal answer must preserve the forced mate. Capturing the lone queen draws. The internal move and undo operations avoid formatting all intermediate moves. Neither repetition nor a 50-move draw can intervene in five plies from these initial states.

These are only two related queen endings and their reflections, with differing search budgets. They cannot establish a general strength ranking or the prevalence of incorrect mate distances in reviews.

## Reproduce from the repository root

```powershell
node scripts/bench/engine-deeper-tactics.mjs --prove-only
node scripts/bench/engine-deeper-tactics.mjs
```

The first command enumerates the solutions without starting either engine. The second prints engine choices and distances. Protocol failures return a nonzero exit code. Add `--require-fastest` to fail on a missed fastest move as well. This strict check flags 18's last case.
