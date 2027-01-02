# E474 · A missed mate can preserve a forced win

2027-01-02 · [Plan](plan.md) · [Results and checks](train-results.json)
· D025 June development · Legal evidence, no scoring change

**In six of the 14 extra high games with a missed mate, the first
move played still forced mate within the player's next two turns.**
One could finish on the next turn against every defense, five within
two. The search found no such short proof in the other eight. It
does not determine whether those eight retained a longer forced win.
The [E473](../E473-mate-consequences/RESULT.md) engine screen had
rated all 14 first alternatives as winning.

Five of the six verified games ended with the player delivering mate.
One was drawn. Six of the 14 games contained multiple missed mates.
Across all 37 missed opportunities in those games, 26 had a short
proof. Eight games had at least one proof, four had proofs after
every missed opportunity. This neither undoes a later mistake nor
justifies an exceptional game label by itself.

## First missed mate per game

After playing something other than immediate mate, the sampled
player must have a forced mating answer against every legal defense,
including underpromotions. The first two columns of proofs are
disjoint. Unresolved means no proof within the horizon under the
conservative draw rules. Budget indicates incomplete exploration.

| Group | Games | Next turn | Second turn | Unresolved | Budget |
|---|---:|---:|---:|---:|---:|
| Original high | 46 | 14 | 11 | 19 | 2 |
| Additional high | 14 | 1 | 5 | 8 | 0 |
| Original low | 53 | 1 | 1 | 49 | 2 |
| All general | 1780 | 342 | 248 | 1157 | 33 |
| Extra beginners | 130 | 39 | 7 | 82 | 2 |

The first three rows overlap the general row and refer to third
games below 1800. In 590 general games the first missed finish
retained a short forced mate. Players won 561 of these, drew 17
and lost 12. Actual checkmate by the player followed in 478.
A recorded result alone is insufficient to evaluate the move.

| Starting band | Calibration proved / games | General fit proved / games |
|---|---:|---:|
| Below 800 | 3 / 23 | 8 / 19 |
| 800–999 | 30 / 83 | 34 / 109 |
| 1000–1399 | 31 / 127 | 177 / 518 |
| 1400–1799 | 43 / 100 | 172 / 558 |
| 1800–1999 | 11 / 28 | 57 / 149 |
| 2000–2499 | 4 / 11 | 20 / 55 |

These are descriptive rates conditional on a missed mate, not
comparisons between populations. Extra beginners had 12 of 27 and
34 of 103 first-miss proofs below 800 and at 800–999 respectively.

## Did the search screen disagree?

In general games, 587 of 853 first alternatives with a positive
SF19 mate score had short proof. Three additional forced wins were
verified among 504 high-valued alternatives without a positive mate
score. The search values were used only to describe results after
the legal test. Across all **2977** missed opportunities including
extra beginners, 1298 short proofs survived public move replay,
1636 cases remained unresolved and 43 hit the budget. No proof
coincided with a large-drop classification or an offered mate.

## Verification and next action

Freeze `3ec8954bd30c1a1746150a0667281e6d90a04f00`, ignored run
`ac50139092d3490ba3948721c356e9bd`. [Main](train.json) and
[replay](train-replay.json) took 77.149 and 77.131 seconds on one
processor. The [receipt](train-receipt.json), normalized records,
aggregate and compressed certificates matched. Each pass examined
8,698,759 candidate moves. Four tracked JSON files total 327,959
bytes. The two 70,182-byte archives are under
`research/runs/E474/<run>/<stage>/research/runs/E474/<stage>/evidence.json.gz`.
Each certificate identifies the game by ordinal and the move by ply.
Positive strategies were checked separately with public moves and
undo, sharing the pinned rules library. No engine searches, changes
to markers, July data or deviations.

Next quantify the sensitivity of the comparison between games to
unseen king threats. Use only legal evidence for eligibility and
keep the current SF19, RMS and account-free displays fixed.
