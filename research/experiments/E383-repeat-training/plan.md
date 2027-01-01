# E383 · Can training on repeated errors improve one-game strength?

2027-01-01. Development only, no production changes. [E293](../E293-strength-performance/RESULT.md)
observed much larger variation in predictions than in account ratings.
[E361](../E361-six-games/RESULT.md) found that averaging six estimates
helped both middle bands but did little for beginners. More games
at inference are expensive and often unavailable. Instead, test
whether an error penalty between training games can improve an
estimate based on a single game. [E325](../E325-population-histories/RESULT.md)
already tested training individual games independently, averaging
predictions and fitting whole histories. Its unrestricted single-game
gain below 2000 over E315 was just 0.6 [−1.5, 2.6] on August players
and accompanied by larger beginner errors.

## Evidence and separation

Use the pinned E281 D001 D002 training permission and E378/E380
fit-only reconstruction. Lock source, receipt, D025 manifest,
membership and inventory, E325 feature extraction, E315 and
E321 external models and paired E376 proofs. The June archive
contains combined fit and calibration features. Verify both hashes,
then select by role before unpacking or estimating. Read no other
field on discarded objects. Require exact E376 training digest
and all individual E315 direct forecasts. Independently recheck
all D017 development accounts and games against the D025 hashed
reservation roster. This excludes every person E315 learned from,
including opposite sides, and also the offset-calibration subjects.
D017 is used for eligibility only. Do not use the offset, June
fitted predictors, H, July or August outcomes, new engine searches,
raw PGNs or network. H enters the integrity check only.

Keep the five E380 folds of the 10,000 general June fit players.
Fold assignment uses the first unsigned big-endian word of
SHA-256 of `E380:` plus zero-based general ordinal, modulo five.
All games of one player stay together. The original D025 enrollment
also separated opponents. Train each arm on the other four folds in
original order, three games per training player. Hold out each
player once. Never train on targeted supplements. Separately score
the 76 additional players below 800 and 369 at 800–999, using the
mean forecast over all five folds, one vote per person. Exclude
these transfers from population summaries and statistical selection.
Include their already-low reductions in the safety veto. Each
transfer table's nested `general` field summarizes only that
transfer stratum, using unit weights.

## One fixed contrast

For each training game use E325's `singleResidual` inputs. These are
the 118 frozen E315 fields plus its external direct forecast B.
Per-game target is that game's own pregame Lichess blitz rating
minus B. Keep identical inputs, targets, training order, histogram
cuts and booster settings for all arms. At inference, evaluate B
plus the fitted residual on the current game's fields only. The
one-game estimate cannot consult later moves from other games,
their scores, player names, account ratings, result, clock traces
or sampling role. Standard base time and increment are inherited
from E315.

Write eᵢ for total prediction minus its own game's pregame rating,
and ρ for Huber loss with transition 250. Compare these fixed arms.

* Independent control minimizes the sum of ρ(eᵢ) by ordinary
  histogram boosting.
* Repeated training adds ¼ times the sum over the three unordered
  pairs in each training triple of ρ(eᵢ − eⱼ). The extra negative
  gradient for game i is −¼ times the sum of clip(eᵢ − eⱼ, ±250)
  against its two partners. This targets variation in error while
  allowing recorded rating drift. It supplies no account context
  to a new prediction.
* Sham uses the same additional gradient on unrelated triples.
  Within each training fold complement, order players by SHA-256
  of `E383:` plus their general ordinal. Break ties by ordinal.
  Triple i takes game one from position i, two from i+1, three
  from i+3, cyclically. Each observation appears once. This
  controls for the additional penalty and its effect on step size.
  Membership is the only aspect of the training recipe that changes
  between repeated and sham.

Follow E322 with unit observation weights, median initialization,
240 rounds, depth four, minimum 40 rows per child, 31 candidate
quantile boundaries, shrinkage 0.05 and denominator offset ten.
Share bin preparation across arms within a fold. The optimized
unit-weight implementation must reproduce E322's zero-penalty
tree exactly on synthetic data and a fixed training-only subset.
Check the paired gradients against finite differences. Do not
adjust the penalty or change the fit after observing outcomes.

## Primary outcome and safeguards

Use **game one** of each held account, evaluated against its own
pregame rating. Compare the repeated arm to the E315 direct score,
shipped SF19 Moves only on identical evidence, the independent fit
and sham. Report the other arms against E315. Use E322 paired
fixed-mix 5,000 whole-player draws with seed 322 for raw MAE gains,
conditional on fits. Report MAE, signed bias, already-low and tied
reductions, helped, harmed and 100+ point harm on raw and 50-point
display scales. Compare displayed absolute errors to the unrounded
target. Count already-low direction against target on that scale,
including ties. Report sub-800 false displays in the middle bands.

Require at least 50 general subjects per band through 1999. Treat
smaller groups as unresolved. Keep these tests separate.

1. For evidence of a benefit specific to repeated training, require
   positive paired lower limits on MAE gain below 2000 against E315,
   independent and sham. Report both middle-band intervals separately.
   Inconclusive intervals do not establish protection.
2. Require no increase in raw or displayed MAE against E315 or
   shipped overall, below 2000 or in either 1000–1399 or 1400–1799.
   For each middle band allow at most one percentage point added
   false sub-800 displays versus either control. Require no more
   than five points of raw harm at 1800–2499 versus either control.
3. Following E315's earlier targets, require at least 30 points raw
   gain below 800 and 20 at 800–999 over shipped, with positive
   lower limits and lower absolute raw bias. Also require positive
   lower limits versus E315 and no worse displayed MAE versus
   either control in both beginner bands.
4. Shrinking predictions toward one common value can mimic improved
   consistency. Require the population SD of game-one estimates
   across general players to remain at least 95% of E315's.
   For the proposed mechanism, require lower mean within-player
   population SD of the three prediction errors than independent
   and sham, and report predicted spread, rating drift and error
   spread by band. Never pass on reduced variance alone.
5. Require zero further cuts from either E315 or shipped on both
   scales across the general sample and targeted transfers. A
   numerical improvement cannot waive this veto.

Diagnostic only, average each method's three raw predictions and
compare with the first pregame rating once per person, including
the corresponding three-game E315 average. This changes the evidence
available at inference. No benefit there rescues a failed single
game. Repeated errors share a player and opponents were close in
rating by construction. The sample and labels have been examined in
earlier development studies. Results cannot prove ability on new
players, responsiveness to a better move, or quality of exceptional
play. Even passing requires independent review and move-response
testing before any product work. Do not open an evaluation panel.

## Reproduction

Freeze study code and protocol before analysis. From the repository
root with the pinned E281 source available, run

```powershell
$study = 'research/experiments/E383-repeat-training'
node --test --test-concurrency=1 "$study/repeat.test.mjs"
& "$study/replay.ps1" -Revision (git rev-parse HEAD)
```

Two sequential independent clean exports with fresh permission and
synthetic tests per pass. Use one logical CPU and 6 GiB Node heap.
Project roughly 5–15 minutes per pass from earlier single-CPU fits.
Check the first 36 inputs, compare the ordinary tree to E322 on
the first 100 training triples of the first fold, then project from
one complete fold with 180 seconds reserved for audit. Stop before
scaling if the projection reaches 45 minutes. Reject measured passes
at 45 minutes and retained output at 32 MiB. Require byte-identical
receipts, aggregates, learned models, and matching scientific records,
including input and prediction digests. Retain no individual forecasts.
Document failures before amendments.
