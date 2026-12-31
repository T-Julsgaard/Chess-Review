# Defensive decisions when the result is still in doubt

2026-12-31 · Synthetic research only · Baseline tree `8525b204`

## Question

Can a review recognize a saving move, give equivalent draws equal treatment, and avoid saying a draw was missed in a position where every legal choice loses? This extends the [matched attacking examples](OPPORTUNITY.md) with rook endings and defenses by a king, knight or bishop.

## Protocol recorded after composition and before engine scoring

Run the [chess checks](../../../scripts/bench/engine-defense.mjs) and [deterministic composer](../../../scripts/bench/engine-defense-compose.mjs) from the repository root.

```sh
node scripts/bench/engine-defense.mjs --prove-only
node scripts/bench/engine-defense.mjs --both
```

Without either flag, the runner proves the controls and measures SF19 Lite only. Add `--fixtures` for generated positions and verified continuations or `--detail` for measured moves and scores. No games, ratings, learned parameters, tablebases or human judgments are inputs.

### Legal truth

Each diagram starts with Black to move, without an assumed earlier history. White has a king and rook. Black has a king with a knight or bishop in the first three groups. The final group uses a bare king. Composition uses chess.js legal moves in bounded searches. The runner separately checks each root through the public chess.js API, including captures, mating replies and the complete unavoidable-loss proof. Both checks rely on the same chess rules library. Neither relies on an engine score.

| Group | Positions | Material draws | Moves allowing mate next | Other choices |
| --- | ---: | ---: | ---: | ---: |
| Equivalent captures | 50 | 100 | 50 | 318 |
| Single save while in check | 62 | 62 | 62 | 0 |
| Partial evidence | 24 | 24 | 24 | 156 |
| Unavoidable mate | 59 | 0 | 59 | 83 |

* Equivalent captures use 19 knight and 31 bishop positions. The king and minor can each take the rook, leaving insufficient material. Each capture ends in the same objective draw. No claim is made about the relative value of unproved alternatives.
* Single saves use 31 positions per minor. One move ends in a draw and every other legal move permits immediate mate. The king is in check and has two legal defensive choices.
* Partial evidence uses the first 12 qualifying variations per minor with Black's king on b8, White's king on c6 and rook on a7. One immediate draw is known and other moves remain unproved. This tests overconfident wording.
* In the last group every move allows forced mate. For each of the 83 moves that survive the next turn, replay verifies a White move after which every legal Black reply permits immediate mate. This checks both the existence of a forcing continuation and the defender's inability to escape it.

The remaining geometric search bounds are explicit in the composer. The sample contains 195 related positions, not an estimate of occurrence rates. Repeated geometries, the deliberately narrow material balance and the concentration of threats constrain interpretation.

### Proposed description

For every legal move, check for immediate insufficient material or a legal mating reply. Issue a defensive description only when both an immediate draw and an immediate mate threat are established among the choices. Report a unique save only after ruling out **every** alternative by a mating reply. With two proven draws, acknowledge both. With just one demonstrated draw and unresolved alternatives, confirm the draw without claiming uniqueness. Abstain on unresolved choices and when there is no verified saving move. Check the standard starting position as an additional abstention control.

### Paired search

Use the repository-pinned Lite builds at full strength with WDL, one worker at a time. SF19 uses 20,000 nodes with 32 MiB hash. SF18 uses depth 16 with 16 MiB hash. Clear the hash and start a fresh game for each search. Require legal best moves and complete, exact scores. Recover an inconsistent principal variation by searching the returned move explicitly. Timeout after ten seconds per search.

At each root use an unrestricted search and a separate restricted search for every other verified choice. Exclude the 474 unproved choices from outcome comparisons. If a build picks an unproved move at the root, report it separately without inferring an error. For Black, use the public expected points from WDL or a mate score. The top move has zero loss. Other losses are the nonnegative difference between best and played expected points. Comparisons use exact equality without tolerance. Measure positive penalties on proven draws, exact ties between equivalent draws, preference over known losses, and recognition of mate distances when all choices lose. No score, rating or production label changes.

### Follow-up after raw WDL measurement

The raw comparison revealed small losses between terminal draws. Run `node scripts/bench/engine-defense.mjs --both --review` to add [a scoring-path check](../../../scripts/bench/engine-defense-review.mjs). Repeat the SF19 searches through the maintained `analyseCalibratedPosition` and `calibratedReview` functions with a thin UCI adapter. Use synthetic protocol markers, no observed peer or player data, and no fitted coefficients. Only check per-move rating evidence. The single-move excerpts cannot yield an account estimate and any synthetic accuracy calculation is discarded. The SF18 depth-16 search remains a raw comparator, since SF18 Moves only uses a separate fixed-budget search.

