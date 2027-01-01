# E408 · Repeated mistakes outside clock pressure

2027-01-02. Register before measurement. June development only.
[E344](../E344-persistent-errors/RESULT.md) found little benefit
from repeat counts alone. [E349](../E349-time-evidence/RESULT.md)
studied pooled timing and loss associations. [E404](../E404-pace-risk/RESULT.md)
showed how pace improved ranking of harmful cuts. Ask a narrower
question. Does making the same kind of mistake in multiple games
outside clock pressure add information beyond pace, exposure,
overall error totals and the recurrence expected by chance?

## Population and evidence

Reproduce E404 on D025 June fit using D001 D002 training permission
and the verified E281 source. Match E400 predictions, E404 engine
artifacts, cache, aggregates and held projections. Use the same
10,000 general histories, 4,241 eligible lower forecasts, and 4,207
with usable clocks across all games. Exclude targeted histories.
B averages E315 across three games. H is the E321 plain history
forecast. D rounds to 50 clipped to 0–5000. Use the exact game-three
pregame rating as target y. No rating, identity, game outcome,
opponent clock or sampling flag enters a model.

Reuse E349 timing, E315 contested error and E321 tactical definitions.
Verify aligned E321 tactical summaries for every processed game
against archived features. Use the same legal replay with an
additional per-decision flag. Confirm the changed source differs
only in event reporting. An ordinary-clock decision is a timed
nonforced decision with the player's prior reading at least
max(10 seconds, one tenth of the base). Omit first moves without
a previous timestamp. Premoves, timestamp resolution, compensation,
and difficulty limit interpretation. No claim about actual attention.

* Contested error means a loss of at least 0.15 expected points
  where the best expected score lies in [0.10, 0.90].
* Adverse means E321's costly missed material opportunity, avoidable
  exposure, missed mate or avoidable mating reply.
* Loose is the avoidable material exposure subset of adverse.
  A costly tactical event uses E321's 0.10 threshold and tolerance.

## Comparison with chance

For each category count the number of games with at least one
ordinary-clock event. A repeat requires two or three distinct games.
Control for the amount of play, pressure, mistakes and their distribution
across games. For each person, game and category, partition eligible
timed decisions by opening (zero-based ply below 20 or later),
contested status and number of legal choices (at most 20 or more).
For the contested category use only contested decisions.

Under exchangeable placement of k events across n decisions within
each stratum with m pressure slots, the probability of no ordinary
event is choose(m,k) / choose(n,k). Multiply within game and take
the complement. Given the three resulting probabilities a,b,c,
the exact expected repeat indicator is ab+ac+bc−2abc. This avoids
Monte Carlo variation. Compare with brute enumeration on toy cases.
Count exchangeable observations, players with variable repeat
indicators and support by band. A category with fewer than 100
players with a nonconstant indicator under this reference is sparse.
The reference preserves marginal counts, not a joint chess mechanism
or tactical availability at every position. It cannot prove causality.

## Risk and reach

Use the E404 matched cells, whole-cell five-fold splits, outcome,
ridge regression and fixed paired cell bootstrap with 5,000 draws.
Each model sees exactly the same people. Fit the following nested
feature lists in order.

1. Reproduce the 202-input E404 pace predictor.
2. Add 17 E344 persistence features. For each category add the
   ordinary and pressure decision counts, timed and ordinary event
   counts, number of games with a timed event, and exact expected
   repeat indicator. This exposure control knows the total number
   of events outside pressure.
3. Add the three observed repeat indicators as one block.

The primary comparison is 3 against 2. Require positive lower 95%
limits for Brier error reduction and improved ordering of strictly
worse vs improved visible corrections, and E404 support (100
disjoint pairs and 30 informative cells). Also report the full
change vs 1 and 2 vs 1. Require both primary and full comparisons
and nonsparse recurrence support for all three categories before
advancing the block. The close-forecast and protected comparisons
are descriptive. No ablation or threshold selection from these data.

Separately, assume a proposed rule may lower B only for people
with any ordinary-clock repeat and a supported lower H display.
Grant perfect selection and amounts, target known, with full
protection of raw lows, displayed lows and ties against D(y).
By E407 the best value is max(H,y) if D(B) > D(y), otherwise B.
Report optimistic raw and displayed gains and cases by band against
half the positive H gain in both beginner groups. Also report
ordinary recurrence prevalence among eligible supported players
and selected cases that an unconditional full drop would harm.
Do not infer safety from the ceiling. No release candidate or
change to Moves only, Peers or production.

## Verification and resume

~~~powershell
$d = 'research/experiments/E408-unhurried-errors'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

Run two sequential clean exports, one logical CPU and 6 GiB Node
heap. Expected 5–12 minutes each, maximum 45 minutes each. Project
after 36 histories, allowing five more minutes for models. Stop
the command and rerun both at the frozen revision to resume.
Require identical receipts, provenance, input, fit, prediction and
result hashes. Retain aggregate records under 8 MiB. Keep compressed
anonymous timing and category summaries in ignored runs only, with
no identifiers, labels, raw clocks or move lists. Reuse the E404
source fragments and node artifacts. No downloads or engine searches.
