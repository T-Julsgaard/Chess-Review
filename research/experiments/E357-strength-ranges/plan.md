# E357 · Three-game strength ranges without moving B

2027-01-01. Development only, no deployment. [E317](../E317-beginner-intervals/RESULT.md) found that improving a point estimate did not make board-only ranges usable. Broad ranges rarely met its display limit. [E319](../E319-history-confidence/RESULT.md) issued zero confidence flags even at six games. [E347](../E347-safe-capacity/RESULT.md) found that partial point corrections could not meet all protections. Test a different question on three games with SF19 evidence. Does disagreement between separately fitted estimates locate uncertainty better than a calibrated range using B alone?

## Evidence

Follow [E347](../E347-safe-capacity/study.mjs). Only the D025 June development artifacts through E336's guarded train loader. Require D001 D002 train permission and receipt from the pinned E281 source, frozen E325 membership, evidence and E321/E325/E344 training records, replay pairs, collection, artifact and code locks. Check the original counts, ordering, weights and reconstructed E344 B/H/P control tables. Use only the 2,317 general calibration histories for this diagnostic. The other 10,445 June development histories do not enter the interval pools. No raw game content, new searches, acquisitions, future games, July or August evaluation rows.

B is the mean of three E315 direct forecasts. H is the E321 plain history forecast. P is the E344 persistence forecast **before** partial calibration. These forecasts were fitted without June calibration players. Their training histories and predictors can overlap. Do not use partial rules, the actual rating, account identity, weight, rating band or result when assigning a range. Preserve B exactly. Target y is the recorded pregame rating before game one. This measures retrospective agreement in an active close-match Lichess blitz sample. It cannot estimate a game performance, FIDE rating, future rating or the chance an account is a particular strength.

## Frozen comparison

Use the five E344 ordinal folds (SHA-256 seed 344) in E319's rotation. Each rotation evaluates fold f, calibrates on (f+1) mod 5 and learns shape on the remaining three. Every player receives one held-out pair of ranges. Inverse inclusion weights enter shape fitting and calibration on their respective folds only, and the final design-weighted reports. The evaluation fold's labels and weights never set predictions, even via fold assignment.

- Strong control: squared Euclidean distance in B / 300 alone. This allows different signed errors near either end of the rating scale.
- One candidate: add (H − B) / 150, (P − B) / 150 and the population standard deviation of the three direct predictions / 150. Fixed scales reflect E319's mean/spread distances. This checks joint extra information without attributing gains to a single field.
- Select 200 nearest shape players, breaking distance ties in original panel order. Compute the weighted 5th and 95th percentiles of y − B, taking the first value reaching the requested cumulative mass. Add both endpoints to the query's B, extending to include B when necessary.
- For each method independently, compute one signed offset from its calibration players. Score a pair [l,u] by max(l − y, y − u). Take the weighted 90th percentile with target mass 0.9 × (total + maximum individual weight), the equal-weight E317 rank convention generalized conservatively. Fail if unsupported. Subtract the offset from the lower endpoint, add it to the upper endpoint and extend to B again if needed. No clipping to data bounds or width constraints. Round endpoints outwards to 50 points. Show only when rounded width is at most 800. Even a withheld range enters the all-player checks.

## Interpretation and checks

Audit raw, rounded and displayed-only intervals. Include actual counts, both tails of misses, empirical coverage, widths and the 90% interval score: width plus 20 times distance outside the interval. Lower scores reward useful concentration and penalize broad or badly misplaced ranges. Report sampled Wilson intervals for observed coverage and separate design-weighted estimates with effective sample sizes. Wilson intervals describe the sampled mix only. Compare the paired raw score gain (control minus candidate), raw and rounded coverage change, displayed fraction change, width change and coverage on common displayed cases. Include a descriptive paired percentile interval for raw score gain using 5,000 within-starting-band player resamples, fixed stratum counts, E322 seed 322. Predictions remain fixed in these draws.

Check general, below 800, 800–999, 1000–1399, 1400–1799, 1800–1999 and 2000–2499. Also show the E317 combined 1800–2499 band, below 2000, and a hidden-beginner diagnostic (y below 1000 but B rounded to 50 is at least 1000). These groups overlap and true-band labels are audit-only. Do not use them to widen, route or suppress a range.

Separate E317's requirements: ≥100 actual displayed histories, ≥50% available, ≥85% raw and outward coverage overall and ≥85% among displayed cases, and mean outward width ≤800 across **all** attempts. Require both sample and design-weighted rate/width checks. Mark insufficient displayed support unresolved and retain all measurable failures. A band with fewer than 100 players cannot pass, including the 45 below 800. No passing claim by pooling other groups. Compare utility on raw interval score before rounding or abstention. A positive under-2000 paired mean gain with no score loss in either middle band is a descriptive signal only. Never change B or select a threshold or variant from outcomes.

All evidence is exposed June development data. Prior exploration, unequal sampling, overlapping fitted folds and conditioning on repeated games prevent distribution-free, independent confirmation or subgroup guarantees. The paired resampling omits refitting and adaptive study selection. No interval from this diagnostic is approved for the extension.

In `results.json`, `parts` records split sizes and offsets. For each group under `tables`, compare `control` and `candidate`. Under `sampled` and `weighted`, `raw` covers continuous ranges, `all` covers rounded attempts, and `displayed` contains only rounded ranges up to 800 points wide. The field `below` counts targets lower than the interval and `above` counts targets higher. Paired changes use design weights, candidate minus control except `rawScoreGain` where positive means improvement. Coverage among common displays is a diagnostic on a shared subset. A zero denominator gives a null rate. A singleton stratum suppresses paired interval endpoints.

## Reproduction

Freeze code and protocol before analysis. From the repository root, at one unchanged full revision, run both commands sequentially. The launcher restricts each process to one CPU, checks permission and runs synthetic tests and the study in separate clean exports. Use at most 6 GiB Node heap and 30 minutes per pass. Check the first 36 calibration inputs before proceeding. Expect compact aggregate output under 16 MiB per pass. Require equal results, receipts, input and code hashes. Retain only aggregates and provenance.

```powershell
$study = 'research/experiments/E357-strength-ranges'
$revision = git rev-parse HEAD
& "$study/replay.ps1" -Stage main -Revision $revision
& "$study/replay.ps1" -Stage replay -Revision $revision
```
