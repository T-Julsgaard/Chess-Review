# D002: fresh traceable prefix cohort

Acquisition/verification: [E007 result](../../experiments/E007-fresh-evidence/RESULT.md).
Admitted under the shared guard. 900 player-disjoint standard blitz games from
approved CC0 June/July/August2026 archive prefixes:450 train,150 development
validation,300 reserved evaluation. 1,800 distinct lowercase identities; no D001
game/player overlap. No new source or license is assumed.

Archive-prefix sampling is a restricted convenience population. Eligibility,
complete raw-to-normalized lineage and fresh scientific confirmation are separate
requirements. E008 fitted development curves; F006 records its limited gain.
No promotion has been made on this data.
Numeric recorded ratings are retained, but provisional status is unavailable;
do not describe this as established strength or a nonprovisional-only cohort.

2026-10-15 E271 reuse: train/validation only, 600 games; full-history legal-choice
and player-component census using E008's exact SF19 20k observations. No rating
or outcome target analysis, fitting, searches, acquisitions, human labels or test
target use. Initial census exceeded its CPU budget; amended equivalent legal
traversal completes. Main/repeat reports match; independent normalization-side,
cost and lineage verification is registered separately. Cached vectors cover
only one decision per game, insufficient for the registered game-level rating
study. Historical time/storage extrapolations do not establish current hardware
cost or representative population precision. Existing exposure is unchanged.

## Files and admission

[manifest.json](manifest.json) binds every artifact and dependency. Raw standard
frames are in `raw/`; [sources.json](sources.json) retains exact export requests,
ranges, 12-byte leading metadata and compressed/decoded hashes. `games.json.gz`
contains full normalized histories and per-game raw PGN byte locators;
[exclusions.json](exclusions.json) binds the excluded D001 identities. Selection
and split algorithms are frozen in `research/fresh-format.mjs` by manifest hash.
[run.json](run.json) records exact acquisition/transform revision and environment.

```sh
npm run research:preflight -- D001 D002 --purpose inspect
node research/experiments/E007-fresh-evidence/code/verify.mjs --out research/runs/E007/replay
```

Both IDs are required because admission verifies the D001 exclusion inputs.
Use `readJson()` for normalized/structured records and `readFrame()` for raw
decoded frames after opening the guard. The frozen pipeline is rebuilt on
admission; arbitrary file copies cannot establish eligible origins.

E011 activates the 300 reserved games for one frozen scalar CP outcome-curve
confirmation and a paired20k/80k root-search panel. Its committed protocol,
code and curve freeze precede searches. No choice model is included. Their
`test` role remains; after the assessment this cohort cannot provide fresh
confirmation for revised candidates. Before activation only structural parsing
and identity audit occurred. Append exposure below; renaming cannot undo it.

## Exposure ledger

