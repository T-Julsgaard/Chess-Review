# Stockfish 19 Lite migration decisions

2026-12-30 · [Paired ratings](../../../research/experiments/E310-engine-switch/RESULT.md) · [Browser timings and dependency inventory](README.md)

**Pursue 19 Lite as the primary review engine. Keep 18 installed and selected by default pending review.** First investigate peer calibration and bounded engine failures. Preserve historical scores and a fallback path even if the new default passes. Retiring the executable is a later decision.

## Local developer comparison · 2027-01-02

The owner requested a build switch that also selects the scoring method.
[Follow engine](../../../research/promotions/P014-follow-engine.md) now
pairs the SF18 baseline with E335 Peers or E315 Moves only on actual SF19
evidence. The ordinary review retains its own ratings. The
[E281 accuracy refit](../../../research/experiments/E281-paired-accuracy/RESULT.md)
failed, so compare accuracy on the existing formula. The two builds run
one at a time. No default, engine binary or saved format changes.
[Instructions](../../../research/RATING-REVIEW.md#compare-your-own-games).

## Three-game strength after P014 · 2027-01-02

* [E510](../../../research/experiments/E510-check-evasions/RESULT.md)
  ruled out requiring a costly check escape. At 800–999 even ideal
  selection reached 28.41 of 67.47 displayed points needed. Research
  paused here at the owner's request. No scoring or engine changes.

* [E509](../../../research/experiments/E509-opening-consistency/RESULT.md)
  rejected repeated opening choices for first-step safety. At the same
  volume, unsafe timed cuts increased from 30 to 31. P014 is unchanged.

## Thirty-first round · 2027-01-02

* [E508](../../../research/experiments/E508-vote-weight/RESULT.md) ruled out rescue by changing the influence of the
  E507 reference votes. They are excluded from developer scoring.

* [E507](../../../research/experiments/E507-held-ordering/RESULT.md) found no benefit from adding training reference
  votes to safety predictions in any outer fold. No comparison table
  or model change belongs in production.

* [E506](../../../research/experiments/E506-group-sparsity/RESULT.md) found a favorable ordering at 800–999, but every
  timed shuffle still met the goals when granted the correct labels.
  The apparent E505 pass cannot establish predictive ability.

* [E505](../../../research/experiments/E505-depth-capacity/RESULT.md) found that access to every correction depth alone
  cannot solve the beginner problem. A flexible hindsight assignment
  preserved R but inherited existing violations and added nine from B.

* [E504](../../../research/experiments/E504-monotone-safety/RESULT.md) ruled out combining the two first-step scores by
  cutoff alone. No pair preserved the four band means on both
  scales. Check the full beginner targets separately.

* [E503](../../../research/experiments/E503-first-step-safety/RESULT.md) rejected the first-step safety model. Timed cuts
  fell from 1,247 to 86, but 24 of those started low or equal.
  Plain cuts fell from 1,289 to 33 with nine starting low or equal.
  Same-volume comparisons did not rescue either branch.

* [E502](../../../research/experiments/E502-rank-quotas/RESULT.md) rules out retaining the same count of first cuts
  per displayed rank and control. Even with the actual answers, 455
  of 1,247 would need skipping to protect each player on both scales.
  Removing the rank constraint alone brings this to 82.

* [E501](../../../research/experiments/E501-fixed-action/RESULT.md) confirms that adding the original move aggregates to
  the first-step model hurt prediction. The best timed downward point
  estimate used extra clock features alone and still hurt 1400–1799.
  No new engine searches or runtime changes.

* [E500 local choices](../../../research/experiments/E500-local-choices/RESULT.md) increased error by 0.93 with
  timing and 0.54 without versus E499. Both versions missed both
  intermediate goals. No training tables were packaged.

* [E499 direct, cost-weighted choices](../../../research/experiments/E499-band-cost/RESULT.md) retained the
  beginner means and helped relative to the neutral control but
  missed both intermediate requirements. No production change.

* [E498 two-stage threshold search](../../../research/experiments/E498-two-cutoffs/RESULT.md) found no
  global pair preserving both beginner and intermediate goals.
  The failure precedes the individual protection test. Keep
  production unchanged.

* [E497 joint step decisions](../../../research/experiments/E497-joint-steps/RESULT.md) removed 1,421 inherited
  timed further cuts. At 1000–1399, 723 of 749 raises worsened
  the rank estimate. The timed model retained both beginner goals,
  and failed intermediate protection.

* [E496 timing evidence](../../../research/experiments/E496-clock-contrast/RESULT.md) reversed 330 partial reductions,
  improving 160 and hurting 169. Perfect choices on these cases
  alone still missed both intermediate targets. Close this veto.

* [E495 costly recaptures](../../../research/experiments/E495-costly-recaptures/RESULT.md) failed both matched
  comparisons. The two models shared 387 of 810 histories, all
  using existing SF19 evaluations. No new searches or model.

* [E494 split step decisions into four actions](../../../research/experiments/E494-step-reach/RESULT.md).
  New partial cuts helped 76 of 78 at 800–999 and hurt all 87 at
  1400–1799 with timing. No combination retained the beginner gains
  and protected both intermediate means against rank.

* [E493 step decisions](../../../research/experiments/E493-step-benefit/RESULT.md) retained the beginner gains
  on both scales with and without timing. Timed error fell 0.74
  versus the switch. Further cuts from already-low rank estimates
  more than doubled from 200 to 434. No production changes.

* [E492 raw ordering controls](../../../research/experiments/E492-raw-order/RESULT.md) recovered about half
  of E491's advantage in the timed switch. All four close-pair
  intervals included zero. No additional refits justified.

* [E491 compared who received each adjustment](../../../research/experiments/E491-matched-forecasts/RESULT.md) across
  10,000 June histories. The timed switch gained 1.36 points
  versus 0.36 expected after matching both displays, fold and
  clock support. The rule still hurt beginners and 1000–1399.
  No rating or engine change.

* [E490](../../../research/experiments/E490-supported-reductions/RESULT.md) tested rank and the complete three-game estimate.
  The latter improved 1.36 points overall and regressed below
  1400. Refit agreement did not identify unsafe cuts within
  matching displayed predictions. No serving changes.

* [E489](../../../research/experiments/E489-training-stability/RESULT.md) refitted the three-game rank and switch using
  the saved analysis only. Training sensitivity did not reliably
  identify harmful reductions and missed beginner requirements.
  Measure the underlying rank adjustment separately.

* [E488](../../../research/experiments/E488-before-collapse/RESULT.md) compared 11 affected games with 11 controls and
  12 protected beginner games. The earlier-error condition still
  worsened an intermediate comparison for each method. Neither
  qualification is suitable for adoption.

* [E487](../../../research/experiments/E487-before-mate/RESULT.md) confirmed longer forced mate predictions on
  both engines in 1,332/1,335 selected cases. Legal proofs covered
  every restored mate warning but the blanket exception still
  worsened an intermediate pair for both methods. No adoption.

* [E486](../../../research/experiments/E486-whole-pair-audit/RESULT.md) replayed both builds across 2,184 decisions in
  82 games. The material proxy conflicted with deeper game loss
  on five of seven disputed Peers single highs and four of five
  Moves only. Two intermediate Peers losses remain supported.
  Diagnostic results only.

* [E485](../../../research/experiments/E485-exposure-audit/RESULT.md) checked all 141 exposures in pre-veto additions.
  The four declines with no actual capture broaden the earlier
  five-case finding. Both filters retain 12 beginner target flags,
  but persistent errors and uncertain intermediate effects block adoption.

* [E484](../../../research/experiments/E484-material-warning/RESULT.md) combined a legal exposure and two existing score
  drops at one move. Seven additional Peers flags and three Moves
  only flags were withheld, all in intermediate fit games. Both
  missed the same severe drop. No new searches or release changes.

* [E483](../../../research/experiments/E483-deeper-material/RESULT.md) found the same five substantial drops on both builds at 500k nodes in a selected 72-event sample. Two of four original cost cases favored the actual capture over every noncapture by at least 0.10. No general engine equivalence claim.

* [E482](../../../research/experiments/E482-longer-mates/RESULT.md) verified 22 of 25 alternatives with complete legal defenses, including all seven beginner cases. Three positions require more evidence.

* [E481](../../../research/experiments/E481-cost-of-material/RESULT.md) located material losses for flagged and unflagged games. Over half the affected Peers flags had only top choices or retained wins at those moments. Engine agreement cannot prove sacrifices or predicted mates.

* [E480](../../../research/experiments/E480-search-warnings/RESULT.md) reproduced 4,530 immediate-mate offers on the same decisions. No beginner flag was lost under the narrow warning. The broader veto failed and other safety concerns remain.

* [E479](../../../research/experiments/E479-supported-switch/RESULT.md) retained the earlier beginner gain using one saved analysis. A new avoidable mate and new material losses blocked the supported switches. Check search warnings separately from actual replies.

* [E478](../../../research/experiments/E478-sustained-play/RESULT.md) used saved searches only. Requiring support in both chronological halves lost most useful beginner flags, even though the split helped Peers at equal volume. No production change.

* [E477](../../../research/experiments/E477-high-eligibility/RESULT.md) separated the severity veto from percentile thresholds. Neither full vote reached the seven safe eligible cleaner 800–999 fit games. Relaxing the rule recovered some games but failed safety. No engine switch.

* [E476](../../../research/experiments/E476-single-game-consensus/RESULT.md) added a second formula without new searches. The extra flags favored cleaner games mainly among intermediates. Neither combination passed the beginner and mistake checks.

* [E475](../../../research/experiments/E475-king-safety/RESULT.md) held the four displays fixed. Symmetric king-safety checks retained a +5.58-point overall Peers gain. Direct did not pass. Smaller calibration cells still limit the beginner claim.

* [E474](../../../research/experiments/E474-alternative-mates/RESULT.md) verified 1298 short alternative mating strategies across 2977 missed opportunities. No verified alternative also met the large-drop screen. Independent of engine evaluations, with a shared rules library.

* [E473](../../../research/experiments/E473-mate-consequences/RESULT.md) legally replayed 38,286 games. All 2750 general misses and 5011 offers matched the engine's immediate mate scores. First misses often left another apparent win, while 991 material-clean games ended in avoidable mate.

* [E472](../../../research/experiments/E472-additional-highs/RESULT.md) preserved all original high and low markers, but 138 additions included 26 games with realized loss and 15 with a mate error. No basis to present them as exceptional performances.

* [E471](../../../research/experiments/E471-prior-performance/RESULT.md) compared chronological third-game performance against a reference matched on two earlier E315 estimates and length. Useful and opposite flags both declined in beginners. Intermediate protections failed.

* [E470](../../../research/experiments/E470-peer-swing-audit/RESULT.md) isolated RMS scale and rounding on identical June games. Softening removes 3075 of 4476 high swings on the display grid but protects against many opposite swings. No Elo changes.

* [E469](../../../research/experiments/E469-july-mate-audit/RESULT.md) reproduced E335 exactly, then corrected only proven mating-move errors. The below-2000 RMS gain held at +7.52 percentage points on 3803 pairs. Single-game ordering remains distinct from scale and three-game strength.

* [E468](../../../research/experiments/E468-mate-aware-fit/RESULT.md) refit the pooled scores with verified labels. On 5118 fixed comparisons Peers lost 0.049 points of agreement. The 800–999 gains survived, the below-800 and incomplete intermediate issues remained. Hold both fits.

* [E467](../../../research/experiments/E467-mating-decision/RESULT.md) found 427 adverse labels on nonforced mating moves.
  The correction applies to the research benchmark. No engine score
  or production classification changed. Keep the original results.

* [E466](../../../research/experiments/E466-tactical-sensitivity/RESULT.md) found that a disputed tactical label can alter the
  comparison choice more often than its order. Pooled Peers improved
  overall on mate and material checks. Below-800 support remains sparse.

* [E465](../../../research/experiments/E465-train-all-pairs/RESULT.md) changed the training objective to weight all comparisons
  equally within player. Pooled Peers gained 0.12 points versus E462
  without fixing the main subgroup failures. No release.

* [E464](../../../research/experiments/E464-player-pairs/RESULT.md) found positive overall changes on the other qualifying
  pairs of the same players. Intermediate protections still failed.
  These comparisons share games and cannot independently confirm a model.

* [E463](../../../research/experiments/E463-grid-sensitivity/RESULT.md) ruled out a rounding-only solution on June data.
  Of 161 strict wins lost with pooled Peers, 76 already had the
  wrong raw order. No shared grid offset passed both samples.

* [E462](../../../research/experiments/E462-pooled-ranks/RESULT.md) pooled the game ranks before peer conversion.
  Rounded matches dropped below RMS overall but remained above
  RMS for beginners. Same-player protection is unresolved.

* [E461](../../../research/experiments/E461-score-disagreement/RESULT.md) separated rounding and cancellation. The experimental
  half blend matched the exact account on 51/28,050 games. Neither
  a disagreement marker nor a cap cleared validation.

* [E460](../../../research/experiments/E460-combined-scores/RESULT.md) combined two scoring profiles on saved SF19 evidence.
  Half Peers improved 800–999 ordering by roughly three points but
  missed intermediate protection and increased account matches.
  Browser latency remains unmeasured.

* [E459](../../../research/experiments/E459-peer-centering/RESULT.md) found zero local references within 200 at 3200.
  Centering improved mean beginner percentiles, missed coverage below
  800 and worsened intermediate comparisons. Reject both changes.

* [E458](../../../research/experiments/E458-perfect-response/RESULT.md) confirms an SF19 method switch at 3022 for complete perfect-play evidence. All 19 severe alternatives fell under both performance formulas. The high-end comparison lacks local validation and near controls are sparse.

* [E457](../../../research/experiments/E457-tie-consensus/RESULT.md) found only 84 unanimous resolutions of 465 RMS ties, with 21 errors. Agreement among scores sharing a search does not independently validate a performance claim.

* [E456](../../../research/experiments/E456-relative-performance/RESULT.md) tests signed differences against identical underlying Peers formulas. The small average change masks intermediate losses. Preserve separate definitions for estimates and relative performance.

* [E455](../../../research/experiments/E455-move-leverage/RESULT.md) separates pregame anchor movement, display rounding and the worst decision. Neither below-800 sample justifies capping that move. Keep testing relative performance separately.

* [E454](../../../research/experiments/E454-paired-loss/RESULT.md) fits a continuous penalty on within-player training pairs. The learned Peers and account-free percentile gained on average but failed the 800–999 and intermediate checks. No change to either rating method.

* [E453](../../../research/experiments/E453-early-influence/RESULT.md) measured 4,602 early losses using the same screen on all 29,385 games below 1800. Forgiving the first severe move lost more correct rankings than it gained. No numerical recovery adjustment.

* [E452](../../../research/experiments/E452-rating-contrasts/RESULT.md) reproduced all four SF19 formulas. RMS gained 15.73 and 17.50 points of agreement at 800–999 on incomplete comparisons. Rounding explains the visible ties. No blanket change to either method is justified.

* [E451](../../../research/experiments/E451-wdl-switch/RESULT.md) rejects both WDL-only selection and its use as a fallback. Of 1,170 additions only 758 cleared .30 on deeper WDL in both builds, and two became a best move. Keep testing with the original two checks.

* [Joint severity checks](../../../research/experiments/E450-severity-crossings/RESULT.md) split into 32 disagreements on engine WDL and 282 on the common centipawn curve. The selected sample is biased toward SF19. Do not equate conversion differences with weaker play or adjust scores by a constant.

* [Deeper early feedback](../../../research/experiments/E449-deeper-feedback/RESULT.md) found no selected move promoted to best, yet 267 losses cleared 0.30 only on SF19 and nine only on SF18. Selection used SF19 at 20k so this cannot rank engine strength. The interrupted run reused every completed search.

* [Early loss replay](../../../research/experiments/E448-early-feedback/RESULT.md) verified 3,295 unsupported games and the exact missing evidence requirements. Fewer than half the early selections had immediate tactical confirmation. Keep ratings unchanged.

* [Missing scores](../../../research/experiments/E447-missing-comparisons/RESULT.md) were more common on tactically worse games in each 800–999 sample. E377's ten-opportunity requirement excluded many games with enough total decisions. Measure targeted move feedback before considering changes to strength estimation.

* [Same-player comparison](../../../research/experiments/E446-within-player-order/RESULT.md) found ten changed orders across the three 800–999 groups. Updating the rating between games added no net credit there. Check which performances score coverage omits.

* [Contested mean comparison](../../../research/experiments/E445-contested-order/RESULT.md) reduced useful feedback in both June samples. Reject. The small blended ordering gain mainly compares games across players. It cannot establish a better review for the same player.

* [Equal judged volumes](../../../research/experiments/E444-judged-volume/RESULT.md) removed the one-flag apparent gain at 800–999. Changing peer thresholds mainly changes how many flags appear. Require evidence of improved ordering before adding a switch.

* [Five-fold peer comparison](../../../research/experiments/E443-peer-crossfit/RESULT.md) verified 31,335 June games without new engine work. Useful lows fell by more than cleaner lows at both 800–999 and 1000–1399. The additional beginner sample also missed the target at 800–999. No migration decision.

* [E442](../../../research/experiments/E442-loss-patterns/RESULT.md) found only 19 disjoint matched comparisons at 800–999.
  Peak and rate restored three useful and two cleaner flags when
  holding out players. Stop this selector. No production changes.

* [E441](../../../research/experiments/E441-severe-recovery/RESULT.md) compared two rules and a selector on the same engine
  evidence. The selector recovered 1 useful low and 2 cleaner lows
  at 800–999. All six single-severity measures missed the target
  at zero cleaner cost. No new searches or production changes.

* [E440](../../../research/experiments/E440-peer-widths/RESULT.md) recovered 28 useful intermediate flags in June.
  The fixed 1000–1100 rule passed the weighted point screen but
  cost five net low flags at 800–999. No production or July changes.

* [E439](../../../research/experiments/E439-peer-transition/RESULT.md) kept 72.24% of useful low flags in June against 90%
  required. The equal-volume control matched the beginner counts.
  No July access and no production changes.

* [E438](../../../research/experiments/E438-opening-evidence/RESULT.md) tested 30,000 games and found no supported own moves
  after ply eight. The opponent control outperformed the focal
  adjustment below 2000. Keep both out of rating estimates.

* [E437](../../../research/experiments/E437-chronology-signal/RESULT.md) tested actual order against 99 shuffled controls.
  83 matched or beat the displayed result. Both the unordered and
  chronological fits still lowered hundreds of already-low estimates.
  No model advances.

* [E436](../../../research/experiments/E436-game-consistency/RESULT.md) found repeated low estimates for 1,539 of 1,654
  timed further cuts. Protecting both references rules out monotone
  blends even with chronological scores at 800–999. No new searches.

* [E435](../../../research/experiments/E435-veto-budget/RESULT.md) measured 226 required intermediate reversals
  in the timed model with individual protection. Only 38 were
  flagged by E434 disagreement. Reverting every switch still
  leaves 1,654 further cuts against the three-game mean.

* [E434](../../../research/experiments/E434-defense-switch/RESULT.md) added response and exposure to the June switch.
  The 0.02-point gain interval included zero, and 197 further cuts
  remained against rank. Keep the change out of production.

* [E433](../../../research/experiments/E433-july-defense/RESULT.md) reproduced the secondary material comparison on
  1,334 disjoint July pairs. Both registered ordering limits passed,
  including the 455 opposite cases. This warrants a June development
  test only. No new searches or rating changes.

* [E432](../../../research/experiments/E432-material-defense/RESULT.md) found enough defensive opportunities for 3,333
  timed histories. Combined ordering 51.12% remained inconclusive.
  The secondary material-only comparison needs a disjoint check.
  No rating estimates changed.

* [E431](../../../research/experiments/E431-stationary-targets/RESULT.md) used 10,983 existing games to test stationary pieces
  left open to a clean capture avoided by the engine's first move.
  Requiring that event capped timed 800–999 gains at 59.11 of 67.47.
  The matched ordering interval included chance. No new searches.

* [E430](../../../research/experiments/E430-vote-limits/RESULT.md) all four timed decisions preserved the same 160
  further cuts. Even allowing any decision per sixteen-vote pattern
  with hindsight missed both beginner targets under the single
  protection against further cuts. No new training or engine work.

* [E429](../../../research/experiments/E429-switch-examples/RESULT.md) isolated the switch training effect. At fixed mix
  the timed model helped 98 players and hurt 116 vs E418. It saved
  5.52 points at 800–999 but cost 1.51 at 1000–1399. No switch variant
  qualified for advancement. Only existing June predictions were needed.

* [E428](../../../research/experiments/E428-beginner-augmentation/RESULT.md) more than doubled the beginner pool available to train
  the rank model. Timed error at 800–999 rose 1.86 points at fixed
  mix. None of the designs protected intermediate players against
  the original rank estimate while meeting beginner and safety goals.
  No new searches or production changes.

* [E427](../../../research/experiments/E427-july-raw-evidence/RESULT.md) found the primary within-display signal inconclusive on
  897 disjoint July pairs. The fixed rule worsened 987 of 1,885
  timed raises. Keep the extension unchanged.

* [E426](../../../research/experiments/E426-raw-evidence/RESULT.md) found modest raw rank information within matching
  displays. A full raise on positive remainder failed both beginner
  requirements and worsened 1000–1399.

* [E425](../../../research/experiments/E425-score-conflicts/RESULT.md) excluded a common repair based on three displayed forecasts,
  switch status and the three-game median. Even with hindsight the
  protected 800–999 gain was at most 58.35 versus 67.47 required.

* [E424](../../../research/experiments/E424-lift-stages/RESULT.md) found 450 losses in 470 raises on unchanged rank
  at 1000–1399. Two-game corroboration left the same loss rate.
  Stage-wide mixtures cannot fix the group's raw error.

* [E423](../../../research/experiments/E423-joint-restoration/RESULT.md) learned upward adjustments to the higher of two references.
  Timed gains of 134 and 63 missed the second beginner criterion.
  The loss at 1000–1399 versus rank alone was 13.38 points.

* [E422](../../../research/experiments/E422-upward-repairs/RESULT.md) found 1,654 unavoidable further cuts versus the three-game
  mean when only reversing the last timed switch. Neither held risk
  ordering retained the beginner gains and intermediate rank means.

* [E421](../../../research/experiments/E421-underestimate-risk/RESULT.md) reduced further cuts from 200 to 77 relative to rank,
  but missed the 800–999 gain by 25 points. Full risk prediction lost
  to the score-only control on timed opportunities. No production change.

* [E420](../../../research/experiments/E420-switch-limits/RESULT.md) ruled out all cutoffs and shared monotone fractions of
  the E418 downward gap on June. The 800–999 raw ceiling of 44.94
  under upper intermediate mean protection misses 68.73. No new searches.

* [E419](../../../research/experiments/E419-july-switch/RESULT.md) reproduced the average gains on 8,000 separate July
  histories. Both weighted variants still worsened intermediate error
  versus rank alone. The timed one pushed 212 already-low or equal
  displays lower relative to rank. No model or engine change approved.

* [A learned history decision](../../../research/experiments/E418-switch-benefit/RESULT.md) passed June mean targets on
  both scales. Relative to the E414 rank score it lowered 200
  already-low displays and lost 6 and 2 points in the middle.
  Confirm the signal separately and withhold the adjustment.

* [Targeted history changes](../../../research/experiments/E417-beginner-routing/RESULT.md) cleared the below-800 and both
  intermediate mean checks. The timed rule saved only 35 of 67
  needed at 800–999 and introduced 17 more further cuts.

* [Forecast agreement](../../../research/experiments/E416-four-forecasts/RESULT.md) cleared the beginner targets but
  increased upper intermediate error by 15 points and lowered 811
  already-low or tied displays. Reject the rule.

* [Directional costs](../../../research/experiments/E415-direction-costs/RESULT.md) show that a one-step cap still lowers
  1,654 already-low or tied scores. Even ideal blending of B and the
  two E414 forecasts cannot reach the beginner requirements.

* [Frozen three-game rank estimates](../../../research/experiments/E414-single-player-rank/RESULT.md) reduced average July
  error by 12.77 versus the E315 average. Both intermediate groups
  improved, but 1,177 already-low or tied displays fell further.
  Keep the ordering result separate from the failed safety decision.

* [Ranking at fixed scale](../../../research/experiments/E413-rank-pace/RESULT.md) improved all four pair comparisons
  against both controls. The cohort swap still lowered 1,490 estimates
  starting at or below the recorded rating. Test a training-only
  conversion for individual predictions.

* [Personalized endpoints](../../../research/experiments/E412-paired-endpoints/RESULT.md) improved coverage for beginners
  but reduced intermediate coverage by 94 at matched widths.
  Keep the ranges out of scoring.

* [Limits on wider ranges](../../../research/experiments/E411-range-capacity/RESULT.md) show that keeping every upper
  endpoint cannot reach the below-800 target. A shared expansion
  of 50 also lost the 1400–1799 score advantage.

* [Clock-aware ranges](../../../research/experiments/E410-pace-ranges/RESULT.md) improved the combined cost of width
  and misses at intermediate levels. Coverage remained just 43%
  below 800 and 69% at 800–999. Withhold the ranges.

* [Combining risk warnings](../../../research/experiments/E409-protection-target/RESULT.md) changed 41 estimates, worsened six
  and missed both beginner targets. Leave the point estimates unchanged.
  Timing remains useful for studying risk.

* [Repeated ordinary-clock mistakes](../../../research/experiments/E408-unhurried-errors/RESULT.md) were too widespread to identify safe reductions. They added little beyond pace and opportunity counts. Reject the extra features.

## Thirtieth round · 2027-01-02

* [Matched timing support](../../../research/experiments/E407-pace-support/RESULT.md) closes the remaining threshold question for groups with at least two people. The best 800–999 gain then falls short, even with hindsight. The held rule further lowered 195 displays.

* [Threshold limits](../../../research/experiments/E406-pace-limits/RESULT.md) rule out a common cutoff on either held ranking. Pace reduced the necessary further cuts from 552 to 357. Only the separate 386-group hindsight check left the two individual targets open.

## Twenty-ninth round · 2027-01-01

* [July confirmation](../../../research/experiments/E405-july-pace/RESULT.md) reproduced the gain in risk discrimination on separate players (+5.11 percentage points). Reject the 5% rule. Eight of 8,000 estimates changed, with one worse result at 800–999.

* [Clock-aware risk](../../../research/experiments/E404-pace-risk/RESULT.md) improved by 4.67 percentage points in matched comparisons. Reject the rule that changed six displays and hurt two. Check transfer of the risk signal to July players.

## Twenty-eighth round · 2027-01-01

* [Smaller adjustments](../../../research/experiments/E403-cut-capacity/RESULT.md) reduced the number of worse outcomes from 82 to 61 but still lowered 54 protected displays. Even with perfect selection the 800–999 group needed at least 94 changes, versus 34 made.

* [Tied displays](../../../research/experiments/E402-matched-order/RESULT.md) provided a difficult comparison. The extra features missed the primary ordering check at 800–999. Lowering estimates using that comparison worsened 82 of 165 displays, including 34 of 36 at 1400–1799.

* [Ordering and scale](../../../research/experiments/E401-history-order/RESULT.md) show that E321 plain changed the numbers assigned to ranks far more than it improved beginner ordering. Do not tune a monotone replacement or cap. Both require further cuts even with hindsight.

## Twenty-seventh round · 2027-01-01

* [Rating changes](../../../research/experiments/E400-rating-drift/RESULT.md) cannot resolve the conflict between E321 plain and the E315 average. The beginner gains and middle losses persist across all observed target choices. Keep the existing labels.

* [Nonlinear corrections](../../../research/experiments/E399-score-response/RESULT.md) helped 610 players and hurt 21 on the display. The protected ceiling at 800–999 rules out even a flexible monotone reduction based only on the current SF19 score and E321 history. Stop tuning this combination.

* [History-based ranking](../../../research/experiments/E398-protected-ranks/RESULT.md) allowed 253 changes. One lowered a protected estimate, seven overshot enough to hurt. No single threshold on that ranking can retain the required beginner gains with zero protected cuts. Do not tune the threshold.

* [Attacks from the last opposing move](../../../research/experiments/E397-new-attacks/RESULT.md) supplied too little protection. The extra count still ruled out keeping half the beginner gain under both protected bounds. Reject the correction. These events do not establish mistakes.

* [Agreement across three forecasts](../../../research/experiments/E396-history-cap/RESULT.md) reduced beginner and intermediate errors against current SF19. It left 609 further cuts in 10,000 general games and worsened both groups above 1800. Even perfect information outside blocked cases cannot recover half the beginner gain using monotone reductions from the three gaps. Reject this cap.

## Twenty-sixth round · 2027-01-01

* [Repeated errors](../../../research/experiments/E395-repeat-harm/RESULT.md) affected the same players over multiple games. Below 800, 104 of 147 E315 histories had at least two overestimates by 300 or more. Among 1,070 general players below 2000, 86 saw further cuts at least twice from SF18. Keep the candidate in research.

* [Against SF18](../../../research/experiments/E393-default-migration/RESULT.md), the combined change gave 372 large Peers shifts instead of 695 with the engine switch alone. On 7,477 sides below 2500, SF19 E315 lowered 1,250 already-low or tied displays. The sample includes earlier training evidence. No promotion.

* [Both packaged engines](../../../research/experiments/E394-real-lines/RESULT.md) reproduced 148/148 same-width pairs but preserved 0/148 exactly on widening. Distinguish stale writes by the saved review version, separately from the changed search.

* [Time allocation](../../../research/experiments/E392-time-allocation/RESULT.md) could support only 49 of 50 required beginner comparisons against 1000–1399. Neither benefit nor harm was estimated.

* [A severe last mistake](../../../research/experiments/E391-terminal-choice/RESULT.md) was confirmed in 19 positions by both engines at both budgets. It raised E315 direct five times. RMS dropped every time at 1500, but only three close controls qualified. Keep strength prediction separate from performance.

* [Saving a third line](../../../research/experiments/E390-line-upgrade/RESULT.md) caused the E382 guard to report a conflict on one tab. A narrow exception passed tagged controls but rejects untagged results and score changes. Do not ship either guard.

## Twenty-fifth round · 2027-01-01

* [Withholding unchanged estimates](../../../research/experiments/E389-visible-reliability/RESULT.md) failed the minimum of 30 displays below 800. Perfect selection at 70% within 200 points could show at most 17. Skip training this filter.

* [Account matches](../../../research/experiments/E387-account-matches/RESULT.md) were rare over three games. Both research candidates produced a constant 50-point estimate more often than the current SF19 methods. All constant displays below 2000 concealed variation. Keep raw and displayed checks separate.
* [Ordering versus distribution](../../../research/experiments/E386-order-scale/RESULT.md) attributed 3.83 of the repeated model’s 5.20 points of improvement below 2000 to the distribution of predictions. It did little to distinguish beginners. [Early move choices](../../../research/experiments/E388-opening-signal/RESULT.md) saved 0.39 points below 2000. Drop both approaches.
* [Isolated Peers integration](../../../research/experiments/E385-live-peers/RESULT.md) passed both Chrome profiles after observing the empty browser for 45 seconds before loading the test extension. Delayed responses could not replace the new projection. The global zero-target condition passed. The reference was synthetic.

## Twenty-fourth round · 2027-01-01

* [Repeated-error training](../../../research/experiments/E383-repeat-training/RESULT.md) reduced single-game error below 2000 by 5.20 points against E315. Both beginner bands and the 1000–1399 band got worse. Reject this method.
* [Two earlier games](../../../research/experiments/E384-recent-comparison/RESULT.md) rarely supported a comparison that survived a change of engine. Both engines assigned the same direction to eight of 1,070 histories below 2000. Do not compare saved games scored with mixed builds.

## Twenty-third round · 2027-01-01

* [Peers by rating band](../../../research/experiments/E381-peer-tails/RESULT.md) corrected many misleading low flags for beginners. At 1000–1399 it also withdrew 105 of 282 useful low flags. No new high or low label is approved. Keep ranking, factual engine agreement and estimated strength separate.
* [Range constraints](../../../research/experiments/E378-grid-bound/RESULT.md) conflict on the June training grid. [Two separate checks](../../../research/experiments/E378-grid-bound/verification.json) confirmed both bounds after correcting the checker’s band selection. [Tail prediction](../../../research/experiments/E380-tail-information/RESULT.md) hurt both beginner bands. Stop tuning these inputs.
* [Two full review tabs](../../../research/experiments/E382-full-reviews/RESULT.md) reproduced three rollbacks with both real engines. Changing rating mode, line count or retrying from the older tab all restored the old build in storage. The guarded version preserved the replacement, loaded it without reanalysis and kept two older reviews readable. The immediate annotation writer and concurrent imports still need checks. Keep the migration on hold.

## Twenty-second round · 2027-01-01

* **Protect saved primary reviews before switching engines.** [E375](../../../research/experiments/E375-interrupted-save/RESULT.md) showed that a failed annotation save retried in another open document can overwrite a newer analysis. This also happened with two SF19 reviews. Two disposable Chrome profiles reproduced the behavior with scripted evidence. Compare the exact primary under the library lock and merge only compatible verification changes. A version check alone is insufficient.
* [Scheduler and Retry saving](../../../research/experiments/E379-retry-flow/RESULT.md) reproduced the overwrite in Chrome even without a failed write or a click. The prototype protected all four replacement scenarios in both profiles. Require protection across all writers, including settings-only refreshes, and a working way to reload the saved primary. The prototype's notice alone does not provide that action.
* [Broad loss labels](../../../research/experiments/E377-broad-tails/RESULT.md) exceeded the below-800 limit in July. Keep those labels out of both rating views.
* Preserve SF18 metadata readers independently of executable availability. The E375 archive control could restore the old review read-only in the prototype. Never silently verify it with a different build.
* [Grid ranges](../../../research/experiments/E376-grid-coverage/RESULT.md) reached 85% observed coverage in every June band but averaged 764 points across all players and lost utility for intermediates. No numerical change is approved.

## Twenty-first round · 2027-01-01

* [Repeat confirmation](../../../research/experiments/E370-repeat-confirmation/RESULT.md) kept 1400–1799 unchanged but made all 12 adjusted estimates worse at 1000–1399. The available reductions were too small to keep half the benefit for either beginner group.
* [Saved verification](../../../research/experiments/E372-saved-verification/RESULT.md) needs checks before reusing a cached response. A worker pinned to the correct build never runs when a bad response hides pending work. Verified positives and negatives needed zero repeat checks in the synthetic tests. Check [interrupted saves](../../../research/experiments/E375-interrupted-save/plan.md) separately.
* [Loss flags](../../../research/experiments/E371-comparable-loss/RESULT.md) agreed more often across builds than first-choice flags. Requiring matching positions by opportunity count, contested fraction and legal choice count reduced coverage without a gain. No label cleared review.

## Twentieth round · 2027-01-01

* [Choice agreement](../../../research/experiments/E369-choice-evidence/RESULT.md) changed with the reviewer. On 24 synthetic SF19 games all passed 90% first-choice agreement with SF19 and only one with SF18. None of the 5,160 human games reached this threshold. Keep the engine version attached to comparisons.

* [History limits](../../../research/experiments/E364-history-limits/RESULT.md) show that even a hindsight blend of the two three-game estimates leaves 343 points of error below 800. Both estimates were too high for all 57 beginners. [Explore the results](../../../research/experiments/E364-history-limits/report.html).
* [Startup validation in Chrome](../../../research/experiments/E368-browser-identity/RESULT.md) confirmed that fallback can mix engines. In two profiles the same-build prototype prevented mismatches but deferred work during persistent failures. Require verification tied to the primary build and explicit pending status. Both real engine names matched the expected major during search-free handshakes. The failure trials used scripted responses.

## Nineteenth round · 2027-01-01

* [Six games](../../../research/experiments/E361-six-games/RESULT.md) reduced error by 10.23 points in 1,500 unstratified histories. Every six-game prediction below 800 was too high, with only 57 players including supplements. Of 539 visible cuts in the general draw, 280 lowered a low or tied estimate further.
* [Chrome queue replay](../../../research/experiments/E366-browser-queue/RESULT.md) showed that a failed secondary worker can strand later verification requests. Recovery helped in 32 scripted trials across two isolated profiles. It cannot safely ship alone.
* [Synthetic startup checks](../../../research/experiments/E367-verification-identity/RESULT.md) revealed a separate risk of combining primary and secondary evidence from different builds. Require same-build evidence, cancellation during startup and clear handling of exhausted retries before promotion. Measure the behavior in a real browser with controlled failures.

## Eighteenth round · 2027-01-01

* [Independent July replay](../../../research/experiments/E365-extended-verification/RESULT.md) confirmed fewer Brilliant differences against the 1M SF19 comparison. Across 906 decisions the selective 200k policy corrected 81, introduced 20 and left no unresolved requests. Below 2000, disagreements fell from 97 to 41. The reference shares the same engine and cannot certify human judgment.
* The selective policy adds 3.18% in requested nodes across 8,015 first games, excluding verification. One secondary search in each pass took over 15 seconds. Measure actual review delay and interruption costs before considering a prototype. [Browser queue recovery](../../../research/experiments/E366-browser-queue/plan.md) checks a separate failure mode with scripted workers.

## Seventeenth round · 2027-01-01

* [Adaptive training](../../../research/experiments/E362-band-regret/RESULT.md) reduced beginner errors substantially but increased intermediate error by 8.16 points overall against the three-game control. Retain the control.
* [Simulated failures](../../../research/experiments/E363-verification-timeout/RESULT.md) showed that a failed secondary check can strand later requests in the same background job. Reproduce in a browser before proposing a scheduler change. [E365](../../../research/experiments/E365-extended-verification/plan.md) separately tests the same July cases with a longer secondary research deadline.

## Sixteenth round · 2027-01-01

* [Beginner safeguards](../../../research/experiments/E356-joint-safety/RESULT.md) still let five of 49 cuts lower an already-low intermediate estimate. [Ranges](../../../research/experiments/E357-strength-ranges/RESULT.md) reached 89.9% overall coverage and just 44.4% below 800. The [narrower correction](../../../research/experiments/E360-loss-envelope/RESULT.md) left 14 visible reversals. Keep all three out of production.
* [Peers](../../../research/experiments/E359-peer-criteria/RESULT.md) lost by 10.03 percentage points against the WDL ordering and gained 4.46 against the fixed curve. That reversal persisted across all eligible pairs. A different engine alone does not resolve it.
* [Chrome cancellation](../../../research/experiments/E358-cancel-check/RESULT.md) passed 72 synthetic trials. A separate [July tactical replication](../../../research/experiments/E351-july-awards/RESULT.md) stopped twice at the research harness timeout. No release decision can rely on incomplete verification.

## Fifteenth round · 2027-01-01

* [Score response](../../../research/experiments/E353-monotone-loss/RESULT.md) improved on all 2,242 controlled decisions before rounding. Replacing the whole one-game model increased average beginner error from 307 to 438 points. Reject the replacement.
* [Graduated adjustments](../../../research/experiments/E352-marginal-actions/RESULT.md) reduced harmful overshoots from 26 to 18 among 58 selected players rated 1000–1399. All 22 with an already-low or tied estimate still received a cut.
* [Cross-engine ranking](../../../research/experiments/E355-peer-transfer/RESULT.md) was unresolved with only 20 quiet pairs. RMS lagged current SF19 on a WDL incident ranking and led on both the fixed curve and legal audit. Keep the criteria separate and check which pairs they share.

## Fourteenth round · 2027-01-01

* [Coverage](../../../research/RATING-COVERAGE.md) reached 115,350 newly enrolled games with engine evidence this sprint. The two latest datasets contributed 74,601 of them. A replay, a deeper search or a second engine does not add another game.
* [Single corrections](../../../research/experiments/E348-response-attribution/RESULT.md) lowered E315 on screen in 25 of 2,068 June games below 2000. The second-largest loss contributed the largest downward movement. Check a predictor constrained to respond consistently at fixed positions, including any cost to the intermediate bands.
* [Move preferences](../../../research/experiments/E346-choice-habits/RESULT.md) saved 0.8 points of error below 2000 with a paired interval of −0.5 to 2.2. The two intermediate bands still lost against E315. Avoid adding the cost of generating these features on that evidence.
* [Timing](../../../research/experiments/E349-time-evidence/RESULT.md) helped by about four points below 2000. Aligning time pressure with errors brought no further gains. Both intermediate bands still lost to E315. [Positive Peers scores](../../../research/experiments/E350-peer-tails/RESULT.md) rose past +300 on three more cleaner games and one other game in 221 exceptional contrasts. The paired interval includes zero. Keep RMS for comparison.
* [Browser tests](../../../research/experiments/E342-browser-peers/RESULT.md) found that a compact RMS Peers reference could load on demand in isolated Chrome and Firefox tests. Cold scoring took 17–44 ms, with no reference requests on the ordinary path. These figures exclude engine analysis and do not establish end-to-end review time.

## Thirteenth round · 2027-01-01

* [Peer ordering](../../../research/experiments/E335-peer-confirmation/RESULT.md) improved on independent July players. RMS gained 7.49 percentage points over current SF19 below 2000, with half credit for a tie. Gains in large directional gaps came from worse games. Check positive recognition separately. [Single mistakes](../../../research/experiments/E341-move-response/RESULT.md) exposed 105 displayed decreases for E315 on 6,966 controlled improvements below 2000.
* [Three-game strength](../../../research/experiments/E344-persistent-errors/RESULT.md) improved below 1000 but lost 19 points against the prior research control at 1400–1799. The [risk filter](../../../research/experiments/E336-direction-risk/RESULT.md) made five unsafe displayed cuts among 36 on July players. A [June bound](../../../research/experiments/E347-safe-capacity/RESULT.md) showed why the same eight group weights cannot meet the beginner goals and protect already-low estimates.
* [Final Brilliant labels](../../../research/experiments/E343-deeper-awards/RESULT.md) disagreed with a deeper reference 77 times instead of 140 on 1,279 selected August decisions. Of 91 repairs and 28 new disagreements, 81 and 25 involved players below 2000. Replicate on independent players before considering the added latency.

## Twelfth round · 2026-12-31

* [Perfect moves](../../../research/experiments/E340-peer-perfect/RESULT.md). In 24 self-reviews SF19 agreed on all 719 decisions. The E315 strength model still gave a median 2050. RMS Peers rose on every supported self-review below 2000. At an input of 3200 current SF19 lacked peer support. Current Moves only gave a median 2550 on SF18 choices reviewed by SF19. Surface first-choice counts, engine and fallback reason separately from strength. These controls cannot identify a user's exact game.
* [Three-game safety](../../../research/experiments/E336-direction-risk/RESULT.md). The June risk model allowed only 14 cuts. None was to an already-low estimate on calibration, but five made error larger and the model failed its beginner goals. Test [recurring mistakes](../../../research/experiments/E344-persistent-errors/plan.md) and check [response to a single correction](../../../research/experiments/E341-move-response/plan.md) on [independent players](../../../research/datasets/D026-fresh-confirmation/README.md).
* [Compact scoring](../../../research/experiments/E339-peer-parity/RESULT.md). All 5,000 integer input ratings matched the reference calculation including 2,151 unsupported queries. A compact reference was 300,649 bytes. In-memory initial p95 stayed under 2.8 ms on this machine. Measure actual package loading before integration.
* [Change in awards](../../../research/experiments/E334-fresh-brilliant-labels/RESULT.md). In August, seven Brilliant awards relied on an unavoidable loss during a check evasion. All seven players were rated 1000–1799. The change preserved 38 selected voluntary controls. [Promotions](../../../research/experiments/E338-brilliant-promotions/RESULT.md) require special care because a nominal material save can allow an immediate recapture.
* [Independent search check](../../../research/experiments/E333-fresh-verification/RESULT.md). Rechecking near misses as well as likely candidates reduced preliminary disagreements with a million nodes from 144 to 76 in 1,279 positions. Requested work increased by 3.10% over 12,270 games. Assess completed awards and browser cancellation before proceeding. No extension changes.

## Eleventh round · 2026-12-31

* [Moves only](../../../research/experiments/E325-population-histories/RESULT.md). August's 4,090 histories include 3,754 natural histories below 2000. The best unrestricted three-game fit reduced mean error in that group from 167.9 to 162.3. It still raised error by 15.4 at 1400–1799 and cut 391 already-low or tied displayed estimates. [Compare one and three games](../../../research/experiments/E325-population-histories/report.html). Keep the control.
* [Peers](../../../research/experiments/E330-peer-quality/RESULT.md). The blend with the worst three decisions lost to the E313 smaller-swing model. Giving all large errors more weight via root mean square deficits scored 66.31% agreement below 2000, against 63.90% for E313 and 59.90% for current SF19. This was exploratory. [Compare game pairs](../../../research/experiments/E330-peer-quality/report.html).
* [Brilliant moves](../../../research/experiments/E328-real-brilliant-labels/RESULT.md). One award depended on treating an unavoidable loss during a check evasion as voluntary. Separately, [deeper search](../../../research/experiments/E331-verification-cost/RESULT.md) of plausible offers and near misses reduced differences against a million-node reference from 33 to 18 in 265 selected positions. This measures search stability. It cannot settle award merit.
* [Verification time](OFFER-DELAY.md). A resident Chrome worker took a median extra 213 ms per best move and 451 ms when a second search was necessary on these synthetic controls. Keep the finished review available during any deeper check. Test cancellation before proposing integration.
* [Clearing saved reviews](RECOVERY-BOUNDARY.md) also needs to account for [unopened jobs](RECOVERY-HANDOFF.md). An isolated guard prevented five stale jobs from starting. A deliberate fresh launch still worked. These findings apply to an experimental clear command. No storage migration or package changes.

## Tenth round · 2026-12-31

* [Training weights and safeguards](../../../research/experiments/E322-weighted-histories/RESULT.md). None of 66 history rules cleared the protections. Dropping every supplemental beginner still raised intermediate error. Compare a [fresh population](../../../research/experiments/E325-population-histories/plan.md) with E315 and frozen history controls.
* [Peers](../../../research/experiments/E324-peer-visibility/RESULT.md). The same rounded rating in all three games occurred for an estimated 0.98% below 2000 on this sample. Finer percentiles reduced agreement with independent tactical contrasts by 2.49 percentage points. Keep the display unchanged.
* [Voluntary offers](../../../research/experiments/E323-brilliant-evasions/RESULT.md). The check-evasion shortcut was wrong in 15 of 64 constructed configurations. [Final scoring](../../../research/experiments/E326-brilliant-verification/RESULT.md) rejected the offers in both orientations because of a losing mate. Check the [real-game effect](../../../research/experiments/E327-brilliant-offers/plan.md) separately from the local rule.
* [Recovery boundary](RECOVERY-BOUNDARY.md). Chrome and Firefox reproduced stale restores after clearing. Isolated safeguards blocked six such restores during 24 native document reloads and prevented duplicate searches. Edge still needs verification. Next, pause a one-shot launch before the job write, after the write and after reading it. Clear saved reviews, resume and require zero stale searches and writes while a new review and a profile launch still work. Distinguish saved analyses from player history, preview snapshots and independent PGN caches.

No production, storage or engine switch. The release still needs independent performance review and browser validation.

## Ninth round · 2026-12-31

* [Three-game histories](../../../research/experiments/E321-sf19-histories/RESULT.md) and [offline comparison](../../../research/experiments/E321-sf19-histories/report.html). Direct history training roughly halved beginner error relative to averaging E315 but raised intermediate errors by 19 and 51 points. Extra tactical evidence showed no clear incremental benefit. The calibrated below-1000 rule found 24 of 194 general beginners with estimated precision 31%. Reject the replacement and automatic cuts. Test the effect of training weights on the middle bands.
* [Recovery lifecycle](RECOVERY-LIFECYCLE.md) and [isolated proposal](RECOVERY-LIFECYCLE.patch). Both Chrome and Firefox reproduced an evicted item returning after restart, a discarded backup being saved again and a stale writer surviving identical removal and re-addition. The proposal blocked all three paths. Both passed seven forced restarts and 44 stored-record comparisons each. Resolve retention, stale checkpoint behavior and clearing during an active save. Test actual disk pressure, Edge and a single-engine package.

Leave the current release, both engine bundles and Developer tools unchanged. The history test estimates recorded blitz ratings. Independent review of exceptional games remains open.

## Eighth round · 2026-12-31

* [Direct rating bands](../../../research/experiments/E318-sf19-bands/RESULT.md) and [interactive results](../../../research/experiments/E318-sf19-bands/report.html). The frozen 19 Lite build supplied 114,322 decisions on 3,591 new players. The calibrated model placed 52.4% of general players in the correct band versus 52.7% for E315. Automatic cuts and confidence failed. Repeated games improved ranking but the calibrated under-1000 rule found just one of 1,200 general players after three games.
* [Longer histories](../../../research/experiments/E319-history-confidence/RESULT.md). At six games, general error fell by 13.6 points versus three. Only 4 of 57 starters below 800 came within 200. No confidence label passed. This used the older board model, separate from the SF19 tests.
* [Defensive play](DEFENSE.md) and [whole-game follow-up](../../../research/experiments/E320-terminal-draw/RESULT.md). Both builds ranked verified draws above allowing mate in 136 positions. The 19 Lite scoring path gave a small penalty to one equivalent draw on 26 of 50 boards. Scoring terminal material draws at exactly half a point changed two raw Moves only estimates by under 0.006 across 10,320 sides and no rounded estimates in either method.
* [Recovery policy](RECOVERY-POLICY.md) and [isolated patch](RECOVERY-POLICY.patch). Chrome and Firefox enforced trial storage limits during competing writes, preserved existing backups and let one review recover past a conflict without starting an engine. Confirmed discard persisted. Resolve eviction and active-tab behavior, retention and privacy, then test genuine disk pressure, Edge and a single-engine package.

Leave production settings and the two bundled engines unchanged. Keep exceptional play separate from predicted account strength and retain the pending blind review.

## Seventh round · 2026-12-31

* [Beginner calibration and uncertainty](../../../research/experiments/E317-beginner-intervals/RESULT.md) and [interactive results](../../../research/experiments/E317-beginner-intervals/report.html). A targeted adjustment improved average beginner errors in fresh board-only tests and on earlier 19 Lite scores. It still lowered already-low estimates. None of the 147 sub-800 players in the earlier sample received a sub-800 display after three games. No range rule met all requirements.
* [Opportunity tests](OPPORTUNITY.md). Both builds distinguished forced wins from relying on a missed draw in 104 matched queen endings. All 46 slower forced finishes retained full credit when immediate mate was available. Treat mate speed as descriptive feedback. Offline practice and checkpoint checks passed in Chrome. Human review remains pending.
* [Durable recovery](DURABLE.md) and [isolated patch](DURABLE.patch). Chrome and Firefox passed 14 forced restarts and 88 record comparisons combined. Both resumed imports and recovered completed reviews after quota errors. Simultaneous storage failure still loses the result on shutdown. Resolve data retention, conflict handling and storage limits, then test the single-engine package and Edge.

Keep production unchanged. The reliability proposal used both bundled engines. The strength tests and automated performance signals do not authorize a default change.

## Sixth round · 2026-12-31

* [Moves only and exceptional play](../../../research/experiments/E315-moves-recognition/RESULT.md) and [interactive results](../../../research/experiments/E315-moves-recognition/report.html). A new SF19 estimator reduced mean error in both middle bands but still overestimated beginners. The [spread study](../../../research/experiments/E316-rating-spread/RESULT.md) rejected adjusting everyone by a fixed factor. Both experiments reused scores and added no searches.
* [Local blind review](BLIND.md). Three anonymous, counterbalanced pages cover 48 matched pairs. No human assessment or distribution yet. The mating-game signal weakened when matching game results on two disjoint panels. Keep performance labels provisional.
* [Restart and discard](RESTART.md). Across 16 forced restarts in Chrome and Firefox the proposed storage check protected the newer saved review from a stale retry. An unsaved retry was lost on termination. A discarded analysis tab restored saved scores without starting a worker. Interrupted imports require restarting. Edge, unresolved native writes, power loss and a final single-engine package remain unverified.

Keep the additional storage check in the isolated proposal. Neither rating study nor any browser trial authorizes a production change.

## Fifth round · 2026-12-31

* [Fresh 800–999 study](../../../research/experiments/E314-fresh-800/RESULT.md) and [interactive comparison](../../../research/experiments/E314-fresh-800/report.html). On 529 independent pairs the narrow .05 rule with smaller swings earned 66.92% against 58.79% for current SF19 Peers. It passed this band's checks. Eight of nine net points over the hard cutoff came from pairs with long lost endings. Superiority over hard remains uncertain. Check a separate performance band with blind reviewers.
* [Exceptional decisions](EXCEPTIONAL.md). Both builds credited 64 proven solutions and 16 slower wins and penalized all 64 proven errors. A saving tactic could raise a synthetic percentile from 85 to 90 with no displayed change. On real beginner games only 95 of 198 top-decile scores showed a 300-point gain with smaller swings. A supported percentile may explain more than a single number.
* [Storage stress tests](PRESERVATION-STRESS.md) and [isolated proposal](preservation-stress.patch). Chrome and Firefox reproduced stale overwrites and false import completion. The proposal protected the first commit and blocked stale retries in both browsers. Review conflict recovery, process shutdown, Edge and real archives before release.

All proposed patches remain outside the extension. Keep the two bundled builds and current defaults while migration work continues.

## Fourth round · 2026-12-31

* [Narrow weighting](../../../research/experiments/E313-narrow-peers/RESULT.md) and [interactive comparison](../../../research/experiments/E313-narrow-peers/report.html). The universal .05 taper with smaller swings reduced 852 further drops to 383 with zero best-move penalties. It scored 64.97%, below the 66.24% target. Every candidate missed the 800–999 safeguard. Hold for fresh comparisons.
* [Neutral feedback](LOST-FEEDBACK.md). The cautious wording check suggested a change for five of 32 constructed 19 Lite cases. A mating resource exposed a hole in the earlier rule. The added safeguard still needs independent validation. Among 62,530 nonforced validation decisions, seven met the preliminary score and exposed-piece screen before contextual labels and rescue checks. This cannot establish the true number of incorrect labels.
* [Preserving saved reviews](PRESERVATION.md). In isolated Chrome and Firefox tests the candidate recovered trustworthy scoring evidence despite a wrong engine header, without starting an engine on open. It protected damaged records through temporary reanalysis. Edge remains unverified. Keep the candidate outside the extension.

After applying both earlier proposals and the preservation proposal to an isolated export of `05b9e701`, 77 tests passed in the following suites with their existing fixtures. Counts can overlap other runs. These are development checks.

```powershell
node --test --test-concurrency=1 --test-timeout=30000 tests/cache-coordination.test.mjs tests/settings-calibration.test.mjs tests/settings-coordination.test.mjs tests/settings-preview.test.mjs tests/annotation-evidence.test.mjs tests/panel-cache.test.mjs tests/pending-navigation.test.mjs tests/best-walk-reuse.test.mjs tests/rating-comparison.test.mjs tests/rating-fallback.test.mjs
```

## Third round · 2026-12-31

* [Gradual rating comparison](../../../research/experiments/E312-gradual-peers/report.html) · [Study and real-game disagreements](../../../research/experiments/E312-gradual-peers/RESULT.md). The 75% adjustment reduced 852 further cuts to 525 and removed 164 best-move penalties, but failed subgroup and responsiveness checks. At review budgets 844 of 22,144 real decisions crossed a .25 loss threshold. No new model qualified.
* [Browser recovery](BROWSER-RECOVERY.md). Chrome and Firefox reproduced the control after three injected faults. Both also overwrote a conflicting legacy review on ordinary reopen once automatic analysis completed under the combined proposals. A separate Chrome trial preserved internally consistent roots with no searches. Confirm preservation across browsers and reject incomplete or mixed roots without silently replacing historical scores. Edge failed before extension startup. Real slow hardware and interrupted imports remain open.
* [Move labels and Brilliant verification](GAME-QUALITY.md). Both builds agreed on the 16 targeted synthetic verification outcomes across builds. In one already-lost position and its reflection 19 called a queen giveaway Excellent. Check whether neutral language would be more defensible in these cases. Evaluate material consequences, practical resources and search sensitivity before changing a label.

Keep the extension and the two earlier patch files unchanged. Never use these findings to silently replace saved scores.

## Second round · 2026-12-30

| Work | Evidence | Status |
|---|---|---|
| Dedicated 19 Lite peer models | [E311 interactive comparison](../../../research/experiments/E311-sf19-peers/report.html) · [Study and limits](../../../research/experiments/E311-sf19-peers/RESULT.md) | Ending rule scored 66.2% against 60.1% for existing SF19 Peers and tied Moves only. Validate the cutoff, downward shifts and independent performance labels. No strength improvement. |
| Reliability | [Simulated failures and pinned worker](RELIABILITY.md) · [Isolated patch](uci-reliability.patch) | Nine gaps in the current wrapper. Candidate passed all 18 applicable checks in isolation. Finite and stop time limits need slower-device testing. |
| Tactical objectives | [Short tactics](TACTICS.md) · [Quiet mates](DEEPER-TACTICS.md) | Both solved 26 short objectives. 19 found a shortest mate on four of four harder boards and 18 on three of four. These are two related positions with color reversals. |
| Release | Historical data, coach levels, browser recovery and device limits | Pending. Neither patch is active and both engine builds remain bundled. |

### Combined verification · 2026-12-31

Applied both proposals together to a disposable export of `05b68767`. Both strict probes passed, covering four simulated engine-label failures and 18 applicable reliability checks. All 341 tests passed without skips. The cache probe uses a simulated engine. Passing both probes in one tree still leaves the browser failure and recovery sequence to test end to end.

To repeat, use a fresh disposable export including these benchmark scripts and the usual test dependencies. From that export only, run the following commands.

```powershell
git apply docs/benchmarks/2026-12-30-engine-retirement/review-build.patch docs/benchmarks/2026-12-30-engine-retirement/uci-reliability.patch
node scripts/bench/engine-migration-cache.mjs --strict
node scripts/bench/engine-reliability.mjs --strict
node --test --test-concurrency=1 --test-timeout=30000 tests/engine.test.mjs tests/chess960.test.mjs tests/hardware-compatibility.test.mjs tests/reliability.test.mjs tests/exact-scoring-recovery.test.mjs tests/analysis-reuse.test.mjs tests/engine-setting-scores.test.mjs tests/rating-comparison.test.mjs tests/rating-fallback.test.mjs
```

## What upstream establishes

The [Stockfish 19 announcement](https://stockfishchess.org/blog/2026/stockfish-19/) reports gains up to 44 Elo against 18 for the full release. It also documents stricter position and command validation that can terminate an engine. The [Stockfish.js release](https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.0) points to separate Lite code. Both [locally pinned pairs](../../../engine/checksums.json) are single-threaded Lite builds. No authoritative matching strength estimate was located for these exact binaries and budgets. Match strength alone cannot validate player performance estimates.

[Issue 124](https://github.com/nmrugg/stockfish.js/issues/124) reports a non-finishing depth-16 search on 19.0.0 Lite. An [upstream recursion fix](https://github.com/official-stockfish/Stockfish/commit/1548538edecc4bd8aae119050c5f853935d25173) postdates the release. The [JavaScript backport proposal](https://github.com/nmrugg/stockfish.js/pull/130) was open at review time. Do not assume a later package number contains it. This is a credible external report, not a local reproduction. A 20,000-node scoring run has a different stopping rule. Live analysis, coach play and background lines still require testing.

## Parallel checks already performed

The lead coordinated data admission, the paired calculation and clean replay with two single-process jobs at most. Three agents reviewed rating inputs, migration paths and upstream evidence. The latter two ran short isolated probes with at most one worker apiece. No new game search pool was needed.

1. `node scripts/bench/engine-migration-uci.mjs` checked the two pinned builds sequentially. Both passed best and restricted 20k queries on the opening, underpromotion, mate in one and Chess960 castling (16 queries). Both advertised 1320–3190 for UCI Elo, stopped an active search and reproduced the initial result after reset. A ten-second deadline bounds each worker. UCI bounds alone say nothing about achieved coach strength. This probe uses synthetic positions and the CLI host, not a full browser worker.
2. `node scripts/bench/engine-migration-cache.mjs` reproduced a **wrong engine label** with both build preferences, failing the review worker or the helper at startup. The saved scores stayed unchanged in these tests. After helper startup, a second save used the helper's build. Restoration accepted contradictory metadata and could show the wrong engine. In a separate case, a missing build on a fallback review defaulted to the preference. Add `--strict` to fail on these defects.
3. [Proposed patch for review](review-build.patch) is deliberately outside the runtime. In a temporary source export it passed all four strict cases and 296 tests across engine settings, hardware compatibility, reliability, rating fallback and developer comparison. It takes the saved scoring identity from the calibrated roots, restores the fallback indicator and rejects conflicting metadata. It also limits helper changes to the displayed build. The current incompatible-cache path may start reanalysis and overwrite the old entry. Before shipping, decide how to preserve contradictory legacy records, show live and scoring builds separately, and test the full sequence in a browser. The fixture uses simulated startup failures and an in-memory library.

To verify the candidate in another disposable export with development dependencies available, apply the patch there and run the strict probe and those suites. The working extension has **no change** to its defaults, runtime code or assets. No invitation, release or upload was made.

## Work order and suggested CPU limits

These are proposed responsibilities for the next round. The checks below require review before changing a default. They do not represent scheduled background work.

| Owner | Next test | Acceptance evidence | CPU ceiling |
|---|---|---|---:|
| Ratings | Compare E311 with gradual weighting near lost endings. Check whether one extra best move can lower the estimate. Keep strength prediction separate. | Blinded performance rankings, lost-ending controls, subgroup error and already-low checks. Freeze thresholds and splits first. No selection on agreement with 18 alone. | 1 |
| Integration | Preserve saved reviews, test missing or mismatched tags, worker crashes, critical errors, cancellation, retry and interrupted imports. | No altered historical score or wrong build label. Bound finite jobs even if they keep sending output. Preserve deliberate continuous analysis. No partial score accepted after timeout. | 1 |
| Engine quality | Check a verified fixed build or tested mitigation. Use paired tactical and ordinary positions, identical histories, both full references and adjudication of disagreements. | Track misses, false alarms, forced mates, only moves and final brilliant decisions. Separate equal-node, equal-time and production-budget comparisons. | 4 |
| Lead | Reconcile evidence, control shared CPU and isolate timing runs. Review before changing new installs. | Repeated paired Chrome, Firefox and Edge latency and memory measurements including low-memory hardware. Confirm rollback, old preferences and numerical results. | 4, timed alone |

Run a separate coach phase after these checks. Use both colors and paired openings for every level, including the four below the minimum UCI rating. Retest preview caches and profile sampling with the new build. Only retire 18 once those paths, the developer comparison on older reviews, packaging, notices and recovery without another bundled build have a tested replacement. Keep offline reproduction assets available.
