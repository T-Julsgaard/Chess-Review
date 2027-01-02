# Review scheduling comparison, 2027-01-02

Freeze the extension at 77c8ffd6. Do not edit the shipping extension.
Reuse the verified [two-line](../2027-01-02-two-lines/README.md) observations
with the D001 eligibility loader and original sample. Check all 100 games
for changes in initial Great labels and move grades. Compare full alternatives
and timing on the 15 complete games. No new rating or accuracy model.
Depth 16 is the consistency reference. Agreement does not establish chess truth.

Compare first-save behavior in three modes, using the same scoring pass.

1. Reconstruct the earlier deferred behavior by skipping the foreground
   alternative pass and leaving the existing idle queue active.
2. Run the full two-line foreground pass.
3. Identify Great candidates by observing calls to onlyGoodReply after
   primary scoring. Search those roots, potential sacrifice checks and
   the current position before completion. Defer ordinary unseen positions
   to navigation. Keep depth, history and cold searches. Check whether
   Advanced statistics need extra work. Include an estimate of requesting
   the rest on demand. Keep separate delayed sacrifice verification.

Use isolated offline Chrome with real Stockfish 19 Lite. Exercise the
first selected public game and a short tactical control. Check a public
game over 160 plies as a stress case. Simulate constrained devices using
one or two workers, Chrome renderer throttling and explicit pacing of
engine responses. Compare with four workers at normal speed. State actual
settings, timings and limitations, including whether engine speed is
emulated. Measure time to first completed review, requested panel lines,
response to navigation and repeated positions. Do not count unperformed
work as an equivalent completed review. Distinguish observed timings
from schedule simulations. Do not claim physical laptop battery or heat
measurements. Check retained evidence against the previous study, run a
small pilot and save local progress after each case.

A viable candidate must preserve all reference Great moves without
introducing new ones, maintain scores, and reduce waiting on the slow
profile. Report any stability or completeness regressions separately.