| Date / record | Use | Restriction |
| --- | --- | --- |
| 2026-10-05 E007 registration | Source metadata/terms only | No new game acquired or model evaluated yet. |
| 2026-10-05 E007 complete | Raw retrieval, structural normalization, selection/identity/metadata audit and clean offline reconstruction | All labels parsed structurally; no engine/model evaluation, outcome summaries or manual case inspection. Reserved evaluation not activated. Provisional-status limitation retained. |
| 2026-10-05 E008 registration | 450 train /150 development validation games | SF19 outcome/legal-choice collection and frozen two-candidate screen;300 reserved games excluded from searches/fits. Results not inspected yet. |
| 2026-10-05 E008 development evaluation | 450 train fits /150 development metrics and shortlist | Fixed two-candidate screen: CP passes, WDL fails; development consumed.300 reserved games still excluded. No confirmation/adoption. |
| 2026-10-05 E009 collection |30 train /15 development games, score-blind hash selection | Reuse E00820k cache, collect80k operational stability reference; no human truth or additional candidate tuning. Reserved300 excluded. |
| 2026-10-05 E010 cached assessment | Same45 development games; exact E008/E009 queries | No new searches/fits or reserved access. Frozen CP choice-vector stability fails; focal root tolerance passes. |
| 2026-10-05 E011 activation |300 reserved `test` games, predeclared outcome roots at20k/80k | Plan52c0507 and codea7a7cad committed before activation; curve-only model is registered in manifest before collection. No refit, choice queries, interim target metrics or promotion. Complete raw evidence must be registered and committed before a single frozen assessment. |
| 2026-10-05 E011 first frozen assessment |300 test games,1,881 retained CP roots; paired game metrics at both budgets | Rawca423dd precedes scoring. Joint confirmation fails:20k practical gain, both fixed-comparator intervals and90% root-stability rate. No refit/search/choice assessment. Verification pending. This cohort is consumed; revised candidates/new rating or choice recipes need fresh confirmation evidence. |
| 2026-10-05 E011 verification | Exact, independent-equation and external clean replay of the saved first assessment | All numerical checks pass without new searches/fits or new candidate selection. Scientific joint gates remain failed; no confirmation or promotion. Test consumption remains in force. |
| 2026-10-05 E014 activation | All 45 E009 development focal cases (30 train / 15 validation), exact E008 20k and E009 80k queries | Plan de22e91 freezes one restricted-chosen-move candidate. Prior 600-game observation validator is reused for input binding; only the fixed 45 games enter new consistency metrics. No reserved predictions/target comparisons, outcome/rating fitting, human labels or new searches. |
| 2026-10-05 E014 first assessment | Same 45 fixed SF19 development games, both cached budgets | Code/freeze 4a89e30 precedes one assessment. Numerical consistency gains meet both gates at both budgets, but 38/45 stable misses the joint guard. Full coverage retained; verification pending. No reserved target evaluation or new searches/fits/human labels. |
| 2026-10-05 E014 verification | Exact/independent equations and external clean replay, dataset-local retained reports | All 85 games / 170 budget comparisons verify jointly. First archive source-byte mismatch retained; exact mixed-EOL checkout reconstruction proves representation-only changes. Fresh clean archive passes; no new searches/fits/human labels or reserved target use. Joint operational gates remain failed. |
| 2026-10-05 E015 activation | All 600 E008 focal choices (450 train / 150 exposed development) plus fixed 45 E009 budget pairs | Plan 9925e26 freezes monotone rating-conditioned temperature, exact global/uniform comparators, five 90-game training folds and held-development gates. Recorded rating is choice context, not the target. Register/commit source/code/folds before twelve fits; no reserved targets, new searches or human labels. |
| 2026-10-05 E015 fitting | Final 450-game train pair plus five 360-game training-only pairs | Code/freeze 1b63e37 precedes twelve converged prescribed fits. Objective/KKT checks use fitting rows only; raw utility/source validation covers all declared inputs. No upper-cap optimum, rating clipping, candidate development/OOF performance assessment, new searches or human labels. Models are registered/committed before evaluation. |
| 2026-10-05 E015 first performance assessment | Frozen 450 cross-fit / 150 development choices and 45 budget pairs | Trained models 6e32fdc precede the one look. Development gain .001149 nats misses .02 and interval includes zero; other coverage/numerical/subgroup guards pass with sparse groups unresolved. Candidate mean vector drift increases. No reserved target evaluation, new fits/searches or human labels; independent/clean verification pending. |
| 2026-10-05 E015 verification | Exact refit/report/predictions, independent raw-score equations and clean archive | Twelve models reproduce; 600 vectors, five folds, twelve optimality checks, 45 budget pairs and 40,000 bootstrap replicates verify. Source representations recorded before fitting bind archive equivalence. Initial twelve fits plus deterministic verification refits are reproduction only; no new candidate trials/searches/human labels/reserved targets. Primary gates remain failed. |
| 2026-10-05 E016 activation | All 600 E008 focal choices (450 train / 150 exposed validation), fixed 45 E009 budget pairs | Plan 5aa7e82 freezes one linear CP utility, sigmoid/global and uniform comparators, mate/cap handling, reused label-independent E015 folds, primary gates and calibration/stability diagnostics. Guarded sources and exact source representations are bound before twelve scalar fits. No reserved target assessment, new searches or human labels; no recorded-rating model input. |
| 2026-10-05 E016 fitting | Final 450 training choices and five 360-game training folds | Source/cohort freeze 396566b precedes twelve converged scalar fits. Independent train-only objectives and derivatives pass; no active upper cap. Models are retained before any omitted-fold/development performance comparison. No new searches, human labels or consumed test targets. |
| 2026-10-05 E016 first performance assessment | Frozen 450 cross-fit / 150 validation choices, 45 budget pairs | Models 24d724c precede the single look. Linear CP choice utility loses .366494 nats against sigmoid on development (97.5% interval wholly below zero), fails cross-fit/subgroup gates, but beats uniform and has lower vector drift. Independent/clean verification pending; no refit/new searches/human labels/consumed test targets. |
| 2026-10-05 E016 verification | Exact refits/report/vectors, independent raw-score/calibration equations and external archive | Twelve fits, 600 choice vectors, 45 budget pairs and 40,000 bootstrap replicates verify in checkout and archive 1d381837aba976aa83c69faa96927da68f73dcb0. All negative gates and descriptive calibration failures remain. Verification refits reproduce the fixed candidate; no new trials, searches, human labels or consumed test targets. |
| 2026-10-05 E017 activation | All 600 E008 focal choices (450 train / 150 exposed validation), fixed 45 E009 budget pairs | Plan 7c56836 freezes one signed-log CP utility, fixed sign-only mates, global/uniform comparators, E015 folds, primary gates and additional any-mate-alternative subgroup guard. Guarded raw queries/cohort/source representations precede twelve scalar fits. No recorded-rating model input, consumed test target assessment, new searches or human labels. |
| 2026-10-05 E017 fitting | Final 450 training choices plus five 360-game training-only pairs | Freeze ffa1396 precedes twelve converged scalar fits with independent objectives/derivatives and no upper cap. Models retained/committed before omitted-fold/development performance. No new searches, human labels or consumed test targets; rating is a subgroup label only. |
| 2026-10-05 E017 first performance assessment | Fixed 450 omitted-fold / 150 exposed validation choices and 45 budget pairs | Models e1a2d56 precede the one look. Signed-log gain .012107 nats misses .02 and interval includes zero; cross-fit/subgroup guards fail and mean TV reduction is unresolved. No rescue fit, new searches, human labels or consumed test targets. Independent/clean verification pending. |
| 2026-10-05 E017 verification | Exact refits/reports/vectors, independent raw-log/fit/mate-group equations and external archive | Twelve models, 600 vectors, 45 budget pairs and 40,000 replicates verify in checkout and archive 13c4d9f978df24bfca1adcd93befa90e8869ac63. Mate groups retain opposite split signs (43 cross-fit / 20 sparse development); failures and calibration limits remain. Deterministic verification refits are reproduction only; no new trials/searches/human labels/consumed test targets. |
| 2026-10-05 E018 activation | All 600 E008 focal choices (450 train / 150 exposed validation), fixed 45 E009 budget pairs | Plan b1cf36d freezes global/twice-temperature/uniform components, sequential train-only temperature then convex weight fitting, simplex constraints, E015 folds and all guards. Source/cohort/code freeze and fitted-model commits precede the one omitted-fold/development assessment. No recorded-rating model input, new searches, human labels or consumed test targets. |
| 2026-10-05 E018 fitting | Final 450-training-game pair plus five 360-game training-only pairs | Freeze f17a935 precedes six scalar temperature and six conditional convex weight fits. Independent objectives/derivatives/simplex KKT pass; no active constraint or temperature cap. Models committed before any omitted-fold/development performance look; no new searches/human labels/consumed test targets. |

