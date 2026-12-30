# E307 · Separate the estimate from the search evidence

2026-12-30. [E306](../E306-match-rate/RESULT.md) found agreement
less useful than Moves only at ordering tactically different games.
Keep the count inside details. Reuse E305's evidence computation
unchanged. Label estimates explicitly by method, distinguish limited
and short evidence, explain the recorded rating, fallback and what a
match means. No new model, calibration, search plan or release edits.

## Same-game check

The controlled cross-engine 2600 case in E300 had a 1500 header.
The 3200 header was previously tested on each engine's own line.
Close this gap. On each of the two E285 White lines, set both
headers to 3200, use exactly the same PGN for both engines and
both modes. Expect insufficient local support, identical raw Moves
only values and eligible counts with or without the explicit
setting. Compare own line to E305 high and independentHigh.
Compare other engine to E305 cross at 1500 for raw values,
agreement and accuracy. Require equal scores for identical
settings except timing. Show whether 2600 occurs with an actual
3200 header. The synthetic header says nothing about human strength.

## Display checks

Exercise each engine on those four cases, plus E305 rated, reload,
both switches, missing bot ratings, early loss in both modes and
two-decision mate in both modes. Keep both sides. Check identical
inputs against E305, compare original values to E300 through its
verified evidence, preserve the search plan and ensure no extra
batch on open. Distinguish each side by color in accessibility
labels. Test a new export and a second export in disposable Chrome
profiles, pilot before both, 1–2 minutes each, under 1 MiB tracked
evidence. Retain the two run records and compact observations.
Require the same 2 ms p95 computation check as E305. This is a
functionality check, no population speed or comprehension claims.

Provide an offline comparison for these examples with an explicit
same-game engine switch for the 3200 cases. Keep unavailable settings
unavailable. Check it at three widths. Use a hypothetical account,
no real bot or live install. Only the user's review can authorize
a production change. No recruitment or sending anything.
