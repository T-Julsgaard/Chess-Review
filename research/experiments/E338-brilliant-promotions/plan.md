# E338 · Promotion credit when deciding whether a sacrifice is voluntary

2026-12-31. Synthetic mechanics study. No game data, search results, fitted models, tablebases, reviewer contact or changes to the extension.

## Question and interpretation

[E323](../E323-brilliant-evasions/plan.md) removes one in-check shortcut. A separate discrepancy remains. The maintained `couldBeSaved` credits what an alternative captures, while its own exchange evaluator and the independent material oracle also credit promotion. Can a legal promoting evasion save the material balance even though the alternative is rejected? An exploratory composed sketch with an implausible pawn arrangement exposed the discrepancy. It is excluded. The following legal setup families are designed to probe that mechanism, without claiming reachability from the initial position or prevalence among players.

Compare three fixed arms on the same position, using the existing node limits.

1. **Current** uses the maintained helper unchanged.
2. **Check** disables only the early unattacked-piece return in check, as in E323.
3. **Credit** additionally compares exchange loss with `captureMaterial(m)`, including the value of the promoted piece less one pawn.

The primary event is a missed local material save by Check that Credit restores. Require at least one such case in each promotion family across all four orientations, zero Credit false or missed saves both per configuration and per evasion, preserved Check decisions on nonpromotion controls, no exhausted budgets or orientation disagreement, and both a saving and a losing underpromotion. A single passing case can demonstrate a specific fault. A failed gate does not erase it. No model selection, confidence intervals or candidate adjustment.

The local oracle credits a promotion even if the new piece can be taken elsewhere. Record immediate capture of the promoted piece and immediate mate separately, including positions in which **every** local save allows one of these replies. This directly tests why a material calculation cannot establish a practical alternative. No inference about tactical soundness, the full Brilliant award or whether a human would value the move follows.

## Frozen configurations

Use the following 18 configurations in the original orientation, reflected horizontally, reflected vertically with colors swapped and both reflections. Each has a prior setup with Black to play, neither king in check, no castling or en passant rights. Verify the legal checking move, target identity, chosen evasion, every legal alternative and the four promotion choices in each promotion family. Abort on construction errors. The 72 oriented positions are symmetry checks, not independent samples.

* **Capture, four configurations.** White Kh5, Pd7, rook or queen e6. Black Kg3, Ng8, pawns e7 f7 h7 h6 and one bishop and one queen on c8 and e8 in either order. Play f7–f5+, then the e6 piece to g6. The d7 pawn can instead capture on e8 and promote, opening the c8–e6 diagonal. Taking a queen has a different material effect from taking a bishop.
* **Quiet, eight configurations.** White Kh8, Pd7, knight, bishop, rook or queen d6. Black Kg6, Pe6, Ra1 and optionally Bb4. Play a1–a8+, then d7–d8=Q. The occupied d8 square blocks the rook. The optional bishop attacks the d6 piece. Include all other legal evasions alongside all four promotions.
* **No promotion, four controls.** Use E323 setup IDs 12–15, preserving its checking and played moves and its studied piece. These authored controls exercise a separate check-evasion mechanism under the same runtime.
* **Blocked recapture, two additional capture configurations.** Amendment on 2026-12-31 before freeze or study measurement. The c8 queen could capture a newly promoted piece on e8. Repeat the two bishop-on-e8 capture cases with a second black bishop on d8 to block that line while preserving the c8–e6 diagonal. Report this pair separately and alongside the other captures. Require the addition to remove the immediate recapture in both configurations without changing the paired oracle material payoffs on the promotion moves. This is a geometric control, not a practical safety guarantee.

## Evaluation

For each legal evasion, use E323's independent `judge` to follow the original piece. Credit captures and promotion gains, then exhaust all legal same-square captures and recaptures with minimax, allowing a stop only when some outside move is legal. A net of zero counts as saved. A configuration has a save if at least one evasion does. Record the payoff, a witness line and immediate mating replies. For promotions additionally test whether any legal reply captures the promoted piece. This is a risk flag, not proof of net loss.

Evaluate each arm's unfiltered `couldBeSaved` on the same original target. Separately isolate one legal evasion at a time by filtering **only** the helper's initial move list, preserving every possible reply in the exchange calculation. Check that the disjunction of those outcomes matches that arm's unfiltered decision. Count errors for promotion type, captures, quiet promotions, other moves and original configurations. Report material-only saves where every option exposes mate or immediate loss of the promoted piece. Keep the chosen move's actual `isSacrifice` decision with prior position, identity and budget checks as a secondary diagnostic. That gate includes other conditions and need not equal the local oracle. Reflections must agree on payoffs, risk flags, local decisions and board outcomes after mapping coordinates back.

## Reproducibility

Freeze this protocol, code and tests before the study run. Use the historical E281 source in `scratch/verify-d001-qJi4j5` or `E281_SOURCE` for the procedural D001 inspect preflight and E284 `permission('inspect',false)` receipt. The only chess inputs are the authored rules above. Independently run two sequential clean selective git exports with `./research/experiments/E338-brilliant-promotions/run.ps1 -Revision <full-freeze-hash>` from the repository root. Require matching row and result digests. Save source, permission, input, output and revision hashes, environment and command. One worker, expected under two minutes and 512 MiB memory, under 100 MiB disk with compact source and hashes retained for reconstruction. Stop on operational failure or after the paired run. Record failures and deviations alongside the result.