| 2026-10-05 E018 first performance assessment | Frozen 450 cross-fit / 150 exposed-development choices and 45 budget pairs | Models ce8aeb5 precede the single look. Practical gain .052790 passes but comparator interval crosses zero; other primary/numerical/eligible subgroup guards pass. Mean budget drift worsens. No reserved targets, new searches or labels. |

| 2026-10-05 E018 verification | Exact refits/reports/vectors, independent mixture/optimality equations and external archive | Twelve fits, 600 vectors, 45 pairs and 40,000 bootstrap replicates verify in checkout and archive fce42257a13bff5e60d29d82d9ccccf7e4b3d9f9. Acceptance remains failed; stop this exact recipe. Verification refits reproduce fixed models, not new trials. No new searches, human labels or consumed test targets. |

| 2026-10-05 E019 activation | Retained E018 600-choice predictions, report and verification only | Plan 326ef9c fixes exploratory variation/tail and normal-reference precision calculations; no refit, model assessment, new games, searches, labels or consumed test targets. Existing E018 inference remains unchanged. |

| 2026-10-05 E019 diagnostics | Existing E018 paired losses, all 450 cross-fit / 150 development choices | One fixed exploratory variance/tail and normal-reference precision grid; no model fitting or reassessment. Two independent variance algorithms and saved report means agree. No new games, searches, labels or consumed test targets. |

