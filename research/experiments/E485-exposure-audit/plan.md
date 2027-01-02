# E485 · Unpunished exposures and cumulative effects of warnings

2027-01-02 · D025 June fit and calibration only

[E484](../E484-material-warning/RESULT.md) found four of five
substantial drops after an actual clean capture. The other exposures
and the combined cost relative to E479 remain unresolved. Test all
pre-veto E479 midpoint additions. Keep the two existing warning
definitions, the original high/low flags and all scores fixed.
No fitting or July access. This diagnostic cannot authorize promotion.

## Frozen comparison

1. Reconstruct the E474, E480, E481, E483 and E484 aggregates.
   Replay E483 query membership, both proof streams and E484 exposure
   masks. Recheck every pre-veto addition from the legal position
   before each focal move, including games removed by E480.
2. On the original pairs compare no warning, immediate mate only,
   E484 joint material and score warning only, and both warnings.
   Report additions and total high flags including E377, by method,
   sample and band. Preserve split versus fallback. Report the 12
   targeted 800–999 cleaner flags, individual gains and losses and
   changes in the cleaner-minus-worse rate against E479, with
   5,000 stratified player draws per main comparison, seed 485 onward.
   Report exceptional pairs separately including cases where both
   games already receive praise under the combined policy.
3. Audit every avoidable exposure in these additions with 500k nodes
   on each packaged build. Retain all original moves and restrictions,
   including exact E483 matches. Compare best and played on both
   expected-point scales with E483 cutoffs of 0.10 and 0.30. Compare
   each legal clean capture to the unrestricted best reply and to
   the actual reply if present. Count a missed resource when the
   same clean capture beats the actual reply by at least 0.10 on
   both scales in both builds. A top-ranked capture need not be the
   only good move. No causal inference or claims about intent.
4. Distinguish realized losses, declined captures and absent replies.
   Report confirmed, severe, inconsistent and unconfirmed results,
   same-move hits, unflagged decisions and top choices, including
   the post-mate survivors separately. Mark games where confirmed
   drops survive both warnings. Check whether each warning improves
   the tactical ordering at the expense of the other measure.

Require no net decline versus E479 at 800–999 and in each main
intermediate cell, all 12 target flags preserved, no worse-game
exceptional additions and full detection with zero unconfirmed
alerts for the joint rule. Retain earlier safety failures regardless.
The tactical ordering itself includes exposures. The two engines
are related and the original realized cases informed the hypotheses.

## Reproduction

Run ./research/experiments/E485-exposure-audit/replay.ps1 -Revision
with frozen hash and E281_SOURCE. Requires ignored E473, E474,
E480, E481, E483 and E484 inputs. Use -RunId <id> -Pause to drain
and -RunId <id> -Resume to reuse stage-specific checkpoints.
Each pass seeds only exact search keys from verified E483 proofs.
Run the eight-case pilot, then four single-threaded workers with
one build at a time. Expect under ten minutes per pass from E483,
two-hour limit, 6 GiB Node heap, 16 MiB per compressed proof and
4 MiB per tracked JSON. Require matching receipts, proof bytes,
normalized records and aggregates across clean exports.
