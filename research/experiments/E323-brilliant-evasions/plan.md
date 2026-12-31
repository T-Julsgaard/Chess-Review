# E323 · Does every Brilliant sacrifice have a real choice?

2026-12-31. Preregistered synthetic mechanics diagnostic only. No engine searches, human labels, rating model, tablebase or game observations.

## Question and decision

The [policy](../../../tools/calibration/BRILLIANT_MOVES.md) requires a voluntary offer. In `analysis.js`, `couldBeSaved` assumes an unattacked piece can remain safe whenever any other piece can move. A check evasion could instead expose exactly that piece to a slider. Can this admit an unavoidable loss? Does checking every legal alternative when in check fix this specific fault without losing real local saves?

The primary event is a **false local save**. The baseline says the piece can be saved but no legal evasion saves that piece after credit for material taken. The unit is a hand-composed configuration. A single such configuration in all four orientations is a reproducible counterexample. Compare the unchanged baseline with one isolated candidate that disables only the early safe-piece shortcut in check. Require zero false saves, zero missed saves and no budget overruns for the candidate, no orientation differences, and at least one baseline counterexample corrected. Report results even when gates fail. No candidate tuning, additions or sequential selection.

## Frozen panel

Generate all 64 combinations of these six binary choices. White has a king on c2, a pawn on b2 and either a rook or queen on a1. Black has a king on c4, a knight on b5 and either a rook or queen on d4. Independently include or omit a black bishop on e3, a pawn on b4, a rook on a8 and the **pair** of a rook on b8 and knight on e2. Black plays b5–a3 with check. Study the actual a1–a3 capture. The b2–a3 alternative vacates the diagonal to a1. Include the identity, file reflection, rank reflection with colors swapped and both reflections for 256 boards. No castling or en passant. Validate the composed prior board and legal checking move, turn, check, presence of both captures, and all evasions. Abort on construction errors. These are legal setup positions with a one-ply history, without claiming reachability from the standard starting position.

This is the entire prespecified factorial, designed to include safe alternatives, discovered attacks and immediate mating threats. The design is informed by the code. No independent sampling or confidence intervals apply. Report matched queen versus rook on d4, mover piece, color and orientation checks. Counts of reflections are not independent replications.

## Independent adjudication

On every legal evasion, follow the original a1 piece to its new square or leave it at a1. Enumerate every legal same-square capture and recapture to completion with chess.js independently of the classifier. At each turn include a stop option only if another legal move exists. Material values are 1, 3, 3, 5 and 9 with promotion gains. A save is a local loss no greater than the material credit from the evasion. Count the studied capture as a save if it legitimately avoids loss. Also record whether each alternative allows immediate checkmate, and flag positions where every local save does. This separate practical diagnostic does not redefine the local policy.

Extract the maintained board functions unchanged and compare the candidate on the same inputs and budgets. For the studied capture, report disagreement in the full `isSacrifice` board gate including its short refund filter. Count unavoidable board admissions independently from the primary shortcut fault. Preserve the prior position, the played move and captured material. Show compact examples of any faults, genuine saves, and mate-risk saves. A missing offer can reflect a refund, with no inference about the other gates. A positive board gate alone cannot establish that the engine, final UI or a human would award Brilliant. No conclusions about frequency, skill groups, attractiveness or service compatibility.

## Reproducibility

Use the historical E281 source in `scratch/verify-d001-qJi4j5` or `E281_SOURCE` for the procedural D001 inspect preflight and E284 `permission('inspect',false)` receipt. Read no games, recorded positions, engine outputs or fitted parameters. The only chess inputs are the authored rules above. Preserve source, receipt and output hashes, environment and commands. Freeze the panel, code, tests and runner before measuring. Run from the repository root with `./research/experiments/E323-brilliant-evasions/run.ps1 -Revision <full-freeze-hash>` using two fresh selective git archives in sequence. Require byte-identical scientific output and passing synthetic checks. One worker. Estimate under two minutes, 512 MiB memory, 100 MiB disk and 100 KiB committed evidence. Stop after the two passes or on integrity failure. Record any deviations. No production changes.