| 2026-10-05 E019 verification | Fixed retained E018 losses and diagnostic report | Exact calculations, separate variance/tail/grid audit and external archive 8492aeaf39a6c8946c3905ea895fda23aa2734b8 reproduce for all 600 choices. No new trials, fitting, searches, labels or test targets; planning approximations do not change E018 inference. |
| 2026-10-15 E273 input freeze | Fixed E009 45 focal SF19 choices: 30 train / 15 exposed validation, exact E008 20k and E009 80k raw scores | Plan 30eb9c3 and code 7af1e42 precede frozen raw-score reconstruction. Original losses, histories, legal lists, keys and configurations match. No new bands/performance look, fitting, searches, labels, rating/outcome analysis or test targets. Register inputs before the single fixed-radius abstention comparison. |
| 2026-10-15 E273 first evaluation | Same frozen 45 development budget pairs; low-budget-only margin .01 | Source/input commit a856b53 precedes one look. Withholds 12: six disagreements and six stable bands; coverage 33/45 fails .80 although declared policy gain and interval pass. No retuning, searches, fits, labels, rating/outcome analysis or test targets. Exact/independent replay pending; operational bands only, no human-validity claim. |
| 2026-10-15 E273 verification | Exact fixed report/decision reproduction and original raw-score input reconstruction | Code/input/report hashes match; independent90 score equations,45 margin decisions,25 confusion cells, subgroup/cost counts and20,000 BigInt bootstrap replicates pass. Main/repeat bytes match; coverage remains failed. No new trials, searches, fits, labels or test targets; no clean-checkout/human-validity claim. |
| 2026-10-15 E274 selection freeze | Two hash-selected train games, ten spread nonforced decisions per color:40 vectors | Plan303458f/code9799dbe precede collection. 1,288 unique20k queries, three exact cached matches,1,285 missing. E008 plus compatible E011 raw-root inventory; no E011 game labels/ratings analyzed. No new searches or target evaluation yet. Hard smoke/time/query stops are fixed before collection; no rating fit. |
| 2026-10-15 E274 schema rejection | Initial selection-v1/freeze metadata only; no engine child or searches | Collection at44a1404 stops in unchanged origin guard: games[].id missing. Original bytes/registration hashes preserved in explicit withdrawal record; invalid derivatives removed from admitted map and never used. Regenerate versioned selection from original guarded parents with unchanged algorithm/budgets/gates. Added direct admission test; no policy weakening or target use. |
| 2026-10-15 E274 v2 selection | Same two train games/40 vectors regenerated from original admitted parents | Corrected metadata source33218d5 and independent admission test;1,288 keys/three reused/1,285 missing unchanged. Original rejected v1 remains withdrawn with metadata. Register v2 before first engine measurement; no target use or changed science gates. |
| 2026-10-15 E274 raw collection | Frozen two-game/40-vector selection; exact SF19 20k policy | Admitted source dc8e1e5 completes1,285 new queries/1,287 requests in132.073seconds; two exact recoveries, no integrity/engine errors. Smoke32 projects95.419seconds and passes480s limit. Raw183,619compressed bytes registered before vector/cost analysis. No fits, human labels, ratings/outcomes or new test targets. Original admission-schema failure remains preserved. |
| 2026-10-15 E274 first offline assessment | Same registered two-game/40-vector raw observations; no new searches | Report source eb2fd6a passes40-vector collection and separate34/40 variation screen. Caller mean98.8345ms versus returned73.6582ms; historical missing-query reference projects32.077h, with input-mix/hardware limits. Six negative root residuals retained. No rating prediction, fit, human labels or test-target use. Exact/independent replay pending. |
| 2026-10-15 E274 verification | Fixed retained pilot observations and first report; zero new searches | Exact selection/report/offline repeat and independent40 public-API legal vectors,1,288 query keys,1,285 new records/PVs,40 WDL/CP ranges and timing/request arithmetic pass. Feasibility/variation gates remain passed; no rating validity or clean repository replay claim. Metadata failure/withdrawal preserved; no changed targets or candidate trials. |
| 2026-10-15 E275 input freeze | Existing450 train/150 exposed validation games;3,640 nonmate roots,54 original exclusions;45 E009 stability roots | Plan df50362/code d424fca precede new categorical prediction fits. Five90-game train folds and1200 disjoint identities verified. Original observed outcomes decoded W/D/L; no ratings/IDs as predictors, no E011 targets, searches or fresh confirmation. Freeze inputs before18 numerical fits/six constant controls; no new performance look yet. |
| 2026-10-16 E275 training fits | Final450-game training set plus five360-game omitted-fold training sets | Input commit3985423 follows a resolved permission-review deadline; no duplicate fit. Source3453ec6 preserves frozen scientific code and adds UTC execution provenance. All18 numerical fits/six constants complete, candidate fits interior; no held-out performance look, searches, annotations, reserved targets or model choices changed. Register/commit models before evaluation. |
| 2026-10-16 E275 first evaluation | Same450 cross-fit/150 development games;45 fixed stability roots | Model commit1536bc0 precedes one fixed comparison. Development gains .026352/.274490/.012558 nats versus CP/temperature/constant; CP and constant intervals cross zero, cross-fit guard fails. Other declared guards pass. Full prediction vectors/report registered before verification; no rescue trials, searches, annotations, new test targets or production promotion. |
| 2026-10-16 E275 verification | Same frozen inputs/models and first report; zero new searches or targets | Source c208a8d: exact raw-input reconstruction/refits/report/predictions/offline repeat and independent18-fit KKT,6 constants,3,640 human targets,18,200 outcome vectors,450 stability vectors,120,000 bootstrap replicates and all metrics/gates pass. Joint scientific screen still fails; six validation draws constrain calibration claims. No clean-checkout or fresh confirmation claim, retuning or promotion. |
| 2026-12-29 E281 | D002 raw frames supplied a disjoint second sample, excluding every D001 and D002 game and player. Reused matching search keys and checked E008 full legal choices across 600 development games. | No new evaluation on D002 reserved targets. D003 roles and exposure are separate. |
