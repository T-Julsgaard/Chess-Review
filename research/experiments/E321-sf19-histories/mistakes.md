# E321 · Tactical features for one game

2026-12-31 · Research only · Synthetic mechanics checks

The [extractor](mistakes.mjs) exports `mistakes(Chess, line, color, moves)`. Pass the same chess.js constructor and full standard-start UCI sequence as E315, the focal color `w` or `b`, and the corresponding `game(...)[0].moves`. The output is a flat object with 17 numeric fields beginning with `tactic_`. It contains no fitted coefficients. The calling study handles source admission, aggregation across games and evaluation.

The extractor reads only `eligible`, `ply`, `legalChoices`, `top`, `bestExpected` and `loss` from the side's existing observations. It matches one-based plies and the number of legal choices. It excludes forced replies. It never uses an account, recorded rating, declared outcome, time control, clock, observed future reply or fresh engine search. All tactics are evaluated on a legal board at that decision.

## Definitions

A costly move is a non-top decision losing at least 0.10 expected points according to existing SF19 evidence, with a floating-point tolerance of 10⁻¹². The fixed threshold is a research choice. It avoids treating every material offer as a mistake and excludes adverse tags when even the best move offers less than 0.10. Features describing opportunities, choices and average losses do not require this threshold.

The material check adapts [E294](../E294-decisive-mistakes/audit.mjs) and [E289](../E289-beginner-validation/tactics.mjs). Pawns count as one point, knights and bishops three, rooks five and queens nine. Include promotion gains. A favorable capture must take a non-pawn and retain at least three points after the strongest legal same-square recapture. A pinned defender unable to recapture does not count. For a recapture, credit the opponent's preceding capture on that square. When testing exposure after a move, credit any material gained by that move before evaluating the opponent's capture.

A loose piece requires an immediately available favorable capture for the opponent and at least one legal alternative that avoids both such a capture and immediate mate. A missed favorable capture requires an available qualifying capture that does not give the opponent mate on the reply. A conceded mate requires a legal alternative avoiding mate on that reply. The algorithm checks mate in one only. It does not claim that surviving a turn saves a lost position.

## Pretraining amendment · 2026-12-31

Before E321 training, a synthetic audit of `411e8a13` found an asymmetry. The original missed-capture check excluded a capture that allowed immediate mate, but the material checks for taking or exposing a piece did not. The amended shared capture test rejects such captures **for both colors, actual choices and hypothetical alternatives**. The threshold, 17 fields and aggregation stay fixed. No game observations, model artifacts or evaluation results informed this correction.

* From `k3r3/3R4/1K6/8/8/8/7Q/8 w - - 0 1`, Qe2 appears to expose the queen. After Rxe2, White has Rd8#. The queen is excluded from both White's exposure and Black's material opportunity. The separate mate checks remain active.
* From `k3r3/3R4/8/K7/8/1n6/4Q3/8 w - - 0 1`, all five check evasions permit Rxe2. Only Ka6 and Kb6 answer that capture with Rd8#. Those two alternatives establish that the queen exposure after Ka4 could have been avoided.

These are constructed legal diagrams with artificial loss values to exercise the detector. No claim is made about their engine evaluations or about captures that allow longer forcing sequences.

## Fields

Every name below has the prefix `tactic_`. The denominator for per-decision measures is the number of nonforced decisions plus five. A conditional measure divides by the stated opportunity count plus three. These constants shrink sparse measurements toward zero and ensure finite output when there are no observations. Zero without opportunities is not evidence of mastery.

| Suffix | Numerator | Denominator before shrinkage |
| --- | --- | --- |
| `offer` | Decisions with a favorable material capture | Decisions |
| `taken` | Such a capture played | Offers |
| `missed` | Costly move missed such a capture, with mate safeguard | Offers |
| `recap` | Decisions with a legal recapture on the preceding capture square | Decisions |
| `retaken`, `skipped` | Recapture played, or costly move skipping it | Recapture opportunities |
| `loose` | Costly, avoidable exposures | Decisions |
| `major` | Exposures with net loss of at least five material points | Decisions |
| `other` | Exposures involving a square other than the move destination | Decisions |
| `repeat` | Exposures within four focal decisions of the previous exposure | Decisions |
| `mateMiss`, `mateAllow` | Costly decisions missing or conceding an immediate mate | Decisions |
| `adverse`, `loss` | Count and sum of expected-point losses for the union of loose, missed capture and mate events | Decisions |
| `checkLoss` | Sum of losses while in check | Decisions in check |
| `pressureLoss` | Sum of losses while checked or offered a favorable capture or recapture | Decisions in those contexts |
| `quietLoss` | Sum of losses in all remaining positions | Remaining decisions |

Overlapping adverse events count once. Skipping a recapture alone is not sufficient. The repeated-exposure measure includes failing to rescue a previously loose piece again. It need not represent two different pieces. A favorable local exchange can still be strategically wrong. A better move might address a different threat. The SF19 loss indicates that a decision was costly, without establishing which motif caused the loss. These are candidate predictors, not coaching verdicts or evidence of improved estimates.

## Verification and cost

Run `node --test --test-concurrency=1 research/experiments/E321-sf19-histories/mistakes.test.mjs` from the repository root. The [ten synthetic checks](mistakes.test.mjs) cover repeated and overlapping mistakes, legal recaptures and pins, a skipped recapture, missed and allowed mates, unavoidable threats, poisoned captures on both sides and alternative defenses, forced replies, en passant, castling, promotion, input alignment and timing.

The timing fixture generates 20 legal histories totaling 1,346 plies from seed 321. It measures one side per game, with one artificial costly observation per five decisions. After one warm-up, the median of three batch means for the amended code was 6.30 ms per game on the maintained chess.js and 5.94 ms when the tests were separately run with the pinned E281 chess.js. Both passed. The earlier eight checks at `411e8a13` took 4.22 and 8.28 ms per game respectively. These local measurements exclude preparation, engine search and model fitting. They can vary with machine load, move count and frequency of costly decisions. They do not measure browser or production latency.
