# E429 · Can beginner examples improve the choice to lower a rating?

2027-01-02. June development only. [E428](../E428-beginner-augmentation/RESULT.md)
changed rank training. The subsequent decision has fewer examples and
a different target. Hold the rank estimate and all features fixed and
change only the training for that decision.

## Enrollment and model

Use D025 June fit only, with the verified E281 D001 D002 training
permission. Reproduce E428 admission through E418, including earlier
controls and the original nested predictions. Require hash-matched
E410 and E428 clock caches. No new acquisition, searches or evaluation
months. As before, evaluate all 10,000 general histories only and
use the exact blitz rating before game three. Timed ranking and
switching fall back to plain for missing clock features.

Preserve E404 fold membership, E414 general-only rank training and
conversion, B (mean E315), H (E321), and both E418 objectives. The
protected objective is the only one scored. The natural objective
is a reproduction control. For each held fold, generate switch
training inputs for every other fold using rank models excluding
both folds and trained only on general players. Never use a
supplement in a rank fit or in evaluation. Verify the prior forecasts,
original decisions, identity uniqueness, fold isolation, missing time
fallback and label-free decision replay. Use no start rating, sampling
indicator, endpoint or player identifier as a predictor.

A decision is possible when H displays lower than B and the original
rank estimate R. Count eligible supported general and supplemental
training players, including how often H would improve, worsen or
lower an already low or equal displayed R. Check this separately
before fitting each augmented switch. Require positive original mass
in all starting strata and some eligible supplemental support in both
beginner strata. Never sum overlapping folds as distinct observations.

## Contrasts

Within each training fold, model and objective, use the original
general-only supported counts for E418's rating-band coefficients,
penalty and normalization inputs. Keep its threshold and ridge penalty.
Compute general (G) and augmented (A) sums of example weights within
each starting stratum below 800, 800–999 or at least 1000. Compare

* Original general training. Reproduce E418 exactly.
* Fixed mix, primary. Include eligible supplements and multiply each
  example's weight by G/A in its starting stratum.
* Expanded. Include supplements with unchanged example weights.
* Reweighted. Use only general examples, multiplied by A/G.

Use E428's paired comparisons and gates. Primary is fixed mix timed
switch versus original timed switch. Report plain alongside timed.
Report raw and displayed absolute error reductions versus original,
B and R, paired 95% display limits from 5,000 fixed-mix player draws
versus original and expanded versus reweighted, switches added and
withdrawn, and individual gains and losses. Separate new and avoided
cuts when R already displayed at or below target. Preserve all E428
conditions for promising results and advancement, including positive
lower limits for both beginner comparisons, protection of both
intermediate means, half of H's beginner gains over B, no further or
tie cuts from B or R and 100 players per band. Report insufficient
support separately. This diagnostic cannot authorize promotion.

## Reproduction

~~~powershell
$d = 'research/experiments/E429-switch-examples'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision <registration-commit>
~~~

Two independent clean exports. One logical CPU, 6 GiB Node heap,
estimated 2–5 minutes each with a 45 minute limit and 12 MiB output
per run. Restart from the frozen revision after interruption. Set
E429_CACHE and E429_SUPPLEMENT to identical E410 and E428 clock
caches if relocated. No production changes.
