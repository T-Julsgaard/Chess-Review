# E334 · Seven Brilliant awards depended on unavoidable exposure

2026-12-31 · [Plan](plan.md) · [Results](results.json) · [Main](main.json) · [Replay](replay.json) · [Code](code.json) · [Observations](observations.json.gz)

**The earlier finding repeated.** The current award rule treated an
exposed piece as a voluntary sacrifice because it had been safe before
the player responded to check. In seven completed awards across seven
games by seven players, every legal evasion lost material on that
piece under the independent local calculation. Three players were
rated 1000–1399 and four were rated 1400–1799. The check-specific
change removed those awards and preserved all 38 selected voluntary
controls. No production change.

## Matched completed awards

[E332](../E332-fresh-brilliant-offers/RESULT.md) screened 383,004
choices. Include every changed board decision and each unchanged
ordinary in-check offer from that screen. Compare two app harnesses
with identical histories, original scores and opening book. Remove
only the shortcut in the candidate. A local save is a legal evasion
that preserves the material balance for the exposed piece under
[the independent calculation](../E328-real-brilliant-labels/local.mjs).

| Selected cases | Decisions | Current awards | Candidate awards | Lost despite local save |
|---|---:|---:|---:|---:|
| Changed board decisions | 119 | 7 | 0 | 0 |
| Unchanged ordinary controls | 38 | 38 | 38 | 0 |

All 119 changed cases exposed a stationary piece with no local save.
They spanned 117 games by 114 players. Seven reached ordinary eligibility
and one additional case required checking alternatives. The single
extra two-line search was delivered with matching top move. No book
override, unknown proof, budget exhaustion or added award affected
this comparison. One of the seven current awards went to a move
other than the engine's first choice. The 38 controls came from
38 players with a legal local save, including 25 stationary offers.

These counts do not estimate the percentage of all Brilliant labels
that are wrong. Controls were selected for agreement at the board
screen. The local calculation cannot judge beauty or strategic
compensation. A nominal promotion can itself be captured as shown in
[the independent promotion check](../E338-brilliant-promotions/RESULT.md).
Review those alternatives and blind examples before considering
a change. [Depth stability](../E333-fresh-verification/RESULT.md)
answers a separate question.

## Verification

The first export stopped before observation because a summary module
imported by a synthetic test was absent. The [registered correction](plan.md)
added that dependency. At revision
`f8b450575c1e4ec493186935bbc8bbc3c02d74f6`, run
`./research/experiments/E334-fresh-brilliant-labels/run.ps1 -Revision <full hash>`.
Both independent exports passed D001 D002 test admission, 11 synthetic
tests, 30 inherited checks, positive and negative app controls and
identical code, aggregate and compressed observation hashes. Elapsed
152 and 153 seconds. No game data were sent to reviewers.
