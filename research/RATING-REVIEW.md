# Rating research · Readiness checklist

2027-01-02. **Ready for design review. No numerical replacement
cleared the release checks.** The owner authorized an opt-in comparison
in Developer tools. Default scoring stays unchanged. No invitations
or external sharing.

[Game counts](RATING-COVERAGE.md) · This sprint added 121,995 distinct
games with engine evidence through D026. Repeated searches count once.

## Which comparison should guide the decision?

**[Follow engine](#compare-your-own-games) compares current SF18 with
experimental single-game SF19 ratings.** Preview keeps the current
scores. Model test still uses E284. These benchmarks use historical
Lichess blitz games. One game's performance and an estimate of account
strength answer different questions.

**Peers measures a single game.** On [separate July players](experiments/E469-july-mate-audit/RESULT.md),
the RMS formula ranked the tactically cleaner game higher more
often than the existing SF19 formula. It gives larger mistakes more
weight. Each player contributed one qualifying pair. Ties count
half. The legal tactical check is a proxy for quality. It cannot
certify a particular Elo or replace independent human judgment.

| Player rating | Pairs | Existing SF19 | RMS Peers |
|---|---:|---:|---:|
| Below 800 | 98 | 64.29% | 69.39% |
| 800–999 | 288 | 55.38% | 68.92% |
| 1000–1399 | 1540 | 58.02% | 65.29% |
| 1400–1799 | 1447 | 58.88% | 66.00% |
| All below 2000 | 3803 | 58.22% | 65.74% |
| Exceptional contrasts below 2000 | 629 | 59.86% | 69.79% |

The [original July comparison](experiments/E335-peer-confirmation/RESULT.md)
gave a 7.49 percentage point gain below 2000. After correcting
[verified mating moves](experiments/E467-mating-decision/RESULT.md)
with scores fixed, the gain was 7.52 points (95% interval +5.90
to +9.12). The table uses the corrected benchmark.

The last row overlaps the others. These numbers compare two SF19
scoring formulas. They cannot establish the effect of replacing
Stockfish 18. Near the upper extreme, [no game within 200 points
of 3200](experiments/E459-peer-centering/RESULT.md) was available
in either comparison pool. An exact rating there lacks a local basis.

**Moves only estimates strength.** In [the July history test](experiments/E414-single-player-rank/RESULT.md)
with 8000 players, the timed rank model reduced mean absolute error
from 189.75 to 176.98 rating points against the exact blitz rating
before game three. The baseline averages three research predictions
from E315. Both use three games. An [extra beginner adjustment](experiments/E419-july-switch/RESULT.md)
reduced error by another 135.05 points below 800 and 61.09 at
800–999. It increased error by 9.20 at 1000–1399 and 2.56 at
1400–1799. All 51 switches in the latter group made estimates worse.
Keep that adjustment out of the extension.

**Can we protect intermediate players while keeping beginner gains?**
The same 10,000 June histories allow a direct comparison. Every
entry below uses the timed three-game model with plain fallback.
Positive values mean fewer rating points of mean absolute error
than the [rank estimate](experiments/E414-single-player-rank/RESULT.md).
The final column counts players whose displayed rank estimate was
already at or below their actual rating and was lowered again.

| June adjustment | Below 800 | 800–999 | 1000–1399 | 1400–1799 | Further cuts |
|---|---:|---:|---:|---:|---:|
| [Full switch](experiments/E418-switch-benefit/RESULT.md) | +120.51 | +52.61 | −6.35 | −2.01 | 200 |
| [50-point steps](experiments/E493-step-benefit/RESULT.md) | +125.27 | +61.32 | −4.82 | −2.17 | 434 |
| [Two stages](experiments/E497-joint-steps/RESULT.md) | +123.68 | +57.18 | −20.71 | +1.45 | 429 |
| [Extra cost for intermediate harm](experiments/E499-band-cost/RESULT.md) | +134.79 | +65.44 | −7.25 | −3.98 | 466 |
| [128 similar histories](experiments/E500-local-choices/RESULT.md) | +129.24 | +64.63 | −10.12 | −5.09 | 443 |

All five cleared the displayed beginner targets on this development
sample. None preserved both intermediate means. Only 63 players
were below 800. The adjustments remain research comparisons.
The [two-stage threshold search](experiments/E498-two-cutoffs/RESULT.md)
ruled out a single pair of cutoffs on those fixed scores. These
figures measure three-game strength, separate from accuracy and
single-game performance.

**What the new June work can tell us.** The account-free percentile
is a single-game performance indicator. It has no Elo interpretation.
The [two-formula study](experiments/E460-combined-scores/RESULT.md)
reuses saved analysis for both scores. [Combining ranks first](experiments/E462-pooled-ranks/RESULT.md)
kept most of the average benefit with fewer rounded account matches.
[All qualifying comparisons](experiments/E464-player-pairs/RESULT.md)
showed how the measured gains change when we include less contrasting
games. Do not combine these development results with the July evidence
or infer extension speed from a research replay. [Training on every
qualifying pair](experiments/E465-train-all-pairs/RESULT.md) improved
Peers by another 0.12 percentage points on the original June comparisons.
It left the main subgroup failures unresolved.

## Evidence behind the current decision

**Did the estimate stay stuck?** In [the three-game audit](experiments/E387-account-matches/RESULT.md),
24 of 7,201 players below 2000 would see the same SF19 Peers
estimate each time. Moves only repeated for 21. The research
versions repeated for 68 and 66 respectively. In all four cases,
rounding hid changes. These histories cannot tell us what
happened in the reported bot game.

**Can we hide unreliable numbers?** [Even perfect selection](experiments/E389-visible-reliability/RESULT.md)
could keep only 12 of 30 required SF19 Moves only displays within
200 points for the 63 players below 800. The planned target was 21.
No filter was trained.

[After 19 first choices](experiments/E391-terminal-choice/RESULT.md),
a severe last mistake raised E315 direct in 5 of 19 synthetic games.
Current Moves only and both current and RMS Peers dropped on all 19
at a 1500 header. The three matched close-alternative controls are
too few to clear the comparison. Keep E315 out of performance scoring.

**Against the current default.** [The full migration](experiments/E393-default-migration/RESULT.md)
would reduce large Peers shifts from 695 to 372 of 2,549 sides
below 2500. Moves only error fell from 285 to 221 points, while
1,250 of 7,477 sides saw an already-low or tied estimate fall.
These games were used in earlier development. Use these numbers
to assess migration risk only.

[Three games per person](experiments/E395-repeat-harm/RESULT.md)
show why averages are insufficient. Below 800, repeated overestimates
of at least 300 affected 105 of 147 with SF18 and 104 with E315.
At 1400–1799 repeated further cuts affected 37 of 583 under the full
migration. No participant was used to fit E315.

[Requiring all three forecasts to agree](experiments/E396-history-cap/RESULT.md)
preserved more than half of the beginner improvement over current
SF19 Moves only and lowered both intermediate averages. It still
pushed 609 already-low or tied displays down. Even the optimistic
bound for smaller cuts based on these three gaps missed both
beginner requirements. Stop tuning this family.
[Requiring an unresolved attack](experiments/E397-new-attacks/RESULT.md)
reduced the number of cuts. The proportion taking an already-low
or tied score lower was 15.4% compared with 14.5% before. Adding
the count still left both protected gain ceilings too low.
[Ranking the same changes by an independent history forecast](experiments/E398-protected-ranks/RESULT.md)
gave better separation. Eight of 253 changes hurt and both beginner
targets failed. Any threshold on that score meeting the targets with
full cuts would lower at least 13 protected estimates.
[Allowing nonlinear adjustments](experiments/E399-score-response/RESULT.md)
helped narrow the options. The responsive rule improved both intermediate
means but lowered 15 protected displays. Even with hindsight, allowing
plateaus and steep increases could save at most 52.3 of the required
65.4 points at 800–999 under full protection using those two scores.

[Rating changes across the three games](experiments/E400-rating-drift/RESULT.md)
could not explain the tradeoff. Compared with the three-game E315
average, E321 plain improved beginner errors and increased intermediate
errors under every target within each observed range. In the two
middle groups 1,608 of 1,669 further cuts remained even at the
lowest of each player's three ratings.

[Exchanging the order of the two models’ scores](experiments/E401-history-order/RESULT.md)
attributed just 4 of 135 points saved at 800–999 to ranking. Even
using hindsight, retaining half of both beginner gains with a
nondecreasing cap based on E321 requires at least 168 further cuts
of low or tied displays. A replacement needs at least 364.

[Training on players with matching displays](experiments/E402-matched-order/RESULT.md)
separated the smallest beginner group better. At 800–999 the gain
over the trained control was uncertain. At 1400–1799 the guarded
rule made 36 cuts and worsened 34 estimates. Reject this adjustment.

[Limiting the same changes to one step](experiments/E403-cut-capacity/RESULT.md)
prevented the biggest errors but still lowered 54 protected displays.
At 800–999 the rule changed 34 scores. At least 94 would have to
change even with perfect selection and individual amounts between
the two research estimates. Stop tuning this rule.

[Playing pace and reserves](experiments/E404-pace-risk/RESULT.md)
helped predict harmful changes even among people with the same
displayed forecasts and time control. Correct ordering rose from
62.14% to 66.82%. The fixed rule still hurt two of six players
it changed. Verify the signal separately and leave Moves only alone.

[The frozen July comparison](experiments/E405-july-pace/RESULT.md)
confirmed the timing signal on separate players. Correct ordering
rose from 63.07% to 68.18%. The unchanged rule altered just eight
of 8,000 estimates. One worsened and both beginner targets failed.
The predicted probabilities remain unsuitable as safety guarantees.

[Testing every shared risk cutoff](experiments/E406-pace-limits/RESULT.md)
showed that keeping half of both beginner gains would lower at least
357 already-low or tied displays, even with ideal individual amounts.
Separate hindsight choices for 386 matching groups left the question
open under weaker protections. No threshold selected.

[The last apparent opening](experiments/E407-pace-support/RESULT.md)
depended on groups of one. Requiring just one other eligible person
left the best possible 800–999 improvement at 61.15 of 67.47 points.
The held timing rule further lowered 195 displays. Stop tuning these
cutoffs.

[Repeating mistakes outside clock pressure](experiments/E408-unhurried-errors/RESULT.md)
was common in beginners and intermediate players alike. Lowering all
3,905 qualifying displays would worsen 2,331. Keep timing as a risk
signal only.

[Separating low estimates from overshoots](experiments/E409-protection-target/RESULT.md)
also failed. The combined rule lowered 41 of 10,000 estimates and
worsened six, including five already-low or tied intermediate
estimates. Even with perfect amounts, a shared rule following all
three risk orderings would need at least 116 protected cuts to meet
the beginner goals. Retire this family of adjustments.

[Timing and strength ranges](experiments/E410-pace-ranges/RESULT.md)
narrowed intervals by 13–15 points in both intermediate groups.
There were 107 new misses and 85 resolved. Only 27 of 63 ratings
below 800 and 250 of 363 at 800–999 fell inside the ranges.
Withhold both endpoints. Point estimates did not change.

[Widening downward](experiments/E411-range-capacity/RESULT.md)
can cover at most 48 of 63 below 800 with fixed upper endpoints.
Reaching 54 would require at least six upper cuts at the current
width limit. A blanket 50-point expansion helped 44 beginners and
lost the cost advantage at 1400–1799. Stop uniform widening.

[Learning where to place each range](experiments/E412-paired-endpoints/RESULT.md)
covered 73 additional beginners compared with the timed ranges.
At identical widths the model covered 27 more beginners and lost
94 intermediate ratings. Both intermediate groups paid more for
width and misses. Withhold this policy.

[Learning rank directly](experiments/E413-rank-pace/RESULT.md)
improved average errors in all six groups at fixed scale. Gains
were about 20 points in both beginner bands and 11 and 9 in the
middle. This comparison needs other players at scoring time and
further lowered 1,490 displays. Retain the ordering signal only.

[One player at a time](experiments/E414-single-player-rank/RESULT.md)
confirmed the rank improvement on 8,000 separate July players.
Display error fell from 189.75 to 180.38 without clock readings
and 176.98 with them. Both intermediate groups improved on average.
Beginner gains of 28 and 16 missed targets of 94 and 68. Errors grew
by at least 100 for 635 people. The baseline is the research average
over three games. Keep both models out of production.

[Separating increases and decreases](experiments/E415-direction-costs/RESULT.md)
shows why a 50-point cap misses the problem. It leaves all 1,654
further cuts from low or tied displays. Even ideal individual blends
of the baseline and both E414 scores miss both beginner targets.
Adding the earlier history forecast provides enough range, with
selection still unresolved.

[Requiring agreement on direction](experiments/E416-four-forecasts/RESULT.md)
regained 119 and 80 points in the two beginner bands, at a cost of
15 points at 1400–1799. It still lowered 811 already-low or tied
displays. The four-score monotone blend also fails the safety bound.

[Using the history score only on beginner forecasts](experiments/E417-beginner-routing/RESULT.md)
saved about 94, 35, 5 and 10 points versus the three-game baseline
in the first four bands. Only 93 of the 225 larger reductions went
to beginners. The 800–999 target failed and 17 additional low
estimates fell further compared with the rank policy.

[Learning when to use the history score](experiments/E418-switch-benefit/RESULT.md)
saved about 147, 71, 5 and 8 points against the three-game baseline
in the first four groups. All June mean targets passed for the timed
model. Relative to E414, 139 of 493 already-low displays at 1000–1399
fell further. No version passed the safety checks.

[E419 replicated the average gains on 8,000 separate July players](experiments/E419-july-switch/RESULT.md).
The frozen timed adjustment saved 163 and 78 points below 1000 and
8 and 7 points in the middle versus the three-game baseline. Relative
to rank alone, it cost 9 and 3 points in the middle. It lowered 160
of 459 already-low estimates at 1000–1399 and all 51 changes at
1400–1799 increased error. Keep it research-only.

[E420 ruled out cutoff tuning and gradual weighting on the existing benefit score](experiments/E420-switch-limits/RESULT.md).
No timed weighted cutoff among 3,520 kept both beginner gains and
both intermediate rank means. Even allowing individual losses, the
raw gain ceiling at 800–999 was 44.94 versus 68.73 required when
protecting the 1400–1799 mean. Further work needs a different way to
order decisions or a different action.

[E421 tested a separate prediction of underestimation](experiments/E421-underestimate-risk/RESULT.md).
The timed penalty reduced further cuts from 200 to 77, largely by
suppressing switches. The gain at 800–999 fell from 71 to 42 versus
67 required. The extra features worsened risk prediction. Keep this
penalty out of the extension.

[E422 isolated who benefits from raising estimates](experiments/E422-upward-repairs/RESULT.md).
At 1400–1799 the ideal improvement from raising only other players
was 13 points, with zero of 57 harmed players repaired. A perfect
reversal policy limited to the last switch still left 1,654 low
displays below the three-game reference. Protect both stages.

[E423 measured a learned upward adjustment at both stages](experiments/E423-joint-restoration/RESULT.md).
The weighted timed fit reduced further cuts vs B to 528 while leaving
196 vs R. At 1000–1399 it restored only 14 of 220 previously worse
than R and created 450 new losses against R. Keep this rule out.

[E424 isolated most of the lower intermediate loss](experiments/E424-lift-stages/RESULT.md).
At 1000–1399, 450 of 470 raises on unchanged rank increased error.
Requiring two supporting games still left 377 of 394 worse. No fixed
combination or shared blend of these decisions preserved both
intermediate means.

[E425 found conflicting needs at matching displays](experiments/E425-score-conflicts/RESULT.md).
The timed history switch identified the lower-rated player in 60.13%
of matched pairs. Even perfect protected decisions shared within
the finest grouping missed the 800–999 target and cost at least
7.20 points versus rank at 1000–1399.

[E426 found limited information in raw rank](experiments/E426-raw-evidence/RESULT.md).
On 1,233 disjoint timed pairs it saved 4.75 points per pair above
random assignment. Broader matching was inconclusive. The individual
rule fell to gains of 55 and 27 for beginners and cost 6 at 1000–1399.

[E427 did not confirm the primary raw rank signal on July players](experiments/E427-july-raw-evidence/RESULT.md).
All three timed intervals included chance or zero. The fixed rule
raised 1,885 displays and worsened 987. It cost 2.48 points per
player versus keeping the earlier history decision.

[E428 tested extra beginner histories in rank training](experiments/E428-beginner-augmentation/RESULT.md).
At the original population mix, 438 more usable histories increased
timed error by 1.86 points at 800–999. Of 10,000 general players, 212
improved and 220 worsened. Further cuts from the original rank
estimate rose from 200 to 308. Keep the original rank control.
The separate decision to lower an estimate remains unresolved.

[E429 added beginner examples to the decision to lower a rating](experiments/E429-switch-examples/RESULT.md).
Holding rank fixed saved 5.52 points at 800–999 and cost 1.51 at
1000–1399 compared with E418. The change prevented 40 further cuts
but introduced 38. Both models made the same 160 other harmful cuts.
Hold the change and check how much of this conflict survives agreement
across training designs before fitting more models.

[E430 ruled out agreement alone](experiments/E430-vote-limits/RESULT.md).
All four timed models agreed on the same 160 further cuts. Even
using sixteen binary recommendations with hindsight could save at
most 43.28 of the 67.47 points required at 800–999 under the sole
constraint of no further cuts from timed rank. Stop varying votes.
Check additional board evidence before training another model.

[E431 narrowed the test for leaving another piece exposed](experiments/E431-stationary-targets/RESULT.md).
On timed estimates, cutting all 993 flagged histories helped 102
of 107 at 800–999 but hurt 269 of 278 at 1400–1799. The primary
matched result was inconclusive and coverage insufficient even
with hindsight. Check successful defenses and exposure before
considering another fit.

[E432 counted opportunities and successful defenses](experiments/E432-material-defense/RESULT.md).
The combined test ordered 1,518 matched pairs correctly 51.12%
of the time with ties counting half. Its interval included chance.
Material safety alone reached 53.10% and needs separate replication
before considering another model.

[E433 replicated the material-only comparison on July players](experiments/E433-july-defense/RESULT.md).
Material safety selected the better reduction in 52.44% of 1,334
matched pairs and 56.15% of 455 opposite cases with ties counting
half. Both exceeded chance, with a narrow margin overall. Check
whether adding the rate improves individual June decisions before
considering any change.

[E434 tested the defensive signal on individual decisions](experiments/E434-defense-switch/RESULT.md).
Among 10,000 general June histories it helped 42 players and hurt
38. It avoided 14 cuts of low or equal estimates and added 11. The
average gain was indistinguishable from zero. Do not advance it.

[E435 bounded how many rating changes must be reversed](experiments/E435-veto-budget/RESULT.md).
At 800–999 undoing the wrong five helpful corrections could miss
a target. At 1000–1799 at least 149 reversals are required to
preserve both raw and displayed means in each band. Including
individual protection raises that minimum to 226. E434 disagreement
finds 38. Stop working on that veto.

[Three-game consistency](experiments/E436-game-consistency/RESULT.md) found repeated low estimates in 93% of
timed further cuts. Cancelling cuts on two opposing game pairs left
294 unsafe displays and worsened 800–999 by 18.40 points against the
mean. Check whether game order actually predicts strength.

[Chronology controls](experiments/E437-chronology-signal/RESULT.md) showed no incremental benefit from
the sequence of three estimates. Real order helped 445 displays and
hurt 476. The fitted model cost 31.58 and 21.28 points against timed
rank in the two intermediate groups.

[Opening choices](experiments/E438-opening-evidence/RESULT.md) gave 9,939 players enough evidence to score
but covered only 1.50 choices per game. Timed raw error below 2000
improved by 0.03 points. Display error worsened by 0.14 and 443 low
or tied ranks fell further. Reject this adjustment.

[Gradual Peers protection](experiments/E439-peer-transition/RESULT.md) withdrew 53 of 86 cleaner-game
lows but also 67 of 183 useful ones below 2000 in June. The 1000–1399
net fell 0.98 percentage points. Reject the 400-point transition.

[A shorter Peers transition](experiments/E440-peer-widths/RESULT.md) kept 74 of 79 useful lows at
1000–1399 with the same beginner counts as E439. Weighted retention
below 2000 reached 90.10% but only 22 of 53 useful flags remained at
800–999. No linear setting cleared every band.

[Switching between two Peers rules](experiments/E441-severe-recovery/RESULT.md) reused one SF19 analysis.
At 800–999 the switch restored one useful low and two cleaner lows.
One severe loss anywhere restored every flag. Keep the two rules
as research controls and reject the switch.

[Joint loss patterns](experiments/E442-loss-patterns/RESULT.md) capped the 800–999 recovery at three
useful flags under the primary monotonicity and cleaner protections.
Only 19 matched comparisons qualified. Increase support before trying
another scoring-rule switch.

[Larger June comparison](experiments/E443-peer-crossfit/RESULT.md) reproduced the five-flag shortfall at 800–999 on 255 pairs. E440 removed 24 cleaner and 29 useful lows there, then 14 cleaner and 22 useful at 1000–1399. Overall retention below 2000 was 91.16%. Both net intervals span zero. Withhold the switch.

[Matching feedback within judged games](experiments/E444-judged-volume/RESULT.md) showed identical worse-game counts at 800–999 for E440 and a stricter original ranking. Calibration had 22/25, general fit 27/32 and additional beginners 16/20 for both. Keep the two samples and supplement separate.

[Mean loss in contested positions](experiments/E445-contested-order/RESULT.md) lost useful feedback in all three 800–999 groups. The rating blend improved overall ordering among lows by 2–3 points but the limits span zero. Check same-player ordering before tuning any threshold.

[Within-player ordering](experiments/E446-within-player-order/RESULT.md) showed no reliable gain from switching peer distributions. Among complete 800–999 comparisons with a low, one order deteriorated and none improved. About 40% of judged pairs were incomplete. Investigate missing evidence.

[Missing evidence](experiments/E447-missing-comparisons/RESULT.md) affected 75 worse vs 36 cleaner games among 255 general fit comparisons at 800–999. Both other June groups showed the same direction. D025 already requires ten choices. Test feedback on decisive early errors separately from numerical strength.

[Early move feedback](experiments/E448-early-feedback/RESULT.md) localized more immediate tactical events than comparable moves in the same game. Most selections lacked that narrow corroboration. Check their engine stability at higher budgets before interpreting them.

[Dual-engine verification](experiments/E449-deeper-feedback/RESULT.md) at 250,000 nodes each retained 960/1,318 severe selections on both builds. Another 323 remained at least 0.20 on both. Severity failed the beginner and intermediate checks. Preserve the threshold for diagnostics only.

[Separating severity tests](experiments/E450-severity-crossings/RESULT.md) showed that a shared centipawn curve accounts for most observed crossings. In 261/267 SF19-only cases, SF18's WDL already passed. Assess the extra cases a WDL rule would select before interpreting its agreement as an improvement.

[Keep both checks for early feedback](experiments/E451-wdl-switch/RESULT.md). Using WDL alone added 1,170 candidate moves, only five with immediate legal corroboration. Both deeper builds retained a joint .20 loss on 152. Earlier choices also lost 68 corroborated moves. No rating adjustment follows.

[Ratings when the marker abstains](experiments/E452-rating-contrasts/RESULT.md). For 800–999 players the RMS candidate put the tactically cleaner game first more often on incomplete pairs in both general samples. Both intermediate averages rose, but some players lost correct rankings. Direct Moves only came closer to recorded ratings while losing some performance distinctions.

[Single-move credit](experiments/E453-early-influence/RESULT.md) erased 175 prior Peers gains and restored 46 losses. Two thirds of Peers regressions occurred without either early flag. Strong subsequent play was too rare under the registered definition for a matched test.

[Learning how much each mistake counts](experiments/E454-paired-loss/RESULT.md) improved average ordering, including exceptional games, and never lowered a score after a fixed-position correction. Both candidates still missed the protection checks. Keep the existing research reference.

[Where below-800 rankings change](experiments/E455-move-leverage/RESULT.md). The fitted curve is more sensitive to the worst move. Its raw ranking held or improved below 800 in both general samples. The small loss emerged at account conversion and rounding.

[Relative performance](experiments/E456-relative-performance/RESULT.md) gained only 0.37 points of agreement with the learned curve. In about a quarter of games, subtracting rounded numbers gives a different result from rounding their difference. Neither signed display passes.

[Four-way agreement on ties](experiments/E457-tie-consensus/RESULT.md) preserved all strict rankings but resolved only four general 800–999 comparisons. On tied current Peers displays matching the account it got seven right and six wrong. Keep these scores separate.

[Perfect play and the Peers cutoff](experiments/E458-perfect-response/RESULT.md). With complete evidence the current SF19 fallback lowered the median display from 3650 to 3000 when only the header changed from 3021 to 3022. June alone returns 3700 at 3200, outside the sampled starting ratings. Neither that extrapolation nor a 100th percentile establishes strength.

[E459](experiments/E459-peer-centering/RESULT.md) found no peer within 200 of 3200 in either reference.
At 600 the original comparison averages 857 in current SF19 and 906
in June. Centering helped beginner calibration but fell back on
41/324 general games below 800. Learned ordering at 1000–1399 lost
0.68 points in general fit. Keep the original weights for testing.

[E460](experiments/E460-combined-scores/RESULT.md) reused one analysis for two performance formulas.
Giving each equal weight helped Peers at 800–999 in both samples.
It lost one net comparison among 64 incomplete 1400–1799 calibration
pairs and increased rounded account matches from 7.40% to 9.81%
despite fewer identical three-game histories. No tested fixed
percentage passed both samples for either performance display.

[E461](experiments/E461-score-disagreement/RESULT.md) isolated 1984 new rounded account matches and 1307
lost. Of the new ones, 1704 depended on opposite deviations and all
required rounding. Only 51 of 28,050 half displays equaled the exact
header. The risk marker missed confirmation. Capping the influence
of disagreement missed protection below 800 and at 1400–1799.

[E462](experiments/E462-pooled-ranks/RESULT.md) combined ranks before a single peer lookup. Rounded
matches fell from 2752 to 2036, nine above RMS across beginners
and 39 below RMS overall. Peers retained roughly 2.8 points of
800–999 agreement gain but missed the below-800 and incomplete
1400–1799 checks. Hold both displays.

[E463](experiments/E463-grid-sensitivity/RESULT.md) tested the whole rounding interval. No shared offset
cleared both samples on any of six comparisons. Pooled Peers gained
at 800–999 across 100% of calibration and 85.87% of fit offsets.
On 64 incomplete 1400–1799 calibration pairs it declined throughout.
Preserve the current grid and check pair selection next.

[E464](experiments/E464-player-pairs/RESULT.md) expanded 5177 comparisons to 9473 with equal weight
per player. Pooled Peers kept an overall 1.59-point gain over RMS.
At 800–999 the gain weakened on other pairs from the same players.
The incomplete 1400–1799 calibration loss flipped to a gain but
1000–1399 flipped to a loss. Keep the original screen.

[E465](experiments/E465-train-all-pairs/RESULT.md) trained on 7477 comparisons from 4099 players.
Against E462, pooled Peers gained six net points of agreement in
5177 comparisons. The 800–999 gain versus RMS held but the original
below-800 and incomplete intermediate deficits remained. Account-free
performance gained 0.09 percentage points over E462. Hold both fits.

[E466](experiments/E466-tactical-sensitivity/RESULT.md) found gains over RMS on separate mate and material
checks. Of 5177 selected comparisons, 3289 could lose the required
gap after one hypothetical label change, but 394 could reverse.
Mate and material rates disagreed on 86 of 248 common comparisons.
Resolve that distinction before changing the benchmark.

[E467](experiments/E467-mating-decision/RESULT.md) confirmed a defect in the tactical benchmark. A legal
checkmate bypassed a clean capture and was counted as an adverse
event 427 times. Correcting only those labels left 74 of the 86
original disagreements in place. Scores were frozen. The below-800
and incomplete intermediate deficits remain.

[Retraining after the mate correction](experiments/E468-mate-aware-fit/RESULT.md)
left the 800–999 Peers gains unchanged. With the corrected benchmark
held fixed, pooled agreement slipped from 67.16% to 67.12%. Both
displays still fail protections. The recorded three-game strength
targets are independent of this label correction.

[The corrected July audit](experiments/E469-july-mate-audit/RESULT.md)
preserved the RMS decision, including positive gains against the
existing formula in both intermediate bands. Of 629 exceptional
pairs, 32 cleaner games exceeded the rounded rating by at least
300 with RMS. The legal audit cannot certify how many deserved it.

[Separating score conversion from rounding](experiments/E470-peer-swing-audit/RESULT.md)
shows that softening cuts large swings on both sides. Unsoftened RMS
would give 218 cleaner highs versus 60 on 955 exceptional pairs,
with 171 versus 48 pairs showing an opposite swing. Preserve the
scale while investigating a separate performance signal.

[Two earlier games as context](experiments/E471-prior-performance/RESULT.md)
reduced opposite low flags below 1000 while losing useful lows.
No replacement. Strong-game flags need an independent check on the
third game itself.

[Keeping both original tails](experiments/E472-additional-highs/RESULT.md)
preserved every existing flag. Among 138 additional highs, 24
agreed with improvement and seven ran against it. Substituting
other earlier histories gave 23.65 expected improvements. Hold the
marker and check mate evidence separately.

[Immediate mate outcomes](experiments/E473-mate-consequences/RESULT.md)
show why a material check alone cannot certify exceptional play.
Of 12,918 material-clean general games, 991 ended with an opponent
taking an avoidable mate. In 14 additional highs with missed mates,
all first alternatives still looked winning. Retain the distinction
between a missed finish and a lost win.

[Legal proofs after missed mates](experiments/E474-alternative-mates/RESULT.md)
confirmed a forced finish in six of 14 first misses among the
additional high flags. The remaining eight had no short proof.
Treat missed finishes separately from throwing away a win.

[King-safety sensitivity](experiments/E475-king-safety/RESULT.md)
retained a 5.58-point Peers advantage on 3488 pairs when both games
excluded avoidable offers and unproved missed finishes. The 800–999
incomplete calibration interval crossed zero. Below 800 remained
mixed. Direct failed both samples.

[E476](experiments/E476-single-game-consensus/RESULT.md) reused one analysis for two more votes. Only 74 of 2,364 games below 1000 qualified for any addition. Neither version showed a reliable benefit at 800–999, and both added a high to a game ending in avoidable mate. Check the exclusions first.

[E477](experiments/E477-high-eligibility/RESULT.md) found that requiring agreement on severe losses let the Peers RMS control recover four cleaner calibration and eight cleaner fit games at 800–999 with zero worse-side additions in that band. Seven worse exceptional intermediate games and four offers of mate block promotion.

[E478](experiments/E478-sustained-play/RESULT.md) found a small advantage for the weaker half on comparable games. Requiring two supported halves lost 21 of 23 original cleaner beginner Peers flags before scoring. Test preserving the whole-game score on short or one-sided games.

[E479](experiments/E479-supported-switch/RESULT.md) kept the original score on short or one-sided games and retained the 12 cleaner 800–999 flags in the E477 disagreement subset. Peers midpoint improved 32 intermediate comparisons versus 12 worse but newly praised an avoidable mate. No switch passed safety.

[E480](experiments/E480-search-warnings/RESULT.md) reproduced all 4,530 legal avoidable immediate mates from saved SF19 scores. The narrow check kept all 12 cleaner Peers flags at 800–999. The broader WDL rule lost four and mainly fired away from the realized losses. Audit the remaining events before any change.

[E481](experiments/E481-cost-of-material/RESULT.md) found only top moves or retained wins on every realized loss in 35 of 66 affected Peers games. Four had a substantial joint decline. One of the 12 targeted cleaner games had a loss and retained a winning position. Independent proof is still needed for the predicted mates.

[E482](experiments/E482-longer-mates/RESULT.md) proved every outstanding missed finish still forced a win in 18 of 20 selected games, including all beginner cases. Three positions in two games at 1000–1399 remain unresolved. No rating change.

[E483](experiments/E483-deeper-material/RESULT.md) confirmed five of 72 material events at 500k nodes on both builds. All five occurred at 1000–1799. The one material event among the 12 targeted beginner flags still looked winning on both engines. The new severe case needs a reply comparison.

[E484 tested exposure and score together](experiments/E484-material-warning/RESULT.md)
using only the original analysis at the move. Across 5,118 main
pairs it retained all 12 target Peers flags and improved three
intermediate pairs in Peers and one in Moves only. No pair worsened
relative to the post-mate additions. The one deeper severe error
missed by both and unchanged exceptional wrong-way flags block
adoption. Check unpunished exposures before judging precision.

[E485 measured both warnings from E479](experiments/E485-exposure-audit/RESULT.md)
on the original 5,118 pairs. The cumulative Peers change improved
five and worsened two, all in intermediate fit. Moves only improved
three without losses. Three confirmed declines survived per method.
Two exceptional worse-game additions per method were ties, leaving
seven Peers and five Moves only worse-only highs for deeper audit.

[E486 checked every decision in 41 paired comparisons](experiments/E486-whole-pair-audit/RESULT.md).
All four deep measurements favored the praised game in 10 of 12
beginner targets, five of seven disputed single Peers highs and
four of five disputed single Moves only highs. Both intermediate
Peers regressions also remained visible on error rate, mean and
worst loss. Check the starting positions of the mate warnings
before changing any scoring rule.

[E487 tested the position before the mate offer](experiments/E487-before-mate/RESULT.md).
All restored offers were legally lost beforehand, including one
of the two Peers regressions. The other remains uncertain. Automatic
restoration still hurt both methods at 1400–1799. Check earlier
decisions before judging whether a whole game deserved praise.

[E488 checked the earlier moves](experiments/E488-before-collapse/RESULT.md).
Both disputed Peers games had substantial but no confirmed
severe drops. Rejecting restoration after any substantial original
decline kept the 1400–1799 regression in each method and failed
to recover either Peers comparison. Stop tuning on these cases.
Evaluate uncertainty in actual strength separately.

[E489 removed each training fold in turn](experiments/E489-training-stability/RESULT.md).
A stable predicted benefit still led to 52 further cuts from
already low timed rank estimates. The stricter filter missed both
beginner targets and left all 1,654 such cuts inherited from the
earlier rank step. Keep strength separate from single-game praise.

[E490 bounded the size of earlier reductions](experiments/E490-supported-reductions/RESULT.md)
by all four refits. It removed 423 unsafe displayed cuts from
the timed switch and 322 helpful ones. At 800–999 the gain fell
to 51.33 against a 67.47 target. The overall mean improvement
did not carry across bands. Test how much of that gain survives
random reassignment of the same changes to comparable players.

[Matching both displayed forecasts](experiments/E491-matched-forecasts/RESULT.md)
left a one-point advantage for the timed rule over random assignment
of the same changes. Its 1,348 cuts from already-low estimates cost
96,000 points versus 100,876 expected. At 1000–1399 the 1.25-point
advantage over shuffling still left a 1.54-point loss against the
original switch. Both beginner bands had fewer than 100 movable
changes. Check how much of the advantage comes from unrounded
forecasts before investing in more fits.

[Unrounded ordering](experiments/E492-raw-order/RESULT.md)
recovered 0.52 of the 1.00-point gain over random assignment in
the timed switch. In 649 pairs with both estimates within 12.5
points, E490 saved 3.33 points per player [−0.24, 6.72]. Close the
refit approach and test decisions at individual display boundaries.

[E493 predicted each 50-point reduction separately](experiments/E493-step-benefit/RESULT.md).
The timed and plain forecasts both cleared the beginner mean targets.
The timed forecast improved on the original switch by 8.71 points
at 800–999 and 1.53 at 1000–1399, yet still lost 4.82 and 2.17
relative to rank in the intermediate groups. It cut 434 already-low
rank estimates versus 200 previously. Separate the 605 newly reduced
players from the original switches before considering another fit.

[E494 separated reach from reduction size](experiments/E494-step-reach/RESULT.md).
Limiting steps to original switches cut further reductions from
434 to 178 but left 61.63 points at 800–999 against 67.47 needed.
New timed partial reductions helped 76 of 78 at 800–999 and hurt
all 87 at 1400–1799. The plain results were 82 of 84 helped and
all 96 hurt respectively. None of the 16 combinations preserved
both objectives. Check for additional evidence in those decisions.

[E495 tested costly recaptures](experiments/E495-costly-recaptures/RESULT.md)
on the 810 distinct histories with a new partial reduction in
either model. Timed ordering was 47.09% and plain 48.66% with
ties credited halfway. Neither cleared support or accuracy
requirements. Test signed clock evidence before further fitting.

[E496 tested clock evidence](experiments/E496-clock-contrast/RESULT.md).
The positive difference identified 18 of 36 harmful reductions.
Even perfect choices restricted to these 573 cases left losses
of 0.48 and 0.89 points in the intermediate bands. The remaining
197 further reductions from low rank comprise 178 older switches
and 19 new full reductions. Include earlier differences between
the average and rank in the next step model.

[E497 gated both stages](experiments/E497-joint-steps/RESULT.md)
and prevented 1,421 earlier reductions from already-low estimates.
Timed display error fell 1.82 overall versus E493. At 1000–1399
the model raised 749 rank estimates, worsening 723 and losing
20.71 points against rank overall in that band. Check the limits
of separate thresholds for the two stages.

[E498 checked every pair of step thresholds](experiments/E498-two-cutoffs/RESULT.md)
on the 10,000 June histories. None of the 78,633,432 timed or
73,888,625 plain regions preserved all four group means. At
800–999 the highest possible displayed improvement preserving
both intermediate means was 18.63 timed or 9.98 plain, far below
67.47. Close threshold tuning on these scores.

[E499 directly compared keeping, raising and lowering rank](experiments/E499-band-cost/RESULT.md).
Charging double for intermediate losses in training cut timed
changes from 4,350 to 2,231. Both beginner targets held. Timed
error remained 7.25 and 3.98 above rank in the two intermediate
groups. The within-group gain over redistributed decisions was
0.43 points. Test local estimates at the same costs.

[E500 used nearby training histories](experiments/E500-local-choices/RESULT.md)
and kept both beginner gains. Timed error grew 0.93 versus E499.
Holding the decisions and their sizes fixed, redistributing them
among comparable players gave a 2.00-point gain over rank versus
1.94 for the actual model. Close this lookup approach.

[E501](experiments/E501-fixed-action/RESULT.md) held the first step to 50 points and matched the
number of recipients. On 3,519 eligible histories timed decreases
with all details helped 685 and hurt 560, compared with 712 and 532
for E499 recipients. Clock details alone helped 721 but lowered 153
already low or equal estimates at 1400–1799. Reject the combined
inputs for this second decision.

[E502](experiments/E502-rank-quotas/RESULT.md) found that even perfect selection within displayed
rank and time control loses at least 2.64 displayed points per eligible
player at 1400–1799. Relaxing rank alone reduces unavoidable harmful
cuts there from 63 to four. The hindsight assignment with permission
to skip cuts preserves both beginner first-step gains. This still needs
a prediction rule.

[E503](experiments/E503-first-step-safety/RESULT.md) tested an individual rule that can skip a cut
without any quotas. It hurt 30 of 86 selected players and gave up
89% of the E499 first-step displayed gain at 800–999. Equal costs
preserved the displayed beginner gains but hurt 201 players at
1400–1799. Neither version qualifies.

[E504](experiments/E504-monotone-safety/RESULT.md) ruled out all 25,113,889 pairs of safety and
benefit thresholds for retaining both first-step beginner gains
and both intermediate means. Even using every score separately
by rank and control, the best protected gain at 800–999 was 14.04
against 40.39 required for this first-step comparison.

[E505](experiments/E505-depth-capacity/RESULT.md) tested the original targets across 10,000 histories
at every permitted correction depth. All scores alone fell short.
Independent rules per rank and control plus three forecast directions
allowed a protected assignment against R with the answers available.
It still added nine timed violations against B. Check sparsity before
training.

[E506](experiments/E506-group-sparsity/RESULT.md) found that all 5,000 timed shuffles passed the
beginner targets with access to the answers. At 800–999 the observed
ordering saved 12.50 more displayed points than matching counts among
known safe people. This warrants a test with training-only references,
not a release.

[E507](experiments/E507-held-ordering/RESULT.md) used separate reference labels and a shared
outer model. Safety prediction worsened in all five folds. At 247
timed cuts the votes hurt 100 versus 85 with E503, including all
33 cuts at 1400–1799. Only 98 of 316 eligible players at 800–999
received a vote. Reject the rule.

[E508](experiments/E508-vote-weight/RESULT.md) closes E507 vote tuning. Even independent rules
by vote count and ideal depths reached only 22.39 displayed points
saved at 800–999 with 67.47 required. Leave the vote rule out.

[E509](experiments/E509-opening-consistency/RESULT.md) found repeated
opening moves in 3,479 of 3,519 timed opportunities. The extra evidence
did not reliably identify safe reductions. At 800–999 it saved 7.28
displayed points per eligible player against rank, but both intermediate
bands lost ground. With equal numbers of cuts the new model made 31
unsafe changes versus 30 for E503. Keep it out of the comparison.

**Paused after [E510](experiments/E510-check-evasions/RESULT.md).**
Only 21 of 316 eligible timed histories at 800–999 showed a costly
exposed reply to check. Requiring that mistake would cap the displayed
gain at 28.41 points against 67.47 needed. All 34 flagged at 1400–1799
were already low or equal on display. Do not apply this reduction.
No new study is running. The P014 opt-in comparison stays unchanged.

**What the next decision depends on.**

[An isolated Peers calculation](experiments/E385-live-peers/RESULT.md)
passed ten checks in each of two Chrome profiles. A late answer from
the previous review was discarded. This used synthetic reference
rows and did not test the visible rating panel.

[Saved review reliability](experiments/E375-interrupted-save/RESULT.md)
needs a fix before the engine switch. A delayed verification save
can replace a newer review under the same game ID, even on the
same build. [E379](experiments/E379-retry-flow/RESULT.md) also
reproduced that rollback in Chrome with successful background
saves. [Full Chrome reviews](experiments/E382-full-reviews/RESULT.md)
with both engines confirmed three more rollback paths. An older
tab can replace a new review by changing rating mode, retrying
the save or changing the number of analysis lines. Reloading then
reruns the analysis and can hide the overwrite. The prototype
preserved the replacement and loaded it without a new primary
search. The timing was scripted. Incidence in real use is unknown.
[The same guard](experiments/E390-line-upgrade/RESULT.md) can block
a legitimate third analysis line in one tab and prevent later saves.
[Real searches](experiments/E394-real-lines/RESULT.md) preserved
zero of 148 earlier pairs exactly after widening. Reject the strict
exception even with engine identification.

[Corrected July performance rankings](experiments/E469-july-mate-audit/RESULT.md)
passed the locked checks. With half credit for a tie, RMS Peers
scored 65.74% on 3,803 contrasts below 2000, against 58.22% for
current SF19 Peers and 64.16% for E313. On 629 exceptional contrasts,
RMS reached 69.79%. The cleaner game was 300+ points above the
rounded account in just 5.09%, down from 7.15% with E313. Most of
the improvement in large directional gaps came on worse games.
[A June test](experiments/E350-peer-tails/RESULT.md) boosted three
more cleaner games past +300 on 221 exceptional pairs, along with
one additional other game. It missed the ordering checks. Keep RMS
as the research comparison. A [comparison with SF18](experiments/E355-peer-transfer/RESULT.md)
found only 20 qualifying quiet pairs. On 399 primary contrasts,
RMS agreed in 76.44% versus 86.47% for current SF19. The ordering
reversed with another loss definition. [Checking all eligible pairs](experiments/E359-peer-criteria/RESULT.md)
retained the reversal. With the same loss rule, both engines agreed
on roughly 95% of comparisons both could judge. The tactical proxy does
not certify a rating difference or replace independent human judgment.

[Single corrections](experiments/E341-move-response/RESULT.md)
exposed a different risk. Correcting a major mistake at a fixed
root lowered the E315 direct display in 105 of 6,966 interventions
below 2000. RMS never fell but rose less often than E313. These
are artificial scoring changes with the other roots held fixed.
[June attribution](experiments/E348-response-attribution/RESULT.md)
found 25 visible drops in 2,068 cases. The largest negative
contribution came from how E315 uses the second-largest loss.
The [constrained predictor](experiments/E353-monotone-loss/RESULT.md)
increased 2,242 of 2,242 raw estimates on fixed corrections. Its
error below 1000 rose from 307 to 438, ruling it out. A [narrower
repair](experiments/E360-loss-envelope/RESULT.md) prevented 12 visible
drops and created one. Both beginner bands lost accuracy.

[July strength estimates](experiments/E344-persistent-errors/RESULT.md)
failed both intermediate safeguards against E315. The three-game
adjustment saved 125 points of error below 800 and 74 at 800–999.
It cost 19 at 1400–1799. The 147-point error there still beats the
current SF19 Moves only formula's 159. The [risk filter](experiments/E336-direction-risk/RESULT.md)
let through only 36 cuts on 8,000 natural histories, five of them
unsafe on display. The [capacity check](experiments/E347-safe-capacity/RESULT.md)
rules out a simple shared weight adjustment for each group on June
while preserving the promised protections. Keep both raw and visible
checks against both baselines in future development.
[Time usage](experiments/E349-time-evidence/RESULT.md) reduced
error by about four points below 2000 against matched clock-free
models. Aligning mistakes with pressure did not improve on pace.
[Thinking time and choice predictability](experiments/E392-time-allocation/RESULT.md)
could support only 49 of 50 required pairs below 800. Its effect remains unknown.
Both full proposals still increased errors at 1400–1799.
[Smaller adjustments](experiments/E352-marginal-actions/RESULT.md)
reduced some overshoots, but even a 50-point cut can hurt when
the starting estimate is already too low. A [joint screen](experiments/E356-joint-safety/RESULT.md)
left too little room to reach either beginner goal even if every
cut were perfectly chosen. [Estimated ranges](experiments/E357-strength-ranges/RESULT.md)
missed 25 of the 45 lowest-rated players before rounding. Keep
both out of the comparison UI. [Adaptive training weights](experiments/E362-band-regret/RESULT.md)
preserved substantial beginner gains in June, but gave up 3 points
at 1000–1399 and 12 at 1400–1799 against the direct three-game
baseline. Of 521 visible intermediate cuts, 246 lowered estimates
already at or below target. Stop tuning weights on June.
[Six-game histories](experiments/E361-six-games/RESULT.md) ([explore the results](experiments/E364-history-limits/report.html)) reduced
intermediate errors by 12–13 points on a different June cohort.
Below 800 all 57 six-game estimates still ran high. The average miss
grew from 385 to 392. That group falls short of the 75-player minimum.
The [block comparison](experiments/E364-history-limits/RESULT.md)
found both three-game estimates too high for all 57. Even choosing
the best blend separately with hindsight leaves 343 points of error
for this band. Do not collect longer histories or change the defaults
on this evidence. [E370](experiments/E370-repeat-confirmation/RESULT.md)
required two triples to support a beginner estimate before lowering
B. All 12 reductions at 1000–1399 hurt and neither beginner band
retained half the improvement of a direct history fit. [Missing likely strong moves](experiments/E373-expected-choices/RESULT.md)
also failed to separate the groups reliably. Adding that feature
raised mean error at 800–999 by 1.88 points versus matched inputs.
The full adjustment further reduced 184 already low or tied
displays at 1000–1799. [Band-specific ranges](experiments/E374-inverted-ranges/RESULT.md)
covered 41 of 45 players below 800. The simpler pooled control
also covered 41. Only 30.6% of the weighted general sample would
see a range after the 800-point width limit. Keep both out of
the UI. [E376](experiments/E376-grid-coverage/RESULT.md) chose endpoints
on the display grid. It covered 41 of 45 below 800 and 278 of 322
at 800–999 with no withheld ranges. It increased interval cost
against the previous disagreement-based model at 1000–1399 and
1400–1799. The point estimate never moved. [E378](experiments/E378-grid-bound/RESULT.md)
rules out any choice in this grid that would maintain training
coverage and keep both intermediate costs as low as the control.
[E380](experiments/E380-tail-information/RESULT.md) improved the
combined loss below 2000 by 0.26% but worsened both beginner bands.
Stop tuning this grid and these signals.

[Repeated errors in training](experiments/E383-repeat-training/RESULT.md)
made one-game estimates less variable. Compared with E315, they
saved 40 points of error at 1400–1799 but cost 29 at 1000–1399
and 176 below 800. The average improvement of five points below
2000 conceals both failures. Reject this penalty.
[Exchanging the lists of predictions](experiments/E386-order-scale/RESULT.md)
attributed 3.83 of the 5.20 points saved to changes in the distribution,
including its center and spread. Ordering alone did little to
separate beginners from 1000–1399 players.
[Early choices](experiments/E388-opening-signal/RESULT.md) saved
0.39 points below 2000 against E315. The opponent's choices
alone saved 0.22. The player's own choices increased error by
1.72 below 800. Drop this approach.

[E340](experiments/E340-peer-perfect/RESULT.md) measured the original
failure mode directly in synthetic games. All 719 SF19 self-review
decisions matched the engine. E315 still produced a median estimate of
2050. RMS Peers rose on every supported self-review below 2000, but
at 3200 there were too few comparable players in the existing pools.
The extension can fall back to Moves only, which gave a median 2550
when SF19 evaluated SF18 moves. Keep first-choice agreement, supplied
account rating and inferred strength distinct. No precise human
rating is implied by perfect engine play.
[E369](experiments/E369-choice-evidence/RESULT.md) found no 90%
first-choice matches among 5,160 focal games. Allowing near-equal
moves below 2000 flagged 14 games with SF18 and 16 with SF19 in the
general sample. Only six qualified with both. Keep this measure
descriptive and separate from any exceptional performance label.
[E371](experiments/E371-comparable-loss/RESULT.md) compared both
loss tails. Requiring similar opportunities cut SF19 coverage by
11.12 percentage points. The broader comparison reached 72.26%
agreement on high performances and 77.56% on low ones across
builds. It also flagged the cleaner game low in 13 of 124 contrasts
below 800 with SF19. [E377](experiments/E377-broad-tails/RESULT.md) reproduced the
risk. In July 16 of 98 cleaner games below 800 were flagged low.
That exceeded the 10% limit. Withhold the label.
[Using peer groups](experiments/E381-peer-tails/RESULT.md) cut
the corresponding count to 6 of 98. At 800–999 it fell from 26
to 5 of 292. The change also dropped 155 previously useful lows
below 2000, including 105 at 1000–1399. It kept only 72.17% of
the lows supported by the tactical check. The minimum was 90%.
Keep both variants out of the product.
[Comparing the latest game with two earlier ones](experiments/E384-recent-comparison/RESULT.md)
produced the same direction with both engines for only eight of
1,070 players below 2000. The evidence cannot support a personal
trend or identify a single decisive move reliably.

[E336](experiments/E336-direction-risk/RESULT.md) tried to predict
unsafe downward changes. Only 14 of 2,317 June calibration players
received a cut. Five ended with larger errors and the model made no
progress below 800. [July](datasets/D026-fresh-confirmation/README.md)
has now been used for independent player comparisons. [E339](experiments/E339-peer-parity/RESULT.md)
verified numerical parity for a compact Peers reader with no further
search. [Isolated browser tests](experiments/E342-browser-peers/RESULT.md)
measured 17–44 ms first use on this PC. Review time with the
complete extension remains unmeasured for this candidate.

[E322](experiments/E322-weighted-histories/RESULT.md) showed why
the overall number can be misleading. A residual model saved 8.2
points of error overall but cost 4.5 below 2000 and further lowered
116 estimates that were already low or tied. Removing the extra
beginners from training did not fix the middle bands.
[Explore all 66 variants](experiments/E322-weighted-histories/report.html).
[E325](experiments/E325-population-histories/RESULT.md) repeated that
test on new players. Three-game error below 2000 fell from 167.9 to
162.3. The unrestricted fit saved 105 points below 800 and 71 at
800–999 but cost 15 at 1400–1799. For 391 players it lowered a displayed
estimate already at or below target. The one-game alternative hurt
both beginner bands. Keep the prior control. [Compare the 264 views](experiments/E325-population-histories/report.html).

[Peers](experiments/E324-peer-visibility/RESULT.md) needs a separate
decision. Of 39 ties in contrasting games, finer percentiles put 12
in the expected order, reversed 23 and left four tied. Keep the
display as it is. This mechanical contrast cannot substitute for
independent assessment of the moves.

[E330](experiments/E330-peer-quality/RESULT.md) tested Peers in
2,130 comparisons below 2000. The proposed blend fell 3.70 points
behind the E313 smaller-swing model. Weighting all large deficits by
their squares reached 66.31% agreement, against 63.90% for E313 and
59.90% for current SF19. [E335](experiments/E335-peer-confirmation/RESULT.md) later
confirmed the ordering gain on July players.
Correctly directed 300-point flags for exceptional games barely moved.
[Explore the comparisons](experiments/E330-peer-quality/report.html).

[E310](experiments/E310-engine-switch/RESULT.md) found a 300-point or
larger change on 27.3% of peer comparisons below 2500 versus 2.1% for
Moves only on the same games. Keep the engine fixed when comparing models.

[E311](experiments/E311-sf19-peers/RESULT.md) found an SF19-specific
accuracy model with a rule for lost endings scored 66.2% on tactical
comparisons versus 60.1% for current SF19 Peers. It tied Moves only
and passed the performance checks. It did worse than the account rating
for predicting later results. Test the cutoff and 852 further reductions
of already below-account estimates before considering a rollout. This
model is only in the [offline comparison](experiments/E311-sf19-peers/report.html).
The later Follow engine comparison excludes this E311 candidate.

[E312](experiments/E312-gradual-peers/RESULT.md) found 809 of the 852
further cuts also occurred with full accuracy. Gradual weighting kept
best moves from lowering estimates. At 75% adjustment it resolved 408
cuts and introduced 81, leaving 525. All three candidates failed subgroup
checks. The protective floor penalized 314 best moves. Keep all versions
in [research](experiments/E312-gradual-peers/report.html).

[E313](experiments/E313-narrow-peers/RESULT.md) tested five alternatives.
The .05 taper with smaller swings reduced further drops to 383 and kept
best-move penalties at zero. It scored 64.97% overall. All five missed
the 800–999 subgroup safeguard. The highest new score of 65.27% came
with inflated lost endings. Check exceptional games and fresh players
before deciding how much to compress ratings. [Compare locally](experiments/E313-narrow-peers/report.html).

[E314](experiments/E314-fresh-800/RESULT.md) followed 720 fresh players
starting at 800–999. The .05 rule with smaller swings passed the preset
checks on this sample. Its cleaner-game score was 66.92% against 58.79%
for current SF19 Peers. It stayed within the two-point margin against
the hard cutoff and reduced further drops from 300 to 139. Of 198
top-decile games, only 95 showed a gain of at least 300 with smaller
swings. Moves only placed 42 of the 95 tactically worse games in
exceptional pairs at least 300 above the account. Test a separate
performance indicator with blind judgments before changing the product.
[Compare all methods](experiments/E314-fresh-800/report.html).

[E315](experiments/E315-moves-recognition/RESULT.md) improved mean
absolute error against shipped SF19 Moves only by 93.5 points below
800 and 130.5 at 800–999 on the dedicated panels. It still displayed
a sub-800 rating only twice in 1,217 games and failed to protect
already-low estimates. [Explore the study](experiments/E315-moves-recognition/report.html).
The [local blind kit](../docs/benchmarks/2026-12-30-engine-retirement/BLIND.md)
is prepared with 48 pairs for three reviewers. No one was contacted.
Treat the legal checks as proxies and keep the human review pending.

[E316](experiments/E316-rating-spread/RESULT.md) found that widening
the estimates improved beginner errors but worsened both middle bands
even with three games. The unrounded peer percentile ranked the
mating game higher on 158 of 233 comparisons and just 28 of 66 when
matching results. Keep the two concepts separate. No candidate cleared
the release checks. [Compare histories](experiments/E316-rating-spread/report.html).

[E317](experiments/E317-beginner-intervals/RESULT.md) used 4,828 fresh
three-game histories and rechecked the correction on D018 SF19 scores.
After three games the board model's local range covered 91.5% in
general and 67.7% below 800. Only 19 of 1,000 general ranges were
narrow enough to show. On the earlier SF19 sample the correction
reduced average error below 800 by 28.4 points against E315, but
zero of 147 displayed below 800 and some already-low intermediate
estimates fell further. Keep the estimates and all three range rules
in research. [Explore the comparison](experiments/E317-beginner-intervals/report.html).

[E318](experiments/E318-sf19-bands/RESULT.md) trained classifiers for
four rating thresholds on SF19 evidence. In 1,200 fresh general games
the 835 extra beginner training cases improved calibrated band hits
from 627 to 629 versus E315's 632. The raw under-1000 rule gave 81
incorrect alerts among 91. After calibration, it found only 42 of 577
beginners in the expanded sample. Keep the cap and confidence display
out of production. [Explore cutoffs](experiments/E318-sf19-bands/report.html).

[E319](experiments/E319-history-confidence/RESULT.md) found smaller
general errors at six games with board evidence, but no confidence
claim passed. [E320](experiments/E320-terminal-draw/RESULT.md) found
two tiny raw Moves only changes, zero Peers changes and zero displayed
changes across 5,160 games after scoring insufficient-material draws
at half a point. This does not explain the reported static rating
on these games. Bot reviews remain outside this evidence.

[E321](experiments/E321-sf19-histories/RESULT.md) trained directly
on three games and tested 877 new players. Error fell from 400 to
193 below 800 and 284 to 142 at 800–999 against the E315 average.
Both intermediate bands got worse and 149 general estimates already
at or below the account rating fell further. Repeated tactical mistakes
were more common among beginners but added little predictive value.
The under-1000 alert found 24 of 194 natural beginners. Estimated
precision was only 31% after weighting. Keep the models and caps in
[offline research](experiments/E321-sf19-histories/report.html).
Test training weights before another fresh confirmation sample.

## Compare your own games

Open a reviewed game and choose **Settings → Developer tools → Engine**.
The table shows White and Black side by side. Selecting a view keeps
the current analysis. The selection persists.

1. Choose **Follow engine**. **18 NNUE** uses the regular ratings with
   the existing evidence warnings. **19 Lite** uses the experimental
   ratings below. The highlighted rows show which build supplied the scores.
2. Choose **Peers** for one-game performance relative to similarly rated
   players. SF19 uses RMS Peers (E335). For missing ratings, sparse
   references or ratings outside 400–2497, look for a Moves only fallback.
   **Moves only** tests E315 on SF19. It estimates Lichess blitz strength
   using this game's decisions and time control. Click the estimate to see
   any 3+0 assumption. Neither model uses a three-game history.
3. Switch builds in **Compare engines** and wait for the review to finish.
   This changes the regular engine setting and runs the normal analysis.
   You can also switch in **Settings → Engine**. Compare SF19 current and
   SF19 test on identical inputs. Then compare with SF18. Accuracy always
   uses the published formula with each engine's own evaluations.
4. Only the last completed summary per build for the open game stays in
   memory. Changing mode hides ratings from the other mode. Changing games
   or reloading clears the comparison. The normal engine and rating settings
   persist and normal reviews can be saved. Test numbers stay out of storage.
   Choose **Current** to turn off the comparison and restore your preferred
   build and mode separately. [Scope and example](promotions/P014-follow-engine.md).

The other views remain available.

- **Current** shows today's estimate using your regular rating setting.
  Peers measures this game relative to similarly rated players.
  Moves only estimates Lichess blitz strength without the account rating.
- **Preview** keeps the scoring and adds method labels and warnings.
  Click either estimate for details. Look for an explanation when the
  estimate equals the recorded rating or the two sides use different methods.
- **Model test** estimates strength from moves and optional clock data
  using the experimental E284 model. Compare it directly with **Moves only**
  in the table. The signed difference compares Model test with **Current**,
  which can instead be Peers. A larger number does not establish accuracy.

**Model test** automatically collects missing Stockfish 18 scores with one
local worker after the review finishes, including on saved reviews. The
progress bars turn into estimates when ready. Choose **Cancel comparison**
to stop or click **Retry** on an estimate to try again. In Current or Preview,
**Calculate comparison** can still fill the table on demand. Extra scores are discarded
on changing games, restarting analysis or closing the tab. Return to
**Current** to restore the usual display. Change the actual Stockfish build
or regular rating method under **Settings → Engine** without turning on Follow engine.
See the [22-review check](promotions/P013-developer-rating-comparison.md#owner-comparison-check)
for the figures from the extension. In the SF19 queen-loss example, Model test
is 500 below Current and 300 above Moves only. Use Moves only as the baseline
when comparing strength estimates.

[Open the current offline comparison](experiments/E307-rating-details/review.html)
in a browser from the local checkout. Select either player’s
proposed estimate. No download, installation or login is needed.
The same game stays selected when you change reviewers.

**Recommendation for review** — keep the two calculations. Show
“Peers” or “Moves only” by each estimate. Keep first-choice counts,
the recorded rating and any fallback explanation in details. Show
“Too short” below ten decisions and “Limited” for the SF19 peer
condition. Keep the recorded rating unchanged. The two display
rules and the wording still require a product decision.

## Five cases worth reviewing

1. **3200 · Stockfish 18 moves**. Begin with Stockfish 19 Lite.
   Open White's 2600. Change the engine to Stockfish 18 NNUE.
   The same moves now yield 3150. Both chose Moves only because
   the 3200 header had too few peers. Selecting Moves only directly
   preserves each value. The example uses hypothetical ratings.
2. **3200 · Stockfish 19 moves**. On this second line, even 29 of
   29 matches give 2900. A particular search does not define an
   Elo floor. [Both directions](experiments/E307-rating-details/RESULT.md).
3. **Early queen loss**, SF19 Lite. The current peer number is 1600
   against a recorded 1500. Select Limited to see the issue, then
   switch to Moves only for 800. [Trace the arithmetic](experiments/E301-short-reviews/report.html).
4. **No rating**. The bot converter supplied no Elo. Compare the
   1500 examples with the same moves and a supported rating.
   The [first prototype](experiments/E305-rating-preview/review.html)
   also includes separate fallbacks with one player's rating missing.
5. **Mate in two moves**. Both settings withhold a number in the
   proposed design. Decide if the short-game explanation is useful.

## Decision record

| Question | Strongest evidence | Remaining work |
|---|---|---|
| Did the rating freeze? | [E299](experiments/E299-independent-ranks/RESULT.md) found 388 matches to the rounded recorded rating in 5,160 games. None of 1,720 players got that match three times. [E387](experiments/E387-account-matches/RESULT.md) found 3/7,201 such matches below 2000 for current Peers and zero for current Moves only. Repeated numbers were more common with the candidates | The original game, version and settings are unknown |
| Which performance method orders games better? | The earlier [F043](findings/F043-independent-ranks.md) comparisons failed. In [E469](experiments/E469-july-mate-audit/RESULT.md) RMS Peers scored 65.74% versus 58.22% for current SF19 Peers on 3,803 July pairs below 2000, counting ties as half. [E359](experiments/E359-peer-criteria/RESULT.md) found the preference depends on how quality is defined | Compare RMS offline. Require independent judgments before calling a game exceptional |
| Would a perfect game return 3200? | [E340](experiments/E340-peer-perfect/RESULT.md) saw all 719 first choices match while median estimated strength was 2050 for E315. The reference thins out above the studied bands | Show the engine, match evidence and support separately from strength. Do not assign a precise human rating based on matching moves |
| Can a low flag describe someone's own bad game? | A global comparison can highlight the player's usual level. [E377](experiments/E377-broad-tails/RESULT.md) flagged the cleaner game low for 16 of 98 July pairs below 800 | [E381](experiments/E381-peer-tails/RESULT.md) cut this to 6 of 98 but retained only 72% of useful lows below 2000. Withhold both labels |
| Are beginners protected? | [E304](experiments/E304-under-800/RESULT.md) found 120 large peer estimate rises in 120 qualifying cases among 1,217 new players below 800. Moves only often fell | Avoid a universal correction. Check beginner and intermediate groups separately |
| Can a single game predict strength? | [E303](experiments/E303-beginner-evidence/RESULT.md) lowered general mean absolute error from 293 to 230 on SF19 and 290 to 229 on SF18. It lowered 173 and 197 already-low or correct predictions. No useful range passed | Reject the substitution. Preserve account strength and separate game evidence |
| Does additional history safely fix beginner estimates? | [E344](experiments/E344-persistent-errors/RESULT.md) saved 125 error points below 800 in July at a cost of 19 points for 1400–1799. [E370](experiments/E370-repeat-confirmation/RESULT.md) still hurt every changed player at 1000–1399 in June | Keep the three-game E315 control for research. Do not lower estimates automatically |
| Would a range be trustworthy? | [E376](experiments/E376-grid-coverage/RESULT.md) met the measured 85% coverage floors, but mean width was 764 points. The lowest band has 45 of 100 required displays | No range has cleared coverage, support and usefulness checks together |
| Can the default build switch safely? | [E382](experiments/E382-full-reviews/RESULT.md) confirmed three rollbacks with real engines, even on a simple rating-mode change. [E368](experiments/E368-browser-identity/RESULT.md) found secondary verification could use a different build | Protect stored primaries, bind checks to their original build and preserve read-only history before changing the default |
| What would a player see? | [E307](experiments/E307-rating-details/RESULT.md) verified the revised overview, details, timing and search parity | Review warning scope, wording and discoverability. Check comprehension, accessibility and translations before release |
| Is the rating change ready to release? | [Local independent review kit](experiments/E296-protect-strength/review.md) prepared. Zero reviewer judgments claimed | Owner review before general rollout. Separate approval required for recruitment, distribution and handling returns |

## Limits and review

[E308](experiments/E308-protected-corrections/RESULT.md) tested
conservative single-game reductions where models strongly disagree.
Each engine still reduced an already-low or equal displayed value.
The sample bound rules out reaching the beginner target by adjusting
this class of thresholds. Retain the published estimate.

[E306](experiments/E306-match-rate/RESULT.md) found the fraction
of first choices ordered tactical pairs less reliably than Moves
only on both engines. That ruled out recommending the first
prototype's headline. The proposed warning would withhold 309 of
3,600 peer estimates in the unstratified sample and 78 of 441
below 800, including 40 already below the rounded account. This
prevents an overconfident comparison in either direction. It does
not prove a change in player understanding. The test did not cover
short games or SF18's depth-based peer comparison.

[E309](experiments/E309-depth-context/RESULT.md) separately tested
the default SF18 depth-16 calculation. Of 171 qualifying endings,
71 peer estimates rose at least 100 and 59 fell. Its accuracy curve
still measured losses where the engine reported zero expected
points. Keep the late-game warning specific to SF19 peer estimates.

The [comprehension protocol](experiments/E287-decision-evidence/comprehension.md)
and [blind coordinator guide](experiments/E296-protect-strength/review.md)
address different questions. Do not give the offline explanation
or these results to independent reviewers before the task. Use
[the revised local plan](experiments/E307-rating-details/review.md)
for design review. No invitations or review data collection authorized.

The earlier independent panels [D018](datasets/D018-independent-ranks/README.md),
[D019](datasets/D019-beginner-evidence/README.md) and
[D020](datasets/D020-under-800/README.md) add 10,037 distinct games
across the three questions. Running two engines and reusing cases
does not increase this count. These are selected Lichess blitz
samples, not a census of extension users. No data from a user's
installation were needed. The [full count](RATING-COVERAGE.md)
extends through D026.
