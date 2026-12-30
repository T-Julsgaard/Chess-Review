# Chess Review research

Improve how Chess Review measures move quality, game accuracy and rating
performance, and how it explains moves. Success means useful, independently
assessed improvements over our own frozen baseline. Matching Chess.com or
Lichess scores is not an objective or an acceptance criterion.

This is a maintained research workspace, separate from the active methodology
in [`tools/calibration/`](../tools/calibration/README.md), the runtime in `lib/`
and `analysis.js`, and the bundled model in `data/calibration.json`. Research
results do not become extension behavior automatically.

Current routing is in [INDEX.md](INDEX.md). The user-requested
[paired accuracy study](experiments/E281-paired-accuracy/RESULT.md)
retains the current scoring on both engines. Rating research continues below.
[E280's registered timing run](experiments/E280-timestamped-progress-pilot/RESULT.md)
remains deferred. [P009](promotions/P009-brilliant-evidence-coherence.md) records
the separately authorized annotation-evidence implementation. The historical
numerical decisions remain in [NUMERICAL-REVIEW.md](NUMERICAL-REVIEW.md).
No replacement accuracy or rating model has been promoted.

## Rating research

Start with the [active engine and scoring guide](../tools/calibration/PUBLIC_METHOD.md#following-a-rating-through-the-extension).
Stockfish supplies position evaluations. The extension separately computes
move quality, a comparison with peers or a prediction of recorded rating.
The [fallback record](promotions/P012-rating-fallback.md) explains what
happens when a peer comparison lacks support.

Current priority is **players below 2500**, especially below 1800.
[Compare the current and proposed ratings](experiments/E307-rating-details/review.html)
and see the [release questions](RATING-REVIEW.md). The same synthetic
3200 game produced 3150 on Stockfish 18 and 2600 on Stockfish 19.
[E306](experiments/E306-match-rate/RESULT.md) found that match rate
alone ordered games less reliably than Moves only. The revised
[prototype](experiments/E307-rating-details/RESULT.md) puts agreement
in details. It runs offline from the saved file. No release changes.

[E308](experiments/E308-protected-corrections/RESULT.md) rejected
automatic cuts even under a conservative rule. [E309](experiments/E309-depth-context/RESULT.md)
verified that the SF19 late-game warning does not transfer to
SF18's default depth-based comparison.

[Independent under-800 confirmation](experiments/E304-under-800/RESULT.md)
found a median 300-point rise in 120 qualifying SF19 peer
estimates. [F048](findings/F048-under-800.md) records the limits.

[Independent single-game test](experiments/E303-beginner-evidence/RESULT.md)
on 3,660 players. [F047](findings/F047-beginner-evidence.md)
explains why lower average error cannot justify a replacement.

[Real-game audit](experiments/E302-zero-opportunity/RESULT.md)
found large SF19 contextual increases after a decisive drop.
Moves only often moved down on those same games.

[Inspect the local rating concept](experiments/E301-short-reviews/report.html).
[E301](experiments/E301-short-reviews/RESULT.md) traces how an early
mistake produced an above-account estimate without a recovery.

[Browser audit](experiments/E300-browser-ratings/RESULT.md) traces
the 2600 cross-engine example, automatic fallback, method changes
and measured timing. [F044](findings/F044-browser-ratings.md)
records a misleading weak-game estimate.

[Independent test](experiments/E299-independent-ranks/RESULT.md)
on 1,720 fresh players. No ranking change passed both engines.
[F043](findings/F043-independent-ranks.md) separates the three-game
strength improvement from the remaining beginner errors.

[Compare game scores and playing strength](experiments/E298-performance-loss/report.html).
[E298](experiments/E298-performance-loss/RESULT.md) improved tactical
separation for Moves only. With rating failed the under-800 safeguard.
[F042](findings/F042-performance-loss.md) records increased engine
disagreement. Development evidence only. No release change.

[E297](experiments/E297-longer-history/RESULT.md) compared three
and six games in 2,215 player histories. General error improved.
Beginner coverage remained insufficient. [F041](findings/F041-longer-history.md)
records why we still reject automatic cuts.

[E296](experiments/E296-protect-strength/RESULT.md) checked both
methods on 380 fresh players. The guard blocked every harmful cut
and every helpful one. [Compare samples and engines](experiments/E296-protect-strength/report.html)
or read the [local review guide](experiments/E296-protect-strength/review.md).
No human judgments or production changes.

[E295](experiments/E295-recovery/RESULT.md) followed 345 new players,
120 chosen without rating quotas. The three-game correction improved
below-800 estimates while raising general error. [Compare both
methods and engines](experiments/E295-recovery/report.html), including
what happened after a comeback or a missed mate. No release change.

[E294](experiments/E294-decisive-mistakes/RESULT.md) expanded repeat
coverage to 59 starters below 800. Both methods showed large score
rebounds after sustained early losses. [Compare the two weightings
and estimated strength](experiments/E294-decisive-mistakes/report.html).
Three-game corrections helped beginners while increasing error at
1000–1399. No change is ready for production.

[E293](experiments/E293-strength-performance/RESULT.md) followed 243
players over three games each. Recorded rating spanned 49 points on
average while estimated strength spanned 334–338. The [offline
preview](experiments/E293-strength-performance/preview.html) separates
this game's evidence from playing strength. Neither performance method
cleared the new tactical check. Only three players started below 800.

[E292](experiments/E292-peer-confirmation/RESULT.md) found a small
average benefit from comparing games of similar length and decision
complexity on 500 new players. SF18 missed the 1% target and SF19
missed a below-800 frequency check. No candidate is approved.
[E291](experiments/E291-error-direction/RESULT.md) found little
safe moves-only improvement and measured [scoring costs](experiments/E291-error-direction/RESULT.md#pc-cost).

[E290](experiments/E290-beginner-peers/RESULT.md) grew the beginner
peer reference from 364 to 924. The peers were closer but the
accuracy gain remains uncertain. No moves-only setting passed
intermediate safeguards. See the [development tradeoffs](experiments/E290-beginner-peers/tradeoffs.svg).
[E289](experiments/E289-beginner-validation/RESULT.md) reduced beginner
overestimation with more training games but exceeded error limits
for ordinary and intermediate players. Neither closer peers nor the
independent tactical comparisons cleared their tests. The
[blind review demo](experiments/E289-beginner-validation/demo.html)
uses synthetic examples. Human judgments remain pending.

[Explore two games by the same player](experiments/E288-performance-tails/report.html)
by opening the standalone report locally. Select a method and rating
band to compare both extremes. The [paired study](experiments/E288-performance-tails/RESULT.md)
found a large improvement in performance separation for Moves only
and little change with a rating. [F032](findings/F032-performance-tails.md)
explains why this cannot establish a game's Elo.

| Question | Evidence | What remains |
|---|---|---|
| Should a missed mate always lower a game rating? | [F039](findings/F039-recovery.md) found 132 of 144 still left a forced follow-up or a clear win by both engines. | Distinguish a slower finish from a lost opportunity and validate against independent judgments. |
| How can we avoid lowering an already-low estimate? | [F040](findings/F040-protected-history.md) found the guard blocked all cuts, including 184 helpful ones per build. | Keep known ratings separate and test more history on fresh development players. |
| Can later decisions hide a costly error? | [F038](findings/F038-decisive-mistakes.md) found smaller rebounds with reduced weight, but missed tactical safeguards. | Check sustained losses separately from genuine recoveries. |
| Does matching game conditions improve beginner comparisons? | [F036](findings/F036-peer-confirmation.md) found a 1.11% and 0.95% gain over E290 on fresh players. | Explain the low bottom-fifth rate below 800 and check unusual short games independently. |
| What does one game tell us about strength? | [F037](findings/F037-strength-performance.md) found large swings and persistent beginner bias even after averaging. | Check repeat beginners in fresh months and independently review exceptional games. |
| Can we reduce beginner bias safely? | [E290](findings/F034-beginner-peers.md) found that pooled intermediate gains hid losses at 1000–1399. Peer tail balance worsened at 800–999. | Protect each band and test the effect of opponent mix on fresh accounts. |
| Does comparing with peers help? | [E282](experiments/E282-rating-models/RESULT.md) improved predicted quality distributions. The adjusted rating failed the later-game test. | Validate the meaning of the comparison separately from any rating adjustment. |
| Do estimates survive absent clocks and sparse peers? | [E283](experiments/E283-performance-review/RESULT.md) bounded the clock effect and prototyped separate views. | Test actual missing clocks, short games and whether people understand each view. |
| Can we better predict high ratings? | [E284](experiments/E284-high-ratings/RESULT.md) reduced 2200+ error across both engines. For 2500+ players, estimates still averaged about 446 points low with clocks. | Keep elite cases as regression checks. Prioritize beginner bias, ordinary players and coverage below 2500. |
| Can a loss be the better game? | [E288](experiments/E288-performance-tails/RESULT.md) found the proposed Moves only rank more often credited the losing performance when the other engine also favored it. | Seek blinded assessments of strong losses, weak wins and draws. |
| Does the method hold up without Stockfish as judge? | [E289](findings/F033-beginner-validation.md) held game result fixed. No ordering gain cleared the legal-move test. | [Independent review protocol](experiments/E289-beginner-validation/human.md) prepared. Validate extreme flags separately from ordering. |
| Does the review recognize excellent play? | [E285](experiments/E285-engine-performance/RESULT.md) found a 550–600 point median drop when switching the reviewing engine. [E286](experiments/E286-deeper-review/RESULT.md) recovered five descriptions with deeper checks, below target. | Test comprehension of direct move evidence and compare with independent judgments of performances. |
| Which moves can explain the review? | [E287](experiments/E287-decision-evidence/RESULT.md) found more disagreement when small losses and ties counted alongside first choices. It also confirmed lower strength prediction errors for 81 new players at 2200–2499, with large remaining bias. | Examine a specific loss and [test how players interpret it](experiments/E287-decision-evidence/comprehension.md). |

[Explore the same position with both engines](experiments/E287-decision-evidence/preview.html)
by opening the file locally alongside its adjacent script. The example
games are synthetic. Switch reviewers, step through a line or jump to
the largest measured loss. The [finding](findings/F031-decision-evidence.md)
explains why the rank of that move can change.

[Switch engines in the offline comparison](experiments/E286-deeper-review/comparison.html)
by opening the HTML file from a local checkout. The page uses aggregate
results only. It does not change the extension.

For strength prediction, compare absolute error with the shipped and
previous methods on identical, player-disjoint games. Check bias, large
errors and uncertainty by rating band. A prediction close to the account
rating can score well here even after an unusually strong game. For game
performance, check whether better choices receive credit on the same
positions and report when engines disagree. Keep synthetic checks and
human validation separate. The [research protocol](PROTOCOL.md) describes
the evidence required before a release decision.

## Start here

1. Read [INDEX.md](INDEX.md) for current state, prior findings and the next task.
2. Follow [DATA_POLICY.md](DATA_POLICY.md) and run the data eligibility preflight
   before starting/resuming a goal or using any games or derived data.
3. Read [BASELINE.md](BASELINE.md) when comparing with the extension.
4. Read [PROTOCOL.md](PROTOCOL.md) before designing or assessing an experiment.
5. Open only the relevant experiment, dataset or finding after that.

| Location | Purpose |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Scoped instructions for efficient, resumable research. |
| [concepts/](concepts/README.md) | Frozen catalog review plus approved scheduling and build-first policies; canonical evidence stays in experiment trackers. |
| [INDEX.md](INDEX.md) | Compact experiment register, decisions and backlog. |
| [BASELINE.md](BASELINE.md) | Pinned starting implementation and known evidence limits. |
| [PROTOCOL.md](PROTOCOL.md) | Measurement, validation and promotion requirements. |
| [DATA_POLICY.md](DATA_POLICY.md) | Mandatory public-data eligibility, verifiable lineage and run checks. |
| [MEASUREMENT.md](MEASUREMENT.md) | Output definitions, development gates and research sources. |
| [experiments/](experiments/README.md) | One folder per experiment: plan, code, retained evidence and result. |
| [datasets/](datasets/README.md) | Dataset provenance, split ownership and reuse records. |
| [findings/](findings/README.md) | Durable positive, negative and inconclusive conclusions. |
| [promotions/](promotions/README.md) | Implementation decisions and exact adoption scope. |
| [templates/](templates/experiment.md) | Experiment, finding and promotion record templates. |
| `runs/` | Ignored bulk downloads, engine caches and intermediate outputs. |

Retain small, sufficient evidence in Git. For large evidence, retain a manifest
with hashes, acquisition/rebuild instructions and an accessible immutable
location; a local ignored path alone does not make a result reproducible.
Research is available in the Git repository. The current packaging allowlist
excludes `research/` from extension ZIPs and release source snapshots; those
snapshots retain the active calibration instead.

## Workflow commands

- `npm run research:status` reports the latest completed coach study, checking
  tracker counts and occurrence IDs against the original list. Add `-- --json`
  for machine-readable metadata. It does not read games or evaluate a candidate.
- `npm run research:coach-tests -- E065` runs focused development tests; supply
  multiple experiment IDs when dependent studies are affected. Run the dataset
  eligibility preflight required by the study first; guarded tests still enforce
  their own access policy. Temporary contributor IDs such as `FRIEND-01` are
  supported too, and their tests participate in the later full coach suite.
- `npm run research:coach-tests` runs every available coach study's test files
  from E020 onward. This is the final cumulative coach regression, not a
  replacement for numerical research tests in `npm run test:research`.
- `npm run research:build-status` reports provisional code coverage separately
  from accepted mechanics and detects changed/missing build dependencies.
- `npm run research:backlog` groups remaining claims in approved queue order,
  distinguishing provisional implementations from code still to build. Both
  commands accept `-- --json` and load metadata/source bytes only, not games.

The user approved [implementation first, combined validation later](concepts/BUILD-FIRST.md)
on 2026-10-09. Generate remaining research code in larger compatible batches,
using focused positive/negative checks, affected dependencies and cheap pilots.
Code-ready batches are provisional; their full regression, exhaustive semantic
cross-checks and exact reproductions move to the later combined source freeze.
Reuse unchanged hash-bound observations while checking integration behavior.
Preserve original plans and record dated amendments for unfinished studies;
already-running frozen reproductions retain their fixed inputs and outputs.
Accepted evidence and tracker counts remain separate from build coverage.
Reuse the existing development and clean verification
checkouts under the safeguards in [AGENTS.md](AGENTS.md); do not accumulate new
branches or working clones. Source verification excludes local `research/runs/`
outputs and copies, checks maintained research/evidence, and rejects tracking
generated run files. Extension linting follows the packaging allowlist and
validates all shipped JSON directly; historical research archives and negative
fixtures stay outside that extension-specific check.
Reachable-history checks reject those generated paths.

## Evidence and open work

The latest accepted coach lineage ends at [E082](experiments/E082-rook-ending-facts/RESULT.md).
Use its [cumulative tracker](experiments/E082-rook-ending-facts/evidence/concept-status.md)
and `npm run research:status` for current accepted mechanics; provisional build
coverage is separate. [E270](experiments/E270-combined-validation/RESULT.md) retains
the combined regression and the ongoing independent semantic audit. Real-game
precision, broad strategic meanings and teaching usefulness remain open.

[Promotion decisions](promotions/README.md) record what is implemented in the
extension, including usable provisional observations. Implementation availability
does not advance research acceptance. The numerical calibration baseline is
[B000](BASELINE.md); production correctness fixes have their own promotion records.

[Findings](INDEX.md) retain the negative and inconclusive numerical outcomes,
consumed confirmation panels and pending blinded human reviews. Preserve those
records before proposing fresh experiments. The [maintenance review](../docs/RESEARCH-MAINTENANCE.md)
explains which apparent duplicates are required evidence and which decisions
remain open. Do not refresh frozen hashes or delete failed runs during cleanup.
