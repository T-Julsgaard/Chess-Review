# E320 · Sensitivity to terminal material draws

2026-12-31 · Registered diagnostic on the previously exposed [D018](../../datasets/D018-independent-ranks/README.md) test set. No tuning, candidate selection, engine searches or production changes.

## Question and decision rule

The [synthetic defense checks](../../../docs/benchmarks/2026-12-30-engine-retirement/DEFENSE.md) found tiny differences when either of two legal rook captures ended in the same draw. Does setting expected points to precisely 0.5 for insufficient material alter even one rounded rating on D018? The primary metric is the number of the 1,720 disjoint player triplets with at least one display change in either method on either side. **One or more** such triplets triggers follow-up on display consequences. Zero means no observed display consequence here. It cannot certify equivalence in the user population or a better model.

## Frozen population and admission

Use all 5,160 games from 1,720 three-game histories, 6,880 distinct accounts, both sides below 2500 in rated standard blitz. Include the lower-rated supplements. No exclusions beyond frozen membership. Each triplet, including the three distinct opponents, is one unit. Include all 10,320 sides for operational sensitivity and report the 5,160 focal performances separately. Ratings are used only by the shipped peer calculation and a baseline reproduction check. Do not compare model errors or tune on these exposed observations.

Use the pinned E281 snapshot, D001/D002 public-source test preflight and E284 guarded permission for that purpose. This is the established admission path for the registered E299 derivative. Verify D018 registration, its clean replay and source fingerprints, collection, protocol, hash-bound membership, individual game digests, legal move alignment, triplet/account counts and exact SF19 score archive. Historical inventory dependencies are hashes and metadata only. Use no other game or score arrays. The original acquisition and engine searches are not repeated. The source receipt and all run identifiers are retained. The shipped calibration and scoring math must match E316's approved dependency hashes.

## Paired calculation

For each retained cold Stockfish 19 Lite observation at 20,000 nodes with full history, replay the best and played moves independently from the same legal root. Check both resulting boards with the maintained chess.js insufficient-material test, including underpromotions. Recheck all positives with coordinate replay. Change only expected points on resulting boards satisfying this predicate. Do not automatically forgive a drawing move when a win was available. Preserve the top move, legal counts, ply, forced exclusions and nonnegative loss. Do not alter checkmate, stalemate, repetition, move-count handling, the choice curve or any fitted inputs.

Compute the public Moves only estimate and current SF19 Peers on the same eligible decisions, including the existing Moves only fallback if unsupported. Use the existing 0–5000 clamp and nearest-50 display. Verify the baseline against E299's 388 focal Peers displays equal to the rounded recorded rating. Require complete pairing, identical support/availability, 335,164 plies, and no display change without a changed input. Abort on any integrity or coverage failure.

Report forced and eligible affected decisions, best-only, played-only, both top or distinct, raw input and loss changes, nonzero penalties between terminal captures, lost or added penalties and maximum absolute change. For each method count available and missing estimates, non-identical raw and displayed ratings, direction and maxima. Report player-level event counts with descriptive 95% Wilson intervals for any eligible material draw, changed loss, changed display and focal display change across each triplet. These intervals give an approximate scale under independent groups, with no population or simultaneous coverage claim. Other counts are arithmetic descriptions of this finite panel.

## Reproduction and limits

Freeze these five files before the decisive pass. Run `./research/experiments/E320-terminal-draw/run.ps1 -Revision <full-freeze-hash>` from the repository root. A single worker uses two independent clean exports of that same commit, in sequence. Both must pass the synthetic tests, source preflight and guarded checks. Require byte-identical aggregate JSON. Stop after the two passes, with no optional expansions. Save compact run records, a single aggregate and a dated result note. Keep full receipts in the generated run directories under `research/runs/E320`.

Estimated cost is 2–6 minutes on this computer, under 2 GiB peak memory and 500 MiB temporary disk, with well under 100 KiB of retained aggregate evidence. No randomization is used. A clean replay checks reproducibility only. One platform, a single time-control family, non-random sampling and previous test exposure limit transfer. No inference about bot games, strength, displayed accuracy or the original complaint.
