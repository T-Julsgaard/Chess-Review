# P015 · Stockfish 19 Lite Brilliant checks

2027-01-02. Local implementation requested by the maintainer to address
missed and incorrect Brilliant awards, focused on default SF19 Lite.
Baseline `579832f9`. The implementation and this record share a commit.
No release or changes to the numerical models.

## Evidence and scope

- [E333](../experiments/E333-fresh-verification/RESULT.md) found 76
  preliminary disagreements with a million-node search after the wider
  recheck, down from 144 in 1,279 selected cases. Rechecking only positive
  candidates introduced more misses. Use the same 200,000-node budget
  and near-miss window for the background annotation check. Keep book,
  forced-move and known mate-delay exclusions. A decisive result still
  needs an independent alternative. No rating bonus.
- [E334](../experiments/E334-fresh-brilliant-labels/RESULT.md) found seven
  awarded evasions with no local save. Check the actual legal alternatives.
  Following [E338](../experiments/E338-brilliant-promotions/RESULT.md),
  credit promotion gains and also check the promoted square. Extend the
  same local test to both arms when moving a forked piece while leaving
  another under a fresh threat from the same attacker.
- Use alpha-beta cutoffs for the existing material calculation. The
  [new composed example](../../tools/calibration/BRILLIANT_MOVES.md#verification)
  exhausted 512 nodes before the change. The new search proves insufficient
  recovery within the same cap. This changes neither horizon nor material prices.

These are production decisions. No historical games, data caches or model
inputs were acquired or replayed. Prior findings and eligibility receipts
remain in the linked studies. Their estimates concern different, narrower
questions. Neither the engine proxy nor the small set of composed examples
establishes human agreement, user satisfaction or the final error rate.

## Integration and verification

See [policy and reproduction positions](../../tools/calibration/BRILLIANT_MOVES.md)
and [regressions](../../tests/brilliant-sf19.test.mjs). In isolated Chrome
with SF19 Lite, one line, depth 16 and both ratings set to 500, the crowded
Qg8+ moved from Best to Brilliant and the fork response Ncd2 from Brilliant
to Best. Five controls retained their labels, including the stalemate offer,
the rook fork, a forced queen sacrifice, another easy win and the reported
bishop countercapture. All seven reopened with the same result and no
pending searches. The board corrections also apply to SF18 and variations.

Only the selected SF19 reviews request extra single-line searches. The worker
yields to interaction and the import queue allows a bounded wait. A closed
or hidden review can defer work until reopened. The optional saved pair
is separate from scoring and ignored by earlier builds. Revert this commit
to roll back and reopen affected games to recompute labels. No automatic
bulk library rewrite. Independent human review of disputed examples
remains open.
