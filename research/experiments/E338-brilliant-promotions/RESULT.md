# E338 · A promotion can pay for an exposed piece

2026-12-31 · [Plan](plan.md) · [Results](results.json) · [Main](main.json) · [Replay](replay.json) · [Synthetic rows](rows.json)

**Removing the check shortcut alone missed six local saves.** In
18 constructed positions, crediting a promotion's material gain in
addition to captures brought all 18 local decisions into agreement
with an independent material calculation. Four of those six restored
positions still allowed an immediate capture of the promoted piece
on every saving alternative. Do not equate this local accounting
fix with proof of a practical alternative.

## Evidence

Use the original orientation once per configuration. Color swaps
and horizontal mirrors reproduced the same results. The 72 oriented
positions are related controls. Each row below counts the 18 originals.

| Helper | Recognized a save | False saves | Missed saves | Board admitted | Admitted without a save |
|---|---:|---:|---:|---:|---:|
| Current | 15 | 2 | 2 | 10 | 2 |
| Remove shortcut in check | 9 | 0 | 6 | 4 | 0 |
| Also credit promotion | 15 | 0 | 0 | 8 | 0 |

Credit restored four capture and two quiet promotion configurations
without changing the four nonpromotion controls. Four restorations
changed board admission. In 85 individual evasions, the material
oracle found 45 saves. The in-check change alone missed 15. Credit
matched all 85 outcomes including the 14 knight promotions, eight
of which saved material. No budget exhausted.

A promotion creates material but can leave the new piece undefended.
Of the 45 local saves, 26 allowed the promoted piece to be taken
at once. Seven of the 15 positions with a local save had only such
alternatives. No saving evasion allowed immediate mate. Blocking
the recapture in paired controls removed the immediate risk while
leaving the original local payoff unchanged.

These fixtures isolate a calculation. No frequency in real games,
final Brilliant counts or human judgments can be inferred. Before
changing awards, examine the best actual reply to the alternative,
including a possible capture on another square. Keep the distinction
between allowing a legal choice and offering a meaningful choice.

## Reproduction

The [runner](run.ps1) at `74dadbe4` built two clean exports with
the D001 inspection permission. All six synthetic controls and every
prespecified gate passed twice. Identical results and rows took 4.85
and 5.21 seconds with under 279 MiB peak process memory. No game
inputs, search or production changes.
