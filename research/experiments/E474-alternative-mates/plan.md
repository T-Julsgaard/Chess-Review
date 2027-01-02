# E474 · Can a player who missed mate still force it soon?

2027-01-02 · D025 June fit and calibration · Bounded legal proof

[E473](../E473-mate-consequences/RESULT.md) found the first missed
mate in all 14 affected additional general high flags still looked
winning to SF19. Test the played moves without using engine scores
to choose moves or to accept proof. Frozen markers. No new searches
with Stockfish, model selection, July evidence or production change.

## Scope and proof rules

Reproduce the E473 aggregate report from both matching evidence caches
and the E472 counts. Verify all June game hashes and chronology. Use
every recorded nonforced focal missed mate in one. Check the legal
winning alternative at that exact ply. After the played move the
opponent goes first. A proof must supply a checkmating continuation
against **every** legal defensive reply. Cover checks, captures, pawn
promotions and all quiet moves. No pruning by evaluation.

1. For all misses, require a checkmating answer on the player's next
   turn. If that fails, try up to two further attacking turns after
   the actual played move. Use a single deterministic limit of 50,000
   candidate moves visited per starting position across both depths.
   Keep the minimum completed horizon, budget stops and unresolved cases
   separate. A failed short proof cannot establish the position is lost.
2. Replay from the original history including forced moves with
   repetition counts and the halfmove clock. Stop conservatively on
   claimable draws or insufficient material, including on an intended
   defensive reply. Checkmate terminates the line. Never treat zero
   legal replies after a nonmating move as proof. Retain the immediate
   legal alternative and a full reply tree for each short proof.
3. Recheck positive trees using a separate traversal via public chess.js
   move and undo operations. Cover every defense exactly once and test
   the terminal board. This uses the same pinned rules library, so it
   is independent of Stockfish but shares the move generator.
4. Distinguish the first miss from every miss being proved, and actual
   play from a possible forced win. Report proof rates by E473 severity,
   observed outcomes, sample, rating band and original/additional high
   and low marker. Flag any positive proof also classified as a large
   drop, or together with an offered mate. No previously failed display
   or indicator can pass solely because some mates are verified.

## Reproduction

Run `./research/experiments/E474-alternative-mates/replay.ps1 -Revision <full freeze hash>`
with E281_SOURCE, June games and E473 ignored run
`f555ce5b4f3f476e82dba6789f741523`. Synthetic branch and draw tests
then a 60-miss timing check. Two independent clean Git exports, one
logical processor, 6 GiB heap, 2700-second ceiling per pass. Estimate
2–8 minutes each, under 4 MiB per tracked file and 16 MiB per compressed
private certificate archive. Restart interrupted runs in fresh exports.
Verify matching receipts, normalized records, certificate and report
hashes. No game moves, identities or per-player records in tracked results.
