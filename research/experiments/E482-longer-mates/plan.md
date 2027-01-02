# E482 · Longer forced finishes in praised games

2027-01-02 · D025 June development only

[E481](../E481-cost-of-material/RESULT.md) found a positive mate score
after each unresolved missed finish in the additional midpoint highs
surviving the E480 immediate-mate warning. A score does not prove a
win. [E474](../E474-alternative-mates/RESULT.md) stopped after two
more attacking turns or 50,000 visits. Search deeper for just the
remaining cases, taking the union of both methods and all samples.

## Admission and evidence

Reproduce E474, E480 and E481 reports from matching archived inputs.
Use the paired E481 material masks, indexed warnings and E474
proofs. Before searching, match the exact game, mover, decision and
missed ply to the original archive. Confirm mate in one was available
and the played move was legal and did not mate. Preserve all prior
game moves for repetition checks. Never use the actual continuation,
engine evaluation, player rating or outcome to guide search. Deduplicate
shared cases by game and ply. Include the separate beginner supplement.

## Bounded proof

After the move played, allow every legal defense, including promotions.
For each defense supply one legal answer that immediately mates or
a complete continuation. Keep the conservative E474 draw checks for
repetition, fifty moves and insufficient material, including intended
defensive replies. Reject stalemate. At the final attacking turn only
mate can succeed. Use deterministic checking-move ordering. First
try checks only up to five further attacking turns (150,000 trials).
Then try unrestricted attack at three (250,000), four (400,000) and
five (600,000) turns. Stop on the first proof. Each budget counts
defender trials and attack candidates inspected, including quiet
candidates screened out. Reuse earlier complete E474 horizons.
Only a completed unrestricted unsuccessful pass extends that horizon.
Keep unresolved and budget-limited cases separate from proofs. The
first certificate need not be shortest.

Verify every defense and answer using public legal move generation
on a separate board restored from the original history. Verify
the saved compressed certificates again after serialization. Count
unique events, shared cases and games with every miss proved by
method, sample, rating band and historical severity-disagreement
subset. Do not equate an available win with good play throughout.
Retain all E481 risks. No changes to scores, engine or release status.

## Reproduction

Run ./research/experiments/E482-longer-mates/replay.ps1 -Revision
with frozen hash, E281_SOURCE and ignored E473, E474, E480, E481
input pairs. One logical processor, 6 GiB heap, target under ten
minutes per pass with an hour limit and progress after every five
cases. First case provides a timing check. Store deterministic
per-case results in ignored run folders for interruption recovery.
The same stage and frozen revision can resume in its export. Replay
uses an independent clean archive. Require matching receipts,
normalized records, aggregate and compressed proof bytes. Allow
64 MiB per compressed proof file and 4 MiB per tracked JSON.
No new engine work, July access or raw records in reports.