Compare to an isolated sensitivity replacing the expected points of a move with exactly 0.5 only when the resulting board has insufficient mating material. Check the best and played moves independently. This is separate from changing the loss to zero, since an available win may be better than a draw. Test that distinction on a new two-knight diagram where White can mate immediately or capture into a draw. Keep the original engine observations and scoring path unchanged.

## Findings

**Both engines distinguished saving moves from mating blunders in all 136 positions with a proven draw.** The surprise was smaller. Equivalent captures ending in draws produced slightly different WDL estimates. SF19 penalized one draw on 26 of 50 boards. SF18 did so on seven. This affects small numerical comparisons. It does not explain an account estimate staying constant by itself.

| Measurement | SF19 Lite | SF18 Lite |
| --- | ---: | ---: |
| Primary searches including exact-score recoveries | 466 | 465 |
| Principal variation recoveries | 2 | 0 |
| Sole saving move chosen in check | 62/62 | 62/62 |
| One of two direct draws chosen | 50/50 | 50/50 |
| Confirmed draw chosen when alternatives are unresolved | 24/24 | 23/24 |
| Every proven draw beat the mating blunder | 136/136 | 136/136 |
| Immediate draws scored at exactly .5 expected points | 31/186 | 33/186 |
| Range for those immediate draws | .499–.5155 | .4955–.502 |
| Pairs with exactly equal expected points | 8/50 | 9/50 |
| Pairs giving both captures zero loss | 24/50 | 43/50 |
| Maximum loss assessed on a proven draw | .006 | .0015 |
| Slower mate chosen in unavoidable losses | 59/59 | 59/59 |
| Every forced loss scored at zero expected points | 59/59 | 59/59 |
| All reported mate distances exact within a lost board | 59/59 | 30/59 |

A pair can have unequal expected points while still giving both moves full credit. The restricted move may score slightly higher than the unrestricted choice, in which case loss is clamped to zero. The one unresolved SF18 choice on a partial-evidence board remains ungraded. The test makes no claim that choice was inferior.

### Concrete example

With Black Kb8 and Nb5 against White Kc6 and Ra7, **Kxa7** and **Nxa7** both leave king and knight against king. Both are terminal draws. **Kc8** instead permits **Ra8#**. SF19 selected Nxa7 at .501 expected points and rated Kxa7 at .500. Its direct difference was .001 even though the board settled the result. A review can say that either capture drew without insisting that the engine's first move was the only correct choice.

### Description and abstention

The bounded description confirmed a unique save on the 62 fully resolved checks, recognized both captures in all 50 equivalent pairs and withheld the uniqueness claim in every partial-evidence position. It identified 136 moves that let an opponent mate despite a verified draw. It abstained on all 474 unproved choices and all 142 moves on the 59 unavoidable-loss boards. A warning based on allowing immediate mate alone would have treated 59 additional moves as missed defensive opportunities despite the absence of an escape.

These are functional checks on selected motifs. Their counts do not measure performance on typical games. The description cannot classify deeper tactics, repetition or other ways to draw. It should not be used to call an unresolved choice a mistake.

### SF19 scoring-path follow-up

The maintained [search](../../../lib/calibrated-search.js) and [review](../../../lib/calibrated-review.js) functions reproduced all 464 SF19 per-move losses and raw score pairs from fresh searches. This follow-up made 741 additional searches including six exact-score recoveries and a separate counterexample. Every tested excerpt started from a nonterminal position.

| Control | Current per-move evidence | Isolated legal-result sensitivity |
| --- | ---: | ---: |
| Saving captures assigned positive loss | 26/186 | 0/186 |
| Missed draws still assigned positive loss | 136/136 | 136/136 |
| Choices on unavoidable-loss boards with zero loss | 142/142 | 142/142 |
| Expected points lost by drawing instead of mating in the counterexample | .498 | .500 |

In the counterexample White has Kc7 and Nc8 against Black Ka8 and Na7. **Nb6#** wins. **Nxa7** draws with insufficient material. A rule automatically forgiving every draw would erase that mistake. Evaluating each resulting board independently preserved it.

**Recommendation.** Keep this as a regression case for legal terminal handling. Test whether any affected moves shift a rounded estimate or a peer ranking in a separately approved whole-game study. Do not infer the frequency of these conditions from constructed diagrams. This test did not run the extension UI, verify displayed accuracy, fit a model or change production. Other terminal conditions and history-sensitive draws require their own checks.
