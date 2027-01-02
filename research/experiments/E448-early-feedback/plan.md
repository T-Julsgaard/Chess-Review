# E448 · Can an early move be identified when the game lacks a rating?

2027-01-02 · [Missing comparisons](../E447-missing-comparisons/RESULT.md) · D025 June development only

## Question

E447 found more early joint losses in the unscored worse game. Its
game-level counts cannot tell whether an engine loss actually points
to a specific tactical event. Test exact decision agreement with a
legal move and actual reply audit, independent of engine loss
calculation. No numerical estimate, displayed text or production edit.

Use every E377 unsupported game below 1800 by first rating from E441
calibration and E443 general fit or supplemental beginner histories.
Include games outside judged pairs. Never change supported decisions.
Verify memberships, original artifact bytes, protocols and cache pairs,
reproduce E447 against E446 counts, and recheck all unsupported game
moves, per-decision profiles and tactical summaries against the D025
June ledger. Replay each game in full. Preserve the ordinal and ply.
Determine separately whether either scale failed the ten-opportunity
gate and whether either failed the five-competitive-position gate.

## Fixed rule and comparison

Select the first nonforced focal decision among the first ten where
both expected-point losses are at least 0.30 (E441 tolerance 1e-12).
Use no legal labels, opponent reaction, result or pair assignment to
select the move. Withhold the note if none qualifies. At that exact
ply, E294 must identify a missed mate in one, an avoidable immediate
mate offer or an avoidable clean material loss realized on the next
reply for primary confirmation. Count a decision once. These tactical
checks are incomplete. A sacrifice can look like a drop. A negative
check is absence of corroboration and cannot prove an engine error.

For each selected decision compare with the mean confirmation of all
other decisions among the first ten of the same game whose pre-move
best values differ by at most 0.10 on each scale. Include matches even
if they also meet the loss threshold. This measures localization
relative to similarly promising positions. Keep selected games with
no control in total coverage and confirmation. Exclude them from the
matched comparison only. Report unmatched baselines across all nine
alternatives, and earliest maximum-loss choice over the same ten
decisions as secondary diagnostics. No adaptive choice between rules.

Keep calibration, general fit and extra beginners separate, split into
E447 starting bands. Report games of at least 20 choices, confirmed
opportunity failures from E447, and games outside the judged pairs.
Count additional notes on each side of the original pairs, exceptional
pairs and pairs with both games of at least 20 decisions. A cleaner
game may contain real mistakes. Counts on that side measure exposure
to feedback and cannot directly estimate false positives.

## Development screen

In each general sample at 800–999 require at least 40 distinct players
with matched decisions, at least half the selected moves corroborated,
and a lower 95% limit for paired gain over 10 percentage points.
Resample whole players with unsupported games, including abstentions,
5,000 times with E381 generator and 125th and 4,875th ordered limits.
Use seeds 448, 548, 648 advancing once per starting band. Withhold
limits with fewer than 40 contributors, any undefined draws or no
spread. Require more notes and more corroborated notes on the worse
side than the cleaner side in this band, no negative raw difference on
long pairs, and no negative difference in either overall count below
800 or in either intermediate band. Supplementary results cannot
rescue failure. Previous support counts informed the design. This is
development evidence only. A pass permits separate validation.

## Verification

Run `./research/experiments/E448-early-feedback/replay.ps1 -Revision <full freeze hash>`
from the repository root with E281_SOURCE and E441 run
`b211172807c54478982e384a4fbdee54` and E443 run
`34fc187cffff44bb9ad0e59bc212489c`. Allow only D025 fit and calibration
games and matching SF19 Lite 20,000-node searches in the data archives.
Two independent sequential exports, one logical CPU. Expect 1–3 minutes
each. Check a 36-game projection per input, stop above 900 seconds
per pass, 6 GiB heap, 4 MiB JSON or 16 MiB compressed local event cache.
Require passing tests, identical receipts, results and compressed events
and matching normalized records. Keep individual traces ignored. No
downloads, engine work or independent panel access.
