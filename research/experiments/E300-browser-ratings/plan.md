# E300 · What rating does the player actually see?

2026-12-30. Research-only browser audit. Load a disposable export of
the committed extension in a new local Chrome profile. Use the existing
analysis page, settings, job storage, engine and results view. Add only
an isolated test page and inspection hooks in the export. Never touch
a real profile, install in the user's browser, contact a chess service,
or change production files.

## Question and limits

Can a player following an engine see the recorded rating, an apparent
ceiling or a misleading method label? Can the same game change when
the header changes or after a cache reload? Separate the displayed
estimate, the source model, the search plan and rounding. This is a
deterministic diagnostic using synthetic positions. No conclusions
about the uninstalling player's particular game or frequency in users.
An engine move chosen by one budget need not be best at another.

## Fixed inputs

Use the verified E285 60-ply lines (or earlier termination) with
the opponent's first move fixed to e5 against White, e4 against
Black. Take each native build's line and play it through that build's
browser workflow. Include a cross-build source for White. Write a
legal contrasting loss and a four-ply mate to cover weak and
insufficient evidence. All players are fictitious. Use a 3200-rated
opponent, varying the focal header. Force no outcomes in evaluation.

Use one analysis worker at depth 8, recording actual engines,
decisions, raw scores, shown scores, mode and elapsed times.
Use a fresh job for each cold test. Repeat in a second export and
compare recorded and displayed ratings, methods and evidence counts.
Timings are descriptive, exclude setup, and need not be identical.
Report any differences and include a depth 16 check on a strong
game for each build. Do not equate browser wall times with
incremental cost of the unshipped scoring candidates.

## Comparisons

For each build, use the same native White moves in all header cases.
With rating selected, compare 700, 1500, 3200, missing focal rating
and the actual computerGame score sheet converter (neither rating).
Use an agreed draw for truncated synthetic sheets, respect any board
termination. Repeat in Moves only with 1500 and 3200. Include native
Black and alternate-build White in Moves only. Run the longer loss
and the mate in both modes with a 1500 header. Reopen the 1500
strong game and switch the setting in both directions. Check the
normal depth 16 on the same strong line in context. Record both
players. No synthetic match implies a strength label.

Check that each shown number is the per-side rounded estimate and
the method label corresponds to the model actually used. Verify
header independence of Moves only, missing and unsupported rating
fallbacks, absence of a Moves only estimate with fewer than ten
decisions, and direction of the strong vs weak contrast in both
modes. Compare cold and reopened reviews. Report same-header
matches and deviations, engine agreement, coverage, any missing
labels or stale values, and any divergence across repeats. Exact
raw equality is diagnostic. Record any cases where the rounded
number or method is different as failures for investigation. Use
an isolated pilot before the full matrix to validate harness wiring.
