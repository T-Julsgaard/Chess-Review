# E438 · Opening choices conditional on position and predicted strength

2027-01-02. Freeze this development test before measurement. [E388](../E388-opening-signal/RESULT.md)
found little value in an exact four-choice prefix in one game.
[E437](../E437-chronology-signal/RESULT.md) found no benefit from
the order of the three ratings. Test a new source of evidence from
all three games, transpositions and choices by rating group. The
question is incremental strength information, never move quality.

## Population and controls

Use E431 admission with E281 D001 D002 training permission, D025
June registration and fit hashes, legal opening replay, distinct
roster, E325 features and E410 clock cache. Reproduce the E414
rank and E418 nested forecasts and decisions before accepting
results. Only 10,000 general June histories enter the models. Use
the exact rating before game three as target y. Exclude calibration,
July and supplemental rows from all fits and evaluation. E414 timed
rank R is primary and its plain version secondary. B is the
three-game E315 mean and H the E321 plain forecast. No forecasts
or counts fitted to held players may enter their estimates.

## Position references

Replay the first 20 plies in each game using pinned chess.js and
verify the played legal move. Use board, turn, castling rights and
en passant field from FEN, ignoring move counters. Skip forced
moves and repeated positions in a game. On training players only,
count one observation per player per position, using the earliest
occurrence across games. Construct two separate lookups. The main
one uses only the focal player's decisions. The contextual control
uses only the opponent's decisions to predict that same focal target.
Positions depend on both players, and matches are close by design.
Neither measure proves a causal effect. No opponent rating or result
enters either score.

For a position with a distinct beginners (y < 1000) and b intermediate
players (1000–1799), require at least 15 in each group. Ignore stronger
players in the lookup only. For a chosen move with counts na and nb,
take the log odds of intermediate versus beginner after adding 20
pseudo-observations in the position's group proportions and subtract
the log odds before the choice. This gives
`log1p(nb*(a+b)/(20*b)) - log1p(na*(a+b)/(20*a))`. An unobserved
choice scores zero. Average within supported games and then equally
across those games. Require at least two such games, else preserve R.
Report support by rating and forecast bands, slots after the first
eight plies, and the number of unobserved choices.

## Separate training and evaluation

Use E404's five folds and E418 double holdouts. For outer fold k,
form training features on each other fold j using only players
outside k and j for both opening references and rank training.
Use all four remaining folds for each final reference scoring k.
Within each model and side, use supported training histories to
center the opening score conditional on B, H, R and each of their
positive excesses over 1000, 1400 and 1800. Use the E413 standardized
ridge with penalty 0.05. Regress y minus R on the centered opening
score without intercept, dividing the fitted slope by 1.05. The
proposed estimate adds this single slope times the centered score
to R. Require identical estimates after model serialization and
removal of the evaluation target. Do not mix sides or select a slope
after seeing results. Keep the existing missing-clock rank fallback.

## Evaluation and decision

Evaluate mean absolute errors against exact y raw and rounded to the
nearest 50, including unsupported players. Report gains against R
and B, large errors introduced or reduced by 100 or more, and cuts
from estimates at or below y or displayed ties with y. Compute paired
95% intervals against R and opposite side with 5,000 fixed-mix player
draws within E415 rating bands, seed 438. Fits remain fixed.

For an opening signal require at least 50 general players and at
least half supported in each band below 2000, two or more raw points
saved below 2000 and positive lower limits vs both R and opposite.
For advancement also require at least ten raw points saved vs R and
positive lower limits in each beginner band, both half-gain targets
vs B, no losses vs either reference through 1799 on either scale,
no further cuts or cuts from displayed ties against B or R and the
existing minimum 100 players per band. Plain cannot rescue timed.
No production promotion. If the opposite control is stronger, address
match context before further use. If support is too shallow, quantify
how much of the opening was actually observable.

## Reproduction

Run `./research/experiments/E438-opening-evidence/replay.ps1 -Revision <full freeze hash>`
from the repository root with the E281 verified checkout and E410
clock cache (E281_SOURCE and E438_CACHE override defaults). Two
sequential clean exports, one logical CPU each, 6 GiB heap, 900 s
and under 12 MiB JSON per run. Require synthetic tests, inherited
proofs, exact output hashes, receipts and normalized records. Stop
on mismatch. Retain aggregate data only. No raw positions, personal
choices, predictions, weights or lookup tables in published records.
No downloads, engine searches or extension changes.
