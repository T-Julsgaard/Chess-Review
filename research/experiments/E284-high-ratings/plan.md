# E284 · High-rated players, 2026-12-29

Research only, baseline c1f2e02d. E283 showed about 400 points of
underprediction above 2200 despite reweighting the training tails.
The six games at 2500+ did not resolve elite accuracy. Use much more
fresh, disjoint upper-band evidence, adding opening, board and clock
patterns that can be trained without expensive full searches on every
training game. No changes to the extension. The isolated branch and
checkout remain absent. Keep path-scoped research commits on local main.

## Sampling and exposure

D006. Reverified [Lichess](https://database.lichess.org/) on 2026-12-29.
The publisher continues to release its database exports under CC0,
allowing research, modification and redistribution. Use only the three
already approved June–August 2026 standard archives. Reacquire the 60
D001 historical fragment ranges with exact HTTPS 206, byte, hash and
frame checks. About 269 MiB local cache. No new registry or license.
Historical source selection is known. Exclude every D001 game and
account. Also exclude all blitz identities and games in the three D002
prefixes, including all D002–D005 participants, follow-ups and prior
test players. Discard incomplete records at edges. Require the existing
standard rated blitz metadata, no BOT titles, termination normal or
time forfeit, numeric nonprovisional ratings, 20–400 legal plies and
at least 10 nonforced decisions each. Retain the game's exact byte
locator, origin, role, clock annotations and player identity. No one
appears in more than one selected game. Capacity counts and data quality
checks only before fitting. Keep labels and raw records out of chat.

Deterministic E284 salted hash order independent of results. Choose
ordinary test first (250 games), then distinct targeted games (up to
100 with at least one rating 2500+, 150 with maximum 2200–2499, 60
with a side below 1000). Keep the ordinary group separate. Then draw
validation (1,200 ordinary and up to 200 additional high games),
training (10,000 ordinary and up to 2,000 additional high games with
2500+ prioritized). Assign before any evaluation. Target the upper
bands across the same three months, not a future period. Require ≥150
distinct high test games and ≥50 elite test games to claim upper and
elite improvements respectively. If fewer, mark the corresponding
conclusion unresolved. Report actual exclusions and counts. Keep this
sample separate from historical games in every role.

## Comparisons

- Predict a side's recorded Lichess blitz rating from this game. Never use
  player names, result, rating, rating stratum, opponent rating or split as
  predictors. Only moves available on the board, game length, time control
  and own clock behavior. Clockless scores ignore annotations. Compute a
  position and move-pattern index using legal moves, development, captures,
  checks, distances, castling, piece activity, phase and time allocation.
  Select among Huber and histogram boosted regression with and without
  timing on fresh training/development only. Include a plain route.
- Combine the independent predictor with E283 strength in a fixed,
  bounded correction. Use the same frozen rule for both engines. Increases
  must be conditional on chess evidence. No global rating bonus. Separate
  plain and timed predictions, with total timing effect capped at 100.
  Fix exact feature list, grid, correction and tie rule in source and a
  dated supplement before any fitting. Report the independent predictor
  and comparisons to shipped and E283, including signed bias, absolute
  error, RMSE, within-200 fraction and p90. No display filters.
- On both engines and both clock conditions require ≥40 points mean
  absolute error improvement on all ≥2200 sides versus *both* shipped
  and E283, positive lower paired percentile bootstrap bounds (10,000
  resamples of games, seed 284, two-sided 99.375% for eight contrasts).
  Aggregate eligible sides within games. With paired SD 180 and 250
  games SE is about 11 points. Ordinary MAE must beat shipped and
  deteriorate by ≤12 points versus E283. Require the same ordinary
  comparison using signed bias magnitude within 35 points of zero.
  Protect below 1000, 1000–1799, 1800–2199, 2200–2499, 2500+ and
  10–14 decisions against >25 points MAE loss versus the better baseline
  where ≥40 games. Report shortfalls. Also report 2500+ gains separately
  with descriptive intervals. A small or unresolved subgroup cannot
  support a claim. No inference to bots or 3200 strength.
- Fresh matched SF19 and SF18 at the E283 settings on all test games
  only. 12 workers total, exact caches and recovery, checkpoints, blind
  pilot 12 games/engine. Expect 12–20 minutes plus admission. Stop over
  90 minutes projected search, 512 MiB observations or below 8 GiB free.
  Stop on evidence failure. Preserve splits, hashes, source receipts
  and fitted models. No tuning on test. Require clean replay before
  confirmation. A new search or cohort after results needs a new plan.
  No automatic promotion.
