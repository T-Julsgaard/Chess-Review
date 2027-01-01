# E369 · Agreement on exceptional move choices

2027-01-01 · [Protocol](plan.md) · [Human panel](human-results.json) · [Synthetic controls](control-results.json)

**Do not use a 90% first-choice threshold to identify exceptional
human games.** No focal player met it in any of 5,160 D018 games,
even before the loss and support checks. In the synthetic controls
the same engine recognized every one of its own moves. Changing
engines usually erased the signal. Neither observation establishes
an account rating, chess truth or the origin of a person's moves.

## Human panel

The primary unstratified group below 2000 contained 1,070 players
and 3,210 focal games with 104,584 nonforced decisions. Support
required ten choices and five contested choices. Both builds had
support in 3,110 games. Another 32 had only SF18 support, one only
SF19, and 67 neither. The absence of positives leaves retention
undefined. A zero count cannot establish a zero population rate.

| Definition | SF18 | SF19 | Both | Both on the same choices |
| --- | ---: | ---: | ---: | ---: |
| 90% first choices | 0 | 0 | 0 | 0 |
| Add exact ties | 1 | 0 | 0 | 0 |
| Also allow small alternatives | 14 | 16 | 6 | 4 |
| Earlier E285 definition | 18 | 19 | 8 | 5 |

The small-alternative sensitivity gave 40% symmetric positive
agreement (twice the six shared games divided by 30 flags).
Only 24 distinct games qualified with either reviewer. There are
too few positive players for the 40-player uncertainty requirement.
Across the enriched panel of 1,720 players, both supported 4,945
games. The small-alternative counts were 19 and 24, nine shared
and six on the same choices. Do not treat those rates as population
prevalence. The paired evaluations add no new games to the sprint.

## Same synthetic moves, different reviewers

Each generator supplied 24 focal examples from 23 distinct histories.
Each self-review reached 100% first choices in every case. The
cross-review was at the same 20,000-node budget and full history.

| Generator | Other reviewer | Identical first choices | Games meeting primary | With small alternatives |
| --- | --- | ---: | ---: | ---: |
| SF18 | SF19 | 478 / 706 | 0 / 24 | 8 / 24 |
| SF19 | SF18 | 488 / 719 | 1 / 24 | 13 / 24 |

For SF18-generated games the other reviewer missed the primary rate
alone in ten and both rate and loss requirements in 14. For SF19
the corresponding counts were 13 and ten. No disappeared mate was
responsible. This explains why literal move agreement with a named
reviewer can be factual even when its interpretation as a measure of
exceptional performance fails. No precise human Elo follows.

## Reproduction

Both clean [control](control.json) and [control replay](control-replay.json)
runs at `9542548f` took 14 seconds. The [human](human.json) and
[human replay](human-replay.json) stages took 135 and 136 seconds.
All eight synthetic checks passed. Model-free result digests
`0a8fe134` and `a1ac6108` matched within roles, including the
[training](control-receipt.json) and [test](human-receipt.json)
permissions. The sets are exposed and the builds related. Use the
original commands at this revision to reproduce the diagnostic.

Run control first, then human from the same frozen revision. Both roles require their own main and replay records. The human pass needs the verified E297 exclusion roster and E299 frame cache. No new engine searches are requested.

Read the primary group's `flags.first90` with its `uncertainty`, `support`, `from18` and `from19`. Each direction uses games positive in the named source. An unsupported comparison remains unconfirmed. Contrast `amongJoint` and `commonSupport`, and compare literal matches with `ties90` and `small90`. Distinguish shared positives from meeting the threshold on identical choices. Keep E285 synthetic scenarios in separate tables. Neither reviewer establishes a true rating or the provenance of any player's moves.
