# E350 · Can Peers recover strong performances without adding false high flags?

Preregistered 2027-01-01. June development only. A previously reported aggregate discrepancy between strong and weak flags motivates this question. No July records, resampling, tuning, candidate selection or confirmation. No changes to the extension, engine budget, accuracy, strength model or labels.

## Evidence

Use E325 D025 June calibration triples only, general sample, inverse inclusion weights by first recorded rating. Use the existing E330 June fit (30,000 sides), E313 narrow fit, shipped calibration and frozen SF19 nodes19 evidence. Require the original receipts, replay, artifact, origin, role, mask, legal-move and repeated-history checks. Revalidate fit and calibration enrollment and disjointness. Never predict on fit or the August holdout. This is a reused development panel. A favorable signal needs a new, independent sample and blind human validation.

Use E324's fixed selection before filtering for support. Take the largest tactical-rate gap of at least five percentage points within each triple. Subsets use this same pair for equal results and for exceptional contrasts (cleaner zero adverse in at least 20 decisions, other game at least two adverse, gap at least ten points). No reselection. These are relative, rule-based tactical signals. Neither game is known to deserve a particular rating or to be exceptional in an absolute sense.

Require joint E330 support, including at least ten decisions, nonzero opportunity, and effective peer count at least 20 per reference, for both games at actual and fixed (first recorded) ratings. Show unsupported counts. Compare shipped, E313 fiveSoft, E330 fresh arithmetic and RMS, plus one asymmetric proposal. Independently reconstruct controls against contextualRating and check every displayed value and availability against E330.

## One frozen proposal

For RMS use unrounded softened score v, regularized percentile p, effective RMS peer count n and summed E313 five-percent opportunity weights m. Define S(x) = t²(3−2t) for t clipped to [0,1]. Add

    50 S((p−0.80)/0.20) S((m−20)/20) S((n−20)/80)

before display. No change at or below the 80th percentile or with at most 20 effective opportunities. The upper quintile is a fixed high-quality region. Requiring up to twice the cleaner-game evidence and five times minimum support for full effect limits extrapolation. These are design choices, not calibrated confidence estimates. Opportunity need not mean a difficult move. No use of rounding, flags, outcomes or pair labels to compute an estimate.

At fixed m and n this is monotone in v. Above p = .80 the softened logit has dp/dv = 2 ln(10) p(1−p) / 400. Since p(1−p) ≤ .16 and max S′ = 1.5, the total slope is at most 1.691 and the addition at most 50 points. This slope applies to the map after ranking. The empirical percentile itself has steps. Different games can have different evidence, so ordering can change. Require exact negative-side and short-game invariance for every supported observation.

## Measurements and screen

Show all eligible and jointly supported pairs, weighted support, effective sample size, ordering credit (ties half), ties and reversals. Measure continuous cleaner minus other game separation both in raw ratings and after subtracting each recorded rating. Independently for each ±200, ±300 (primary) and ±400 cutoff, tabulate counts and weighted rates for cleaner high, other high (wrong high), other low and cleaner low (wrong low). Use displayed values minus displayed account. Repeat using the first rating throughout the triple. Across all games monitor equal-to-account displays, raw and displayed lifts, and tail rates by 10–19, 20–39 and 40+ decisions. Report below 2000, general and the six E324 bands by first rating. Also count complete triples whose displayed estimates never vary.

Primary comparisons use actual accounts below 2000. For all and exceptional pairs report paired differences from RMS and E313, with E324 fixed-stratum player bootstrap intervals (5,000 draws, seed 324, central 95%). Net high is cleaner high minus wrong high. Keep the four directions separate even if net high looks favorable. Intervals are conditional, descriptive and unadjusted for multiplicity, excluding uncertainty from reference fitting.

- Resolve only with at least 500 supported pairs below 2000 (effective ≥300), 150 equal-result, 75 exceptional, 100 in each middle band (1000–1399 and 1400–1799), 100 supported games per length below 2000, weighted pair support ≥95% in screened cohorts and available primary intervals.
- In both account modes require cleaner high at +300 on exceptional pairs below 2000 strictly above RMS and at least E313. Require actual-account lower interval bound on net high gain versus RMS above zero. Allow at most 0.5 percentage point extra wrong high versus RMS on all and exceptional pairs below 2000. Negative flags must remain identical to RMS.
- Require no point decline versus RMS in ordering or raw separation for general, below 2000, each middle band, equal-result and exceptional pairs below 2000 under both modes. Prevent increases in equal-to-account displays or more than two percentage points extra +300 flags among games below 2000 overall, by length and in either middle band. These are conservative development tolerances. The extra thresholds are sensitivity checks only.
- Any miss fails the screen. Missing support or intervals leaves the question unresolved. A pass merits independent follow-up only. Do not select another threshold or retune here.

## Execution

Run the two stages in new exports of the same frozen commit. Require D001 and D002 train preflight, one CPU, no searches, pilot projected scoring below two hours and matching aggregate hashes. Keep receipts and outputs under ignored research/runs. Use historical enrollment archives for roster exclusions only. Report no individual games, identities or per-player predictions.

~~~powershell
$frozen = git rev-parse HEAD
$study = 'research/experiments/E350-peer-tails'
node --test --test-concurrency=1 "$study/*.test.mjs"
& "$study/replay.ps1" -Stage main -Revision $frozen
& "$study/replay.ps1" -Stage replay -Revision $frozen
~~~
