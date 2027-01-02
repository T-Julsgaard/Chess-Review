# E480 · The saved scores identify immediate mate reliably in June

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June

**Keep the immediate-mate check as a research candidate. Reject the
broader score-drop veto.** The narrow check caught the newly praised
avoidable mate in [E479](../E479-supported-switch/RESULT.md) and kept
all 12 targeted cleaner Peers games at 800–999. It did not resolve
the material or missed-finish concerns. No production change.

## What the engine actually knew

At one decision the played search must show mate −1 and the best
search must show something else. Both are from the mover's perspective.
The predictor sees no actual reply. Separately replay the legal moves
to confirm a mating reply to the played move and none to the engine's
best move. Compare each decision with the independent E473 rule
that at least one legal alternative avoids immediate mate.

| Starting rating below 1800 | Games | Decisions | Legal offers | Same-move warnings | Mate taken | Best still predicts a longer loss by mate |
|---|---:|---:|---:|---:|---:|---:|
| Main samples | 28,050 | 888,240 | 4,236 | 4,236 | 2,799 | 1,236 |
| Supplement | 1,335 | 38,519 | 294 | 294 | 182 | 99 |

There were no missed offers or unmatched warnings among the 926,759
decisions. An immediate escape does not establish that a position
was salvageable. In 1,335 of these 4,530 cases the suggested line
still predicted a forced loss by mate. The exact match is an observation
from these archives. Other searches and a fresh sample remain untested.

## Effect on the extra midpoint flags

These are additions to E377, covering both split and whole-game
fallback decisions. The second veto also fires when best WDL expected
points are at least 0.35 and played at most 0.10. Raw counts on the
two main samples preserve all 5,118 corrected pair denominators.

| Rule | Extra highs | Cleaner / worse | Mate offers | Realized losses | Unproved misses |
|---|---:|---:|---:|---:|---:|
| Peers before | 1,166 | 311 / 63 | 9 | 68 | 17 |
| Peers immediate | 1,157 | 309 / 61 | 0 | 66 | 17 |
| Peers both vetoes | 919 | 243 / 49 | 0 | 42 | 14 |
| Moves only before | 874 | 219 / 46 | 6 | 37 | 11 |
| Moves only immediate | 868 | 219 / 44 | 0 | 35 | 11 |
| Moves only both vetoes | 704 | 174 / 36 | 0 | 24 | 8 |

Two Peers offers came from the split and seven from fallback. One
of the two was a new addition relative to whole-game scoring. The
Moves only split and fallback contributed two and four respectively.
The absolute E377 high flags themselves also included one avoidable
mate taken. We kept these untouched, so the zeroes above apply to
the new flags only.

The narrow check changed no beginner flag in either method. In the
E477 severity-disagreement subset the Peers counts at 800–999 stayed
at 4 / 0 calibration and 8 / 0 fit. The broader rule cut these to
3 / 0 and 5 / 0. The separate supplement went from 14 / 1 to 10 / 1.
For the full midpoint Peers additions at 1000–1399 in fit, the narrow
rule changed 99 / 25 to 97 / 24, a one-flag net decline. At 1400–1799
it changed 133 / 32 to 133 / 31. This is a real disagreement between
the material-only ordering proxy and the legal danger. Retain the
negative result under the original criteria.

## Why broadly vetoing a game fails

Of 68 additional Peers highs with realized material losses, the two
warnings together excluded 26. Only three of those games had a warning
on the material-loss decision. The other 23 had warnings elsewhere.
For Moves only it was one of 13 excluded games. A game-level overlap
would overstate how often the analysis spotted the material event.

In 27 of the 68 Peers cases the player used a top engine move on at
least one realized material loss. In 19 a loss left both engine scales
at or above 0.95. These groups can overlap. Sacrifices and exchanges in
winning positions require further investigation. Search agreement is
not an independent verdict. No added rule passed all safety checks.

## Reproduction and follow-up

Freeze `b8899560a3e65d7213f989cc008cedc66e2efe71`, ignored run
`c6ee525bffa24bdbbbcbb486b91cb113`. [Main](train.json) and
[replay](train-replay.json) took 188.524 and 187.303 seconds on one
processor. The [receipt](train-receipt.json), normalized records,
aggregate and compressed evidence hashes matched. Both reproduced
E479. Four tracked JSON files total 1,077,265 bytes. The paired
ignored diagnostics are 24,916,150 bytes each. All 628 tests and
source and engine checks passed. No searches or deviations.

Next examine every realized loss among the remaining extra flags
and distinguish top choices, retained wins and actual drops using
fixed prior criteria. Count every flagged game once even with multiple
events. Keep independent legal risk counts visible. Check missed
finishes separately before changing a scoring rule.
