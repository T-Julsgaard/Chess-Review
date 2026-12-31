# E318 · Direct Stockfish 19 Lite rating bands

2026-12-31. Research only. The prediction target is recorded pregame
Lichess blitz rating. Test whether direct threshold classifiers recognize
beginner play while preserving intermediate estimates. The prior E317
board-only correction still missed the lowest band. Fit a new downstream
model using the engine's own search evidence. No engine binary, search
budget, extension or shipped model changes.

## D023 selection

Reuse the 209 registered D022 frames from the August 2026 standard
archive. No downloads. Apply D001 D002 permission checks and E317's
roster through all D022 roles, including opponents. Single games now
qualify, including accounts without three games. E303 selection with
salt E318 for game order and an independent hash for which side is
scored. Standard rated blitz, normal ending, no bot titles, both
ratings below 2500 and within 200 points, 20–400 plies, at least
ten choices for each. Never repeat a game or either participant.

First 2,200 eligible games are unstratified. Within every 11, first
five are calibration and six are test. Then up to 1,350 additional
games below 800 and 850 at 800–999. Within each set of five in each
extra band, first three fit, remaining two test. No top-up on a
shortfall. Keep each role separate. The remaining-player population
is affected by earlier history selection and close matchmaking.
Assess prevalence, precision and probabilities on general test only.
Report per-band sensitivity, errors and confusion matrices including
the extra players. Require 100 players per true band to claim support.
Freeze registration with clean replay before collecting engine data.

## Engine and models

SF19 Lite at 20,000 nodes, one thread per engine, full move history,
nonforced focal decisions only, unrestricted plus actual move where
needed. Reuse E314 and earlier compatible observations with exact
prefix and restriction. Never substitute another engine or setting.
Run a 12-game pilot and estimate runtime and storage before the full
queue. Budget at most 12 workers across workstreams, 3 hours and
256 MiB checkpoints. Keep the queue resumable and all raw searches
separate from modeling. Registration and replay expect a few minutes
each, less than 7 GiB RAM each and under 5 MiB derived game data.

Use E315's clock-free feature vector and the same D017 development
folds 0–3 with both sides of their first three games. Supplement only
with D023 fit players. Train four boosted binary classifiers on labels
below 800, 1000, 1400 and 1800. Fixed depth four and 240 rounds.
Repair crossing thresholds before deriving the five bands. Compare
uncalibrated enriched predictions, calibration learned only from
D023 general calibration, and the same rule with D017 only. Compare
against shipped SF19 and E315 on the identical test games. Keep
confidence distinct from exceptional-performance judgments. Freeze
calibration, action rules and metrics before training. No decision
based on test labels, player identity, outcome, opposing rating,
clock readings, population stratum or sample role at inference.

## Checks

Report under-800 and under-1000 recall, precision, false-positive
rates, probabilistic loss, confidence reliability and abstentions.
A beginner alert requires at least 50% general precision, at least 20%
sensitivity and at most 1% false positives per intermediate band.
Require at least 30 general alerts for support. Measure MAE against
E315 for any proposed rating change. Require improvement for both
beginner groups and no observed losses in general, middle or upper
groups. Count further raw and visible cuts whenever the reference
is already at or below target, including ties. Any blocks a protection
claim. Retain all failures, sample limitations and matched clean runs.
Do not promote on these tests alone.
