# E487 · Was there a way out before allowing mate?

2027-01-02 · D025 June fit and calibration only

[E486](../E486-whole-pair-audit/RESULT.md) found two Peers
regressions despite better average, substantial-error rate and
worst single loss in both affected games. Distinguish an offer
from a change in outcome. Keep every original mate warning visible.

## Freeze before inspecting the positions

Test one qualification to E485. Only allow the extra E479 high
to survive if every immediate warning in that game already had
best mate strictly below −1 from the original 20k-node search.
Preserve the joint material veto, all E377 decisions and numerical
ratings. The only prospective inputs are those available on the
existing analysis. Use no later reply or deeper search in this rule.

Reproduce E474, E480, E481 and E483–486. Score every original offer
including those outside the additions. Run both builds at 500k nodes
at the exact move for every original delayed-mate prediction, every
offer in E479 additions before either veto and every offer on an
E377 high. No selection using deeper scores. Retain the universe
and denominator outside the deeper subset. Verify original labels,
full history, restrictions and legal mating and nonmating alternatives.
Reuse exact E483, E485 and E486 proofs.

* Distinguish both searches returning a forced loss by mate, only
  one, or neither. Also report confirmation of the original longer
  mate, whether the played move allows mate next, whether all four
  best-move expected-point values are at most 0.05 (E481), and
  whether all four are at least 0.10 or 0.30 (E483). Explicitly
  separate conflicting and intermediate evidence. A near-zero
  evaluation alone cannot prove a loss.
* At every selected high-flag offer attempt a legal proof before
  the move. Replay the entire preceding history and use E482's
  fixed schedule with defender to play, zero prior, up to five
  attacking moves. Replay each certificate with the public API.
  Unsuccessful search remains unknown. Report the two regressions
  separately in aggregate and confirm their exact E486 search keys.
* Compare unchanged baselines, E485 and qualification on the same
  pair denominators, both methods and all bands. Track split targets,
  exceptional direction, material and mate exposure and raw changes.
  Bootstrap by player and stratum using E476, 5,000 draws, seed 487
  onward. Require the 12 Peers and five Moves only target flags,
  no main net decline against E479 or E485 within 800–1799 and an
  intermediate improvement over E485. Require no new individual
  regressions vs E485 and no remaining original Peers regressions.
  Check every restored warning for both-build confirmation, legal
  proof and absence of either engine finding a viable escape. Keep
  previous gates including zero mate offers on unconditional highs.
  A qualified flag cannot clear that gate. No production promotion.

## Verification

Run ./research/experiments/E487-before-mate/replay.ps1 -Revision
with frozen hash, E281_SOURCE, E486 ignored inputs and its paired
proof. Use -RunId <id> -Pause and -RunId <id> -Resume. Separate
main and replay checkpoints for every search and high-flag proof.
Pilot eight requests before each full build. Four single-threaded
workers, one build at a time, then single-worker legal checks.
Estimate under 20 minutes per pass from E486, two-hour pass limit,
one hour per build, 6 GiB heap, 16 MiB per compressed archive and
4 MiB per tracked JSON. Require matching receipts, normalized run
records, aggregates and proof bytes. No July access or new data.
