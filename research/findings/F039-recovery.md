# F039 · Recovery deserves separate credit

2026-12-30 · Reproduced · No promotion

[E295](../experiments/E295-recovery/RESULT.md) followed 345 fresh
players over three Lichess blitz games each. [Admission](../datasets/D015-recovery/admission.json)
and [selection](../datasets/D015-recovery/README.md) include a first
sample of 120 without rating quotas. The [interactive report](../experiments/E295-recovery/report.html)
compares both methods and builds. Results give SF19 first.

**Game performance.** Discounting only sustained, unresolved
episodes preserved the raw scores of all 456 and 403 games
with a recovery opportunity and no subsequent sustained drop.
The reference ranks can still shift. After early mistakes with
no recovery and five or more near-lost decisions, the top fifth
With rating fell from 17 to 3 games and 18 to 2. Clear leads
minus reversals improved 4.0 and 3.1 percentage points in Moves
only and 4.0 and 4.4 With rating. All adjusted intervals include
zero. Both Moves only checks also missed the 1000–1399 safeguard.

**Missed mates.** Of 144 opportunities missed across 64 games,
40 retained a forced mate on the following turn and 92 others
retained a clear win in both engines' assessments. Three moves
caused stalemate. Flag the missed finish separately from losing
a winning position. Material and mate checks cannot establish
independent human judgments about the whole game.

**Strength.** Below 800 the gradual history correction reduced
MAE by 68.3 [38.6, 94.6] and 71.7 [40.9, 99.5] points. But
in the general sample it increased MAE by 6.8 and 7.4, above
the 5-point limit. In the 1400–1799 band most reductions were
applied to estimates already below target. Keep the earlier
strength control. Test the cost of overshooting on a separate
development sample with a broader mix of players.

[Previous finding](F038-decisive-mistakes.md). D015 is consumed.
No new blind assessments, live scoring changes or outreach.
