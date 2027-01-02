# Brilliant move rules

Brilliant identifies a strong voluntary piece sacrifice with a lasting material
investment or a verified forced mating finish. It is a move annotation,
separate from the evaluation-based accuracy and rating models.

## Published meaning

[Chess.com's classification documentation](https://support.chess.com/en/articles/8572705-how-are-moves-classified-what-is-a-blunder-or-brilliant-etc)
describes a best or nearly best piece sacrifice, a satisfactory resulting position,
and a position that would not remain completely winning without finding the move.
It also describes greater generosity for newer players, without publishing exact
thresholds. Its [instructional examples](https://www.chess.com/article/view/how-to-play-a-brilliant-move)
include declined sacrifices and distinguish endgame necessity from middlegame
positions with several good choices. These sources guide the meaning; they do not
provide an algorithm to reproduce exactly.

[Zaidi and Guerzhoy's human-annotation research](https://arxiv.org/abs/2406.11895)
also distinguishes perceived brilliance from simply choosing the engine's best
move. Their approach uses human labels, engine strength and game-tree structure.
A material heuristic cannot establish human difficulty or aesthetic merit.

## Implemented policy

`analysis.js` separates board evidence from engine evidence:

1. **Voluntary material offer.** An opponent has a legal capture of a knight,
   bishop, rook or queen. Bounded legal exchange analysis follows captures on
   that square, with branch-specific recaptures, pins, king safety, x-rays and
   promotion gains. Either side can stop the exchange when a legal move outside
   that capture sequence exists. The played move's captured material and promotion
   gain are credited before requiring a strictly positive material cost. Thus an
   equal trade does not qualify, but a rook for a minor and pawn can qualify with
   one pawn net loss. This is an explicit design choice, not a fitted size threshold.
   **Short material refunds normally rule out a sacrifice.** For each legal acceptance,
   a separate bounded material search considers captures and promotions on every
   square for three plies after acceptance, finishing local exchanges at its
   horizon. It includes quiet legal check evasions inside that horizon and lets
   either side decline optional captures. At least one acceptance must leave a
   strictly positive net investment after this recovery check and the played
   move's material credit. For example, offering a bishop that can be taken by the
   king does not qualify when the immediate reply safely captures a queen elsewhere.
   Capturing a defended queen is not credited at face value: recaptures and
   countercaptures elsewhere can make that apparent refund unprofitable.
   There is one narrow exception. The original paired search must report mate
   in two for the top move played. The move gives check, the only legal reply
   captures the offered piece, and the mover has a legal non-capturing,
   non-promoting checkmate immediately afterwards. An available material refund
   cannot erase that mate. The offer still needs positive local cost, voluntary
   choice and verification against another move. Budget exhaustion never
   qualifies. No claim is made about the quality of every alternative refund.
2. **An offer attributable to the move.** Moving the offered piece, creating a
   legal offer or increasing its net exchange cost supplies this evidence. For an
   unmoved piece, compare legal exchanges before and after: releasing a pin or
   withdrawing a defender can create an offer without moving that piece. A quiet
   move must not inherit Brilliant merely because unrelated material was already
   hanging. Game history also allows a tempo sacrifice that ignores a newly
   introduced opponent threat. A checking offer can qualify when accepting it is
   a legal check evasion. Repeated checking rook offers remain eligible, including
   defensive sacrifices that draw by stalemate if accepted.
3. **A real choice.** Normally at least one legal alternative must avoid the local
   material loss, even if the piece was safe before a forced check evasion.
   Credit captures and promotion gains and check the promoted piece for
   immediate exchange loss too. When moving a piece and ignoring a fresh
   attack on another by the same attacker, require a way to save both.
   Otherwise simply choosing which piece to lose in a fork can earn an award.
   A quiet retreat gets special treatment when it saves an attacked piece
   and exposes another piece of equal or lower value to a larger exchange
   loss. The moving piece must actually be at risk in a legal exchange and
   safe afterwards. A pinned attacker or an equal trade alone is insufficient.
   A legal alternative must save the moving piece and reduce the loss on
   the exposed piece. For example, choosing to offer a whole rook when
   another retreat would recover a bishop can be a genuine sacrifice.
   A forced sole legal move remains Best. Pure pawn offers do not qualify.
4. **Quality and soundness.** The move must be in the current Excellent
   expected-points-loss bucket, with existing evaluations available. Its resulting
   mover-relative score must be at least -0.5 pawn, or a winning mate. A delayed
   known mate does not qualify. A preceding opponent error is not required.
5. **Competitive relevance.** Compare alternatives for quiet retreats as
   defined above and for any offer with a winning mate or a top score
   within the Excellent margin of +5 pawns or higher. These offers must be
   the top move. Use the same expected-points comparison as Great, counting
   only the gap inside the −5 to +5 pawn range. A winning offer needs a gap
   of at least two percentage points over the runner-up. Even a forced mate
   cannot turn another easy win at +4.99 into a meaningful gap. Quiet
   retreats need five points (the Great threshold) at any evaluation.
   This preserves retreats that win or save the game while filtering out
   routine escapes. Other offers keep the usual quality and soundness rules.

### Background verification

The default SF19 Lite review first shows the ordinary category. For paired
20,000-node decisions, the idle worker rechecks qualifying offers, including
close misses with less than five percentage points lost and a resulting
score of at least −1.50 pawns. Those wider limits only select work. Book
moves, sole replies, delayed known mates and clearly winning alternatives
already identified for a strong move stay excluded.

The recheck uses SF19 Lite at full skill, one thread, 32 MiB hash, cold
starts and the original history. It searches 200,000 nodes for the best
move and the same budget restricted to the played move if different.
This second pair must pass the usual Excellent and −0.50 gates. The
forced-mate refund exception requires both pairs to show mate in two.
The numerical analysis, other categories and panel lines retain their
original inputs. A verified offer stores its two exact lines under
`offerSearch` on the original root, keyed by protocol, position, history
and played move. Both positive and negative checks can be reused.

When the offer requires a comparison, the worker checks a missing runner-up
at review depth with 16 MiB hash. Reviews requesting more lines use
the same background pass. The extra search must confirm the same top move,
keep the position sound and preserve any winning mate distance or clear win
within the margin above. A conflicting or incomplete result keeps the ordinary category.
The targeted check does not enable Great, change panel preferences or replace
the original best/played scores. The Quality counter shows an ellipsis
while the first possible award for that side is pending. Checks pause for
interaction. A visible bulk import allows up to five extra seconds per
affected game. If the review closes early, the ordinary category can remain
until the game reopens. Reopening also refreshes outdated library entries
without a bulk reanalysis.

Root alternatives must have exact scores at the same reported depth as the top
line, with the expected MultiPV rank and a top PV matching the final best move.
Missing metadata, incomplete iterations and upper/lower bounds do not certify the
already-winning exception. Explicitly bounded root lines also withhold Brilliant.
For provisional annotations, bounded after-position lines withhold it too.
Completed reviews compare best and played scores at the same root.
An independent after-position search cannot replace that evidence.
The UCI client retains bound metadata and obtains a restricted exact
observation if its final best move differs from the retained exact PV.

An unpaired annotation that uses a matching root line also checks that specific
line's bound, depth, rank and legal move identity against the top line. Unsupported
used evidence leaves the annotation and grade unavailable until it can be checked;
unrelated unused lines do not invalidate independent after-position evidence.
Provisional UCI updates wait for a fresh group of exact, common-depth, distinct
legal MultiPV lines. Every new top line starts a group, including repeated tops
at the same depth. Updates retain the 120 ms throttle; completed engine results
are kept separately and are never replaced with an older coherent preview.

The -0.5/+5 policy thresholds are conservative, independently chosen annotation
rules. They are not estimates of a published service's hidden thresholds. Root
MultiPV scores use the mover's perspective; stored position evaluations use White's
perspective. Tests cover Black's sign convention explicitly.

The opponent does not need to accept the offer in the played continuation. Engine
evaluation of the resulting position, rather than a later opponent mistake or the
game outcome, supplies the soundness evidence. Board/history evidence is cached per ply;
evaluation-dependent eligibility is recomputed as analysis results arrive.

## Limits and cost

Local offer attribution and avoidability use same-square exchanges with a shared
128-position cap per candidate move. The subsequent cross-square recovery check
has a separate shared 512-position cap, including its horizon exchange work.
The recovery search uses alpha-beta pruning with an integer window around
the amount needed for full repayment. Only exact completed gains can be
reused. Recovery memo keys also include the remaining horizon. Position
keys retain board, turn, castling and en-passant state; move counters do not affect
this local material calculation. Exhaustion withholds the label.

The recovery check deliberately filters short material-winning combinations,
including some attractive ones. It does not measure human difficulty, search
quiet preparatory moves or non-capturing checks, or establish that compensation
cannot be recovered beyond its horizon. An optional quiet move stops a material
line; the check does not assume that the opponent cooperates with a later fork.
Mate and stalemate have no material bonus in this search, so a sacrifice whose
compensation is mating or drawing remains eligible under the engine gates.
Newly promoted pieces and ambiguous rook relocation are not automatically treated
as offers of existing material. Promotions may still offer a different existing
piece after crediting the promotion gain.

Quiet sacrifices that renew a persistent offer without increasing its local cost
or creating check can be missed. Without preceding history, ignoring a fresh
opponent threat cannot be distinguished from inheriting a persistent offer and
is withheld. The hypothetical opponent turn used for the before-move comparison
clears en-passant rights; it is local board evidence, not a searched counterfactual
continuation.

Existing shallow or unstable evaluations can misjudge soundness. Multiple scored
root alternatives help with already-winning positions, but do not measure human
difficulty or prove that a move is unique. SF19 can still miss sound moves
outside the recheck window or change its mind at a larger budget. No player
rating or game result can excuse a failed check.

Insights use the identified offer, including an unmoved piece. A forced
acceptance followed by a legal fork in the saved reply can explain the idea.
That line alone does not establish a safe material recovery. Engine explanations
use a shorter alternative and the existing two-line layout limit in both modes.

## Integration boundary

The current numerical models use public outcomes, observed choices and engine
evidence, as described in [PUBLIC_METHOD.md](PUBLIC_METHOD.md). Brilliant labels
and category counts are excluded from accuracy and rating fitting. Recorded
ratings supply context only in the explicitly named recorded-rating model and
serve as training targets for the separate moves-only rating models.

Annotation changes do not change displayed numerical accuracy or estimated
rating. The current scorer has no category-average accuracy fallback. Regression
tests verify that annotation inputs remain separate from numerical scoring.

Adding a Brilliant bonus to numerical accuracy, adding sacrifice-count predictors,
or fitting rating-dependent annotation weights would change this boundary and
require a new prespecified experiment. They are not part of the current model.

## Verification

The composed positions below can be pasted as setup PGNs. Use one analysis
line at review depth 16, let the background check finish, and compare the
first move. Both bundled engines were checked. No rating is required.

| FEN | Move | Expected | Reason |
| --- | --- | --- | --- |
| `5r1k/p2n2pp/7N/3Q4/q7/8/PPP5/1K6 w - - 0 1` | Qg8+ | Brilliant | Only winning move found, Rxg8 Nf7# |
| `5r1k/p2n2pp/7N/3Q4/q7/8/PPP5/1K1R4 w - - 0 1` | Qg8+ | Best | Nf7+ also wins easily |
| `r4r1k/p2n2np/5b1N/3Q4/1q6/8/P1P5/1RK5 w - - 0 1` | Qg8+ | Brilliant | Rxg8 Nf7# despite the availability of Rxb4 |
| `4bk2/5pp1/q7/1N6/8/8/5PP1/4R1K1 w - - 0 1` | Rxe8+ | Brilliant | Kxe8 Nc7+ forks the king and queen |

Additional SF19 Lite checks at the same settings, with 500-rated players:

| FEN | Moves | Expected | Reason |
| --- | --- | --- | --- |
| `rnb2r1k/pp1n2pp/2p4N/1p1Qp3/q1P1PpB1/2P2P2/PP1B2P1/1K1R2N1 w - - 0 1` | 1. Qg8+ | Brilliant | Rxg8 Nf7# despite many unrelated possible captures |
| `6nk/3p4/8/8/2N1N3/8/8/1K6 b - - 0 1` | 1... d5 2. Ncd2 | Best on Ncd2 | The pawn forks both knights and one must fall |

The following pair was checked in Chrome with SF19 Lite at depth 16, with
both one and two lines. The first position is reconstructed from a report.
In both cases 39...Qf8 allows 40.Bxc8 Qxc8, while 39...Qg5 offers the entire rook.

| FEN | Move | Expected | Reason |
| --- | --- | --- | --- |
| `2r3k1/6p1/7p/1N1p1q1n/3Rp1B1/2P1P2P/6P1/6K1 b - - 6 39` | 39... Qg5 | Best | Qf8 also wins comfortably |
| `2r3k1/6p1/7p/1N1p1q1n/3Rp1B1/2P1P2P/3N2P1/6K1 b - - 6 39` | 39... Qg5 | Brilliant | With a white knight on d2, Qf8 gives away the advantage |

Run `node --test tests/brilliant-retreats.test.mjs tests/brilliant-sf19.test.mjs tests/brilliant-verification.test.mjs tests/brilliant.test.mjs tests/background-annotations.test.mjs`
for the controlled classifier, persistence, legal continuations and worker checks.

The reported bishop offer can be reproduced from this position. The continuation
shows hypothetical acceptance, not the opponent's best defense or a recorded game:

```pgn
[SetUp "1"]
[FEN "r2r2k1/pp4pp/4p3/qP1bNp2/P2Q4/7P/5P2/R3R1K1 b - - 0 1"]

1... Bg2 2. Kxg2 Rxd4 *
```

The bishop offer must not receive Brilliant even with synthetic equal engine
scores that pass all quality gates. An isolated Chrome extension check also
verifies that it renders an ordinary category and grade instead of Brilliant/10.0.

Dedicated legal-board fixtures cover the reported bishop-for-queen countercapture
for both colors and in hypothetical branches, short forcing refunds with quiet
check evasions, unsafe and partial refunds, sound offers without a prior error, losing
offers, exchanges, equal trades, x-rays, pins, unavoidable losses, forced moves,
declined and repeated offers, actual stalemate after acceptance, persistent hanging
material, new threats, defender/pin release, promotions, mate maintenance/delays, missing alternatives,
Black's perspective, progressive evaluation updates and numerical-score isolation.
Classifier scores in these fixtures are synthetic inputs; they are not independent
engine confirmation that each offer is sound.
