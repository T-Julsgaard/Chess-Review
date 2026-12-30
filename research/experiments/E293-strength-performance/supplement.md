# E293 · Additional uncertainty check

2026-12-30. Added after freezing the six primary contrasts, before
any D013 scoring. The screen prototype raises a further question.
Can we give a useful scale for one-game strength uncertainty using
existing development errors? This addition does not change any
primary method, population, threshold or contrast.

Use only the 1,795 below-2500 D004 validation sides in E291 and
their out-of-training E284 predictions. For each engine compute the
80th percentile of absolute prediction errors using the ceiling of
0.8 times the sample size. Compare a pooled half-width to half-widths
in predicted bands below 1200, 1200–1599, 1600–1999 and 2000+.
Allow a pooled fallback under 50 examples. No clipping. D004
validation has influenced prior model choices. These are exploratory
error envelopes, without a statistical coverage guarantee.

On the first D013 game only report how often the corresponding
range covers the recorded starting rating overall and by true band.
A practical screen for a personal range would require 75–85%
overall, ≥70% in all true bands with ≥30 players, no unresolved
bands and median width ≤500 points. Do not show personal intervals
on failure. The first-game choice avoids counting repeat players
three times. Do not rescale one-game widths for multiple games.
