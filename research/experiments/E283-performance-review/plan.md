# E283 · Performance review, 2026-12-29

Research only, after [E282](../E282-rating-models/RESULT.md). No runtime
edits or automatic promotion. The original research branch and checkout
are absent as in E282. Keep commits path-scoped on local main. User work
in the extension is active and out of scope.

## Questions and gates

1. Can we remove the dependence on clock completeness while improving
   recorded-rating prediction over shipped moves-only scoring on both
   engines? Use E282 train for fitting, validation for fixed selection.
   Do not use prior test roles. Independently fit SF19 and SF18 at
   20,000 nodes. No new SF18 depth-based context fit or later-game claims.
   Score *all* eligible sides before display rules. Lower MAE is primary.
   Report RMSE, bias, within 200 and 90th absolute error. Compare published,
   same-data legacy refit, E282 frozen with clocks, E282 without clocks,
   and our candidate with actual, absent and interrupted timing. No rating,
   result, pool band, identities or opponent inputs to inference.
2. Prevent the cliff when peer support disappears. Keep single-game quality
   and recorded strength separate. A contextual request never falls back
   silently to another numeric scale. Return move evidence independent of
   peer availability. Hide unsupported comparisons and withhold a precise
   estimate for perfect, too short, uncompetitive, bot, unknown pool or
   out-of-domain examples. Treat exact top choices and equal evaluations
   alike for strength. Check behavior using authored fixtures. This is
   mechanical evidence only. No UX or human validity inference from them.
3. Build a reviewable interactive prototype for both modes with explicit
   support and evidence. Keep it outside packaging. Document open issues.

## D005 and raw protocol

Use the registered CC0 D002 frames via E282's pinned guarded cohort.
Reject all D001–D004 games and accounts including follow-ups and held-out
players. No bots by title. Same legal normalization and eligibility as D004.
In each month choose 100 disjoint pairs by E283 hash first, regardless of
rating or result. Then independently reserve up to 20 games with a side
rated 2200+ (prefer 2500+) and 20 with a side below 1000 from the
remainder. Never reuse either side. Stop if fewer than 300 ordinary
games. No new downloads. Only report eligibility counts before evaluation.
No outcome-conditioned choice. Do not mix the deliberately enriched sample
into the primary estimate. This remains a same-month blitz convenience
sample. Exclusion of repeat accounts affects generalization.

Collect both fixed-node protocols on all selected games. Reuse E282
harness, exact matched caches and reset/recovery rules. Bind all parents,
game digest, raw search and compression checks. Use 12 single-thread
engines maximum, game checkpoints, pilot first 12 games blind per engine,
stop above 60 min projected active work, 512 MiB or below 8 GiB free.
E282 worker timing projects ~8–12 minutes, ~10 MiB. Stop and record any
failures. Commit input manifests before scoring and keep test closed
until the evaluation code and fitted parameters are frozen.

## Candidate and decision

Two fixed Huber recipes with lambda 10, delta 250 on E282 rich inputs.
Replace exact top in predictive features with zero-loss equivalent choices
(CP and WDL agree, mate handled separately). Retain separate literal top
counts for explanations. Remove clock coverage as a predictor. Compare
ordinary training and 2x representation of training sides below 1000 or
at least 2200. Fit separate plain and timed versions. Missing or partial
clock data must yield the plain score exactly. On complete data bound
the timing correction by 100 points with tanh. Include clock rules as
before. Select per engine by minimum development MAE among variants
within 15 points of the better overall validation MAE, prioritizing lower
mean of low and high band MAEs among these. Lock before any D005 metrics.

Require on ordinary games for both full and masked inputs ≥25 points
MAE improvement over shipped, positive lower bounds (10,000 paired
game bootstrap resamples, 98.75% two-sided for four comparisons, seed
283), positive development gains and no missing predictions. At expected
paired SD 155 the ordinary SE is ~9. Require no loss >15 points vs shipped
on each adequately represented tail (≥40 different games in combined
ordinary and enriched sample for that band) or 10–14 decision group
(≥40 ordinary games). Report 2500+ separately as exploratory. A small or
empty cell stays unresolved. For timing safety require zero drift between
partial and absent, ≤100 points full vs absent, and no non-finite results.
Report unbounded raw predictions, display abstentions and coverage. No
claim on real clockless games from masking. Stop at this fixed experiment.
Clean replay required for any confirmation. Preserve failures and review
before any further search or production work.
