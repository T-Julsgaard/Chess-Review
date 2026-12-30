# Numerical research review checkpoints

Current status, 2026-12-30. [Rating research](README.md#rating-research)
has resumed at the user's request. E281 retained the published accuracy
models. E282–E284 evaluated both rating modes. E285 and E286 found
substantial [cross-engine sensitivity](findings/F030-engine-performance.md).
In [E287](experiments/E287-decision-evidence/RESULT.md) a broader move
count failed the ordinary and short-game checks. The strength candidate
reduced average error but still underestimated 2200–2499 players.
[E288](experiments/E288-performance-tails/RESULT.md) shifted priority
to players below 2500. Both Moves only performance ranks passed the
paired separation check. SF19 peers missed the required gain. Validate
against independent judgments and address novice bias separately.
[E289](experiments/E289-beginner-validation/RESULT.md) found significant
remaining tradeoffs for both methods. No performance gain cleared a
same-result tactical test. The [review pilot](experiments/E289-beginner-validation/human.md)
is prepared, with recruitment and independent ratings pending.
[E290](experiments/E290-beginner-peers/RESULT.md) rejected all new
moves-only settings and expanded the beginner database. Both builds
gave unchanged local ranks at 1000+ and closer peers below 800.
Distribution gains below 1000 were inconclusive. Keep separate
checks for 800–999 and 1000–1399 in future studies.
[E291](experiments/E291-error-direction/RESULT.md) found no material
protected moves-only gain. [E292](experiments/E292-peer-confirmation/RESULT.md)
confirmed a small average distribution gain for the common peer
setting, with one missed criterion per build. Keep production unchanged.
[E293](experiments/E293-strength-performance/RESULT.md) reproduced two
strength gains against a uniformly selected single game on 243 players.
The advantage over the first game alone remains uncertain. Neither
performance method cleared the tactical check. Keep game evidence and
recorded rating separate in [design review](experiments/E293-strength-performance/preview.html).
[E294](experiments/E294-decisive-mistakes/RESULT.md) reduced large
score rebounds in 687 fresh games. Neither performance method met
all tactical checks. A three-game correction reduced below-800
error by 79 and 72 points but raised 1000–1399 error by 10.2 and
6.0. Only SF18 passed the exploratory history screen. Keep both
changes in research. [F038](findings/F038-decisive-mistakes.md)
records the remaining tests and blind review status.
[E295](experiments/E295-recovery/RESULT.md) reproduced the sustained
loss effect on 1,035 fresh games and restored full weight to recovered
episodes. No performance interval excluded zero. The gradual three-game
correction cut below-800 error by 68–72 points while increasing general
error by 7 points. [F039](findings/F039-recovery.md) records limits
on missed-mate penalties and changes to strength estimation.
[E296](experiments/E296-protect-strength/RESULT.md) separated
600 calibration players and 380 test players. The safeguard
blocked every cut. The earlier rule lowered 70 / 74 estimates
already below target. Both performance methods failed the full
criteria. [F040](findings/F040-protected-history.md) records the
decision and [local review guide](experiments/E296-protect-strength/review.md).
[E297](experiments/E297-longer-history/RESULT.md) found lower
general error in six-game histories. Its 57 under-800 players
missed the 75-player requirement. [F041](findings/F041-longer-history.md)
records the protection failures and limits on strength claims.
[E298](experiments/E298-performance-loss/RESULT.md) reused the first
three games per player for performance research. Moves only met
both development checks but With rating failed below 800. The
[report](experiments/E298-performance-loss/report.html) and
[F042](findings/F042-performance-loss.md) record disagreement
between engines. Keep changes in research.
[E299](experiments/E299-independent-ranks/RESULT.md) independently
tested both variants on 5,160 games. Neither passed both builds.
[F043](findings/F043-independent-ranks.md) reports the remaining
beginner bias despite lower three-game strength errors.
[E300](experiments/E300-browser-ratings/RESULT.md) timed controlled
games on both engines and checked the visible rating in Chrome.
[F044](findings/F044-browser-ratings.md) documents the remaining
short-game risk. Independent judgments and candidate timing remain open.
[E301](experiments/E301-short-reviews/RESULT.md) reconstructed
the early queen loss. [F045](findings/F045-short-reviews.md)
records how the average improved despite zero further opportunity.
[E302](experiments/E302-zero-opportunity/RESULT.md) found the
same mechanism in development games. [F046](findings/F046-zero-opportunity.md)
records why the two methods need separate safeguards.
[E303](experiments/E303-beginner-evidence/RESULT.md) independently
confirmed the general SF19 effect. [F047](findings/F047-beginner-evidence.md)
records inconclusive beginner counts and rejected rating ranges.
[E304](experiments/E304-under-800/RESULT.md) separately resolved the
beginner sample limit. [F048](findings/F048-under-800.md) records
the evidence for a disclosure. No rating cut or model change.
[E305](experiments/E305-rating-preview/RESULT.md) exercised the
[proposed display](experiments/E305-rating-preview/review.html)
in isolated Chrome exports. [F049](findings/F049-rating-preview.md)
separates search cost from comprehension and accuracy.
[E306](experiments/E306-match-rate/RESULT.md) rejected treating
agreement as a grade. [E307](experiments/E307-rating-details/RESULT.md)
tested a more explicit disclosure on identical games with both
engines. [Review the proposal](RATING-REVIEW.md) before considering
a production change. [E308](experiments/E308-protected-corrections/RESULT.md)
failed to protect all already-low estimates. [E309](experiments/E309-depth-context/RESULT.md)
rejected extending the SF19 warning to SF18 at depth 16.
The [index](INDEX.md) tracks decisions. No change
to production scoring or monitoring is authorized by these studies.

Historical status, 2026-10-18: numerical research was paused and its usage-monitor
schedule is cancelled. [E280](experiments/E280-timestamped-progress-pilot/RESULT.md)
remains deferred; [P009](promotions/P009-brilliant-evidence-coherence.md) records
the separately authorized implementation. The conservation policy and next-action
notes below are historical checkpoints, not instructions to restart work or
recreate an automation. Use [INDEX.md](INDEX.md) for current routing.

Resumed 2026-10-15 by the user; updated2026-10-16. Research and experiments only; implementation
requires the user's later selection. Current baseline and frozen evidence remain.

## Usage conservation policy, user-requested2026-10-16

Before each numerical-research work block and before starting a costly stage,
read the account usage limits. Select the relevant Codex300-minute window from
rateLimitsByLimitId when available. usedPercent is consumption; remaining is
100 minus usedPercent. This policy concerns the five-hour window, not the weekly
window, purchased credits or rate-limit reset credits. Never spend a reset credit
or change billing/model settings to bypass this policy.

At10% remaining or less, save a resumable checkpoint and set conservation mode in
ignored scratch/numerical-research/usage-state.json, including check time, observed
remaining percentage, reset timestamp and next research action. Start no new
research, analysis, tests or engine jobs. Avoid polling loops and sleeping shell
processes. An hourly heartbeat attached to this chat checks usage once per hour.
While conserving, stay asleep until a verified reading reaches99% remaining or
more; partial replenishment and a passed reset timestamp alone are insufficient.
Unknown usage means defer work and retry at the next hourly check.

Use cooperative sleep with the existing goal active: no exposed tool resumes a
native paused goal. After entering sleep, ordinary automatic goal continuations
must make no tool calls and do no work; the documented no-tool continuation stop
prevents a busy loop. Only the scheduled hourly usage-check message (or explicit
user direction) checks again. At verified99–100% remaining, clear conservation
mode and continue the SAME research goal and saved next action. Respect a later
manual user pause/stop; do not resurrect a completed or cancelled goal.

The heartbeat stays quiet when nothing meaningful changes. Report entering sleep,
resuming, failures or required user action only. This is a checkpoint policy, not
a hard cap: a single work block or other chats can consume allowance between
checks. Small hourly checks themselves consume some allowance. Local scheduling
requires the computer awake and app running.

Each completed study must record: what improved, effect/denominators/uncertainty,
what failed, reproducibility status, validity limits, cost, and keep/reject/defer.
Then reflect on the next question instead of automatically sweeping parameters.
Before a large collection, compare its information value and cost with alternatives.
Before confirmation, freeze one candidate and obtain genuinely untouched evidence.
Before implementation, review the accumulated candidates with the user.

User priority update2026-10-16: investigate Brilliant complaints before the queued
CP-anchored draw design. Fifth checkpoint [F022](findings/F022-brilliant-reported-cases.md)
retains E276's different verdicts: Qg3 is a sound new-threat knight offer; Ke8
avoids mate but remains losing and should be ordinary Best. Current source agrees
across14 case/engine/budget rows and four full-app replays; an old rule reproduces
a bad Ke8 label with synthetic preceding-error context.58 searches, four cold
repeats, exact report replay, independent legality/exchange/mate audits,30 focused
checks and source verification pass. No new runtime fix or precision claim.
Original app/cache/full history remain unresolved. Next distinct question: can
current stored/streamed/variation paths bypass mover-relative soundness or stale-
score gates? Preserve both reported cases and legitimate defensive sacrifices.

Sixth checkpoint,2026-10-16: [F023](findings/F023-brilliant-secondary-evidence.md).
E277 reproduces a current unpaired secondary-source admission gap through native
UCI/variation replay with synthetic traffic. Selective C removes132 invalid-source
Brilliant labels, retaining76 observed positives and36 negative categories/grades;
blanket suppression loses52 observed positives. The registered screen still FAILS:
eight declared overlay positives are losing under BOTH arms due to absent child
preview evidence. Original gate/fixtures retained, no rescue. Exact/independent
replay,40 cache probes,65 focused checks and source verification pass. Keep C for
research, defer implementation; prospectively correct fixture routing with unchanged
candidate and census compatible authorized saved traffic for naturally emitted
states. Human precision and original screenshot cause remain unproved.

Seventh checkpoint,2026-10-16: [F024](findings/F024-brilliant-coherence-coverage.md).
E278 repairs only overlay fixture evidence; unchanged C/gates pass252 rows with
84 positives/132 abstentions/36 preserved negatives,168 other rows exact. Original
E277 failure remains. Guarded saved two-case traffic yields984 frames: all616
logical-progress secondary alternative inspections are incompatible, versus7/31
supported-top final inspections. Independent parser/fixture/scientific replay and
four exposed-case checks pass; no fresh searches. Keep C's source contract but
defer implementation because provisional coverage can suffer. Next distinct
question: can coherent MultiPV iteration emission improve eligibility/freshness
without changing scores or weakening evidence? Replay saved traffic first; human
precision, UI timing and original report cause remain open.

Eighth checkpoint,2026-10-16: [F025](findings/F025-coherent-progress-producer.md).
E279's fresh-group producer passes fixed gates:618 eligible secondary inspections,
24/24 MultiPV streams served,18 at deepest depth/six within1, all30 single-PV latest
and54 completed results unchanged. Q ties the observed corpus; only the authored
same-depth causal counterexample distinguishes it.12 controls, exact repeat,
independent prefix oracle and source verification pass. Keep P+C without claiming
human precision, callback frequency or real latency. Next small timestamped
callback/throttle pilot, then consolidate Brilliant candidates for user review;
no further threshold sweep or automatic implementation.

First checkpoint completed 2026-10-15: [F018](findings/F018-aggregation-and-evidence.md)
records the keep/reject/defer decisions. Twenty-one focused experiment/data-policy
checks and maintained-source verification pass. Both reports repeat exactly;
E271 has independent census/cost/lineage checks, E272 a portable pure-source replay.
No replacement model is confirmed. Retained evidence is 108,103 bytes for E271
and 9,660 bytes for E272. The next study should be preregistered separately;
this batch launches no bulk collection, rating fit or production promotion.

Second checkpoint, 2026-10-15: [F019](findings/F019-category-coverage-tradeoff.md)
retains the category tradeoff. E273 withholds six disagreeing and six stable
bands; emitted disagreement drops, but 73.33% coverage fails the frozen80% gate.
Exact/independent replay and18 focused experiment/data-policy checks pass.
Stop this fixed radius; do not tune it on the exposed45. Next recommend a
bounded current-machine collection pilot for rating evidence before bulk compute.

Third checkpoint,2026-10-15: [F020](findings/F020-opportunity-collection-cost.md).
E274 collects40 complete vectors in132s and passes its operational/variation
screens; exact/independent replay and19 focused checks pass. Caller timing projects
roughly32h for E271's original missing-query reference, with explicit input/hardware
limits. Keep measurement approach, defer bulk collection/fits. Next recommend a
preregistered draw-aware W/D/L probability comparison against actual human outcomes
using existing cached roots; no new engine cost or implied accuracy-percentage gain.

Fourth checkpoint,2026-10-16: [F021](findings/F021-draw-calibration-controls.md).
E275's frozen draw-bias candidate fails the joint screen. Development NLL gains
over CP and constant controls have adjusted intervals including zero; cross-fit
Brier is worse than CP by .006302. Its large gain over temperature alone is
insufficient. Exact/independent replay passes, including all18 refits and120,000
independent bootstrap replicates. Only six validation draws; near-correct average
draw mass and one-bin draw ECE do not demonstrate conditional calibration.
Stop the exact candidate; no tuning or replacement-model promotion.
Final22 focused checks, guarded185-artifact preflight, maintained-source verification
and diff checks pass; no production changes or push.

This closes five new numerical studies across the four tracks and creates a
review boundary. Feasibility and mechanical properties are useful findings;
none establishes a production improvement across the requested outputs.

| Next direction | Information it could add | Cost/limitation | Reflection decision |
| --- | --- | --- | --- |
| CP-anchored conditional draw allocation | Test draw information while preserving current expected-score mean | Cached roots; zero searches; only18 training draws,150 validation games already exposed | Recommended next research design and train-only information audit; separately preregister any fit; no automatic trial |
| More temperature/draw-bias tuning | Another fit on the same exposed outcomes | Low compute; repeated selection and no fresh evidence | Stop this exact family; no rescue grid |
| Full opportunity-aware rating collection | Complete alternative-choice inputs for rating comparisons | Rough32h reference; current40 vectors/four sides cannot establish rating validity | Defer until a bounded predictive design and confirmation plan justify cost |
| Independent category/accuracy targets | Distinguish consequence, difficulty and usefulness; test external meaning of accuracy | Human rubric/review or a justified external target still required | Preserve as a separate priority; engine stability or outcome prediction cannot substitute |

The next concrete action is a design-only CP-anchored draw-allocation protocol
with a train-only information check, compared with the independent-target option
before any decisive run. More exposed-cohort gains would remain development;
fresh confirmation and user selection remain necessary before implementation.
Keep this review point available for the user to redirect the research agenda.

| Track | Starting evidence | Current research action | Review decision |
| --- | --- | --- | --- |
| Moves-only rating | E002 practical gain failed; E006 intervals broad; E019 proposes opportunities | [E274](experiments/E274-opportunity-collection-pilot/RESULT.md): four-side/40-vector collection feasible; rough32h full-reference cost | Keep input approach; four-side sample cannot support fits; defer bulk and design fresh confirmation |
| Accuracy | E008 development gain failed E011 confirmation; aggregation independently unvalidated | [E272](experiments/E272-accuracy-aggregation-stress/RESULT.md): OW passes synthetic properties; Tail20 fails padding/replication | Keep OW for coherent-input/external-target study; reject exact Tail20 for this purpose |
| Ordinary categories | Policy cutoffs lack independent rubric validation; search instability retained | [E273](experiments/E273-category-boundary-abstention/RESULT.md): risk/utility benefit under fixed cost, coverage gate fails; radius not calibrated uncertainty | Stop exact rule; keep abstention idea pending fresh and human evidence |
| Special categories | E005/E013 blinded packs pending human reviews | Preserve packs; consider separate tactical truth and perceived difficulty/usefulness labels | Independent reviews still required |
| General calibration | E018 point gain interval includes zero; E019 target limits; E274 scale/search differences | [E275](experiments/E275-draw-aware-calibration/RESULT.md): draw-bias model beats temperature only; CP/constant uncertainty gates and cross-fit Brier fail | Stop exact candidate; keep strong controls; distinct CP-anchored draw hypothesis requires separate protocol and fresh confirmation |

Ideas for later comparison: information-weighted strength evidence instead of
move counts; multi-game hierarchical rating with honest uncertainty; uncertainty
intervals around category boundaries; separate consequence from difficulty;
retain a severe-error summary alongside average accuracy; audit human probability
calibration separately from engine self-play WDL. These are hypotheses, not
accepted improvements. Do not conflate Lichess blitz rating with FIDE Elo.

Sources revisited 2026-10-15: [Regan and Haworth, 2011](https://ojs.aaai.org/index.php/AAAI/article/view/7951)
models sensitivity and consistency in move choices;
[Maia-2](https://arxiv.org/abs/2409.20553) motivates skill-conditioned human
behavior assessment; [Stockfish WDL documentation](https://github.com/official-stockfish/WDL_model)
describes a self-play-calibrated engine quantity. Our inference is that decision
opportunity, human behavior and engine WDL need separate evaluation targets.
These sources motivate the agenda and do not validate our candidates.
