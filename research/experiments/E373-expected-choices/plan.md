# E373 · Which strong choices get missed?

Development only. [E346](../E346-choice-habits/RESULT.md) found
little extra information in the likelihood of the chosen move.
Here the question is whether a large error coincides with a
**high-probability engine recommendation**. The probability comes
from an earlier model of intermediate play. It measures neither
human consensus nor objective difficulty. A single 20k-node search
can choose one of many good moves. No new searches or changes to
the extension.

## Scope and separation

Use D001 D002 training permission, pinned E281 reconstruction,
E325 June source replay and D025 June fit and calibration only.
Verify registered roles, eligibility, three-game ordering and
disjointness, parent receipts and replay hashes, exact SF19 Lite
20k protocol, masks, legal moves, signatures and per-game metrics.
Older roster checks use historical membership only. Use no July or
August evaluation evidence. June calibration is repeatedly exposed,
so passing could justify further independent research only.

For every focal nonforced decision, reconstruct all legal options
in the E346 order. Compute the probability of the **unrestricted**
engine best move under the opposite-fold E346 middle (1000–1799)
conditional softmax. Use E346's frozen weights and ordinal routing
for every player regardless of rating. The scorer sees the option
vectors from the legal prefix, their ordered UCI list, one best UCI
and one weight vector. No selected move index, restricted search,
rating, result, clock, future move or engine score enters that
probability. Independently align the legal list, selected index,
and engine evidence. Reproduce the original E346 summaries on all
12,762 histories before fitting. Test by changing the selected move,
continuation and loss while holding the prefix and recommendation
fixed. Tied logits receive equal probabilities. Any missing,
misaligned or nonfinite observation aborts.

## Prespecified conditional comparison

Use E315 mover-relative engine WDL expected points. Retain roots
strictly between 0.05 and 0.95 **before** play, following E285's
contested definition. A large error loses at least 0.10 expected
points with tolerance 1e-12. Equal evaluations and literal first
choices have zero loss. Split each game before zero-based ply 20.
Within each of these six game-phase cells let p be recommendation
probability and e the binary error. The matched marginal inputs per
cell are root count, mean and population variance of p, error count,
and count of unequal-probability pairs. Treat differences up to
1e-12 as ties in pair comparisons.

The primary adds just **one** numeric association to those inputs.
For each cell with at least one unequal pair compute
sum((p − mean(p)) × (e − mean(e))) / (n + 5). Positive means errors
coincided with higher-probability recommendations. The denominator
shrinks sparse cells. Average supported phases equally within a game,
then supported games equally within a player. Empty marginal means
and variances are zero. With no comparable pair, supply a neutral
association of zero and expose the missing support to both models.
This is no evidence about skill. Report unsupported players separately.

For the mechanism, on each unequal pair compare the higher-p root
with the lower-p root. Compute mean higher-p error minus mean lower-p
error on those pairs within cell. Average paired rates and their
signed difference with the same equal phase and game weighting.
Report ties, unsupported players, eligible roots, comparable pairs,
weighted player means and central 95% limits for the signed contrast
within each calibration band (<800, 800–999, 1000–1399, 1400–1799,
1800–1999, 2000+). Use 5,000 paired whole-player draws with seed
373 within each band. Also contrast each beginner band against
each middle band using the same draws. Exclude unsupported players
from these contrasts only. With fewer than two supported players
omit uncertainty. A more positive gap means relatively more errors
on likely recommendations. Neither direction establishes strength
or tactical correctness. Long games and overlapping pairs are never
treated as independent samples. No tuning on this diagnostic.

## Strength comparison and safety

Target the first pregame blitz rating once per person. Start from
E346's 210 predictors. Train two E322 residual boosters on the same
10,445 June histories with unit weights, using the matched marginals
in both and the conditional feature only in the primary. Keep E344's
fivefold calibration, primary partial rule and folds unchanged on
2,317 other June players, using their inverse sampling weights.
Reproduce E346 control tables including E344, E321 H, shipped and
three-game E315 direct B. Report both raw-model and partial-model
increments against the matched control and E346. Compare the partial
primary to E344, shipped and B. Use E322 player-level paired fixed-mix
5,000 draws with seed 322 for raw MAE gains, alongside displayed MAE,
bias, sampled and weighted harm, large errors and further cuts.
Intervals condition on fitted models. Report all calibration players
and descriptive results for players with and without comparable pairs.

Require every E346 development safeguard including E336 natural
screen, positive raw gain under 2000 versus E344 partial, middle-band
display protection versus B, both scales versus shipped, and zero
new cuts to estimates already low or tied on either scale. Also
require positive raw gain under 2000 over E346 partial and a
positive lower paired limit versus the matched partial arm there.
Require at least 25 supported players per band through 1999. Keep B
on any failure. Do not select the matched arm, other thresholds,
other policies or a mechanism subgroup. June has only 45 calibration
players below 800. The evidence cannot authorize deployment.

## Reproduction

Run from the root with E297 exclusion cache, E325 June frames and
the existing E281 pinned source available. Pass a full committed
revision to the runner.

```powershell
$study = 'research/experiments/E373-expected-choices'
node --test --test-concurrency=1 "$study/expected.test.mjs"
& "$study/replay.ps1" -Revision (git rev-parse HEAD)
```

Perform sequential clean main and replay exports with one logical CPU,
6 GiB Node heap and fresh training preflight each time. Verify current
study and inherited source locks, testing synthetic inputs before
measurement. Pilot 36 games, adding 600 seconds for fitting and audit.
Abort a projection or checked duration of 90 minutes per pass, or
retained output exceeding 64 MiB per pass. E346's two policy passes
took about 17.5 minutes per run. Expect roughly 10–25 minutes per
E373 run including scoring and checks, excluding export overhead.
Record only aggregate results, fit parameters, digests and receipts.
Match run metadata apart from stage, command and duration, and all
model, receipt and aggregate bytes. Preserve failures before any
amendment.
