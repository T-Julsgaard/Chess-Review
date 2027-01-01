# E346 · Legal alternatives and beginner habits

2027-01-01. Development only, no production scoring or new engine work.

## Question and separation

June E344 reduced beginner errors but worsened both intermediate
bands. More aggregate counts of repeated errors gave little extra
information. Earlier choice experiments (E015–018 and E281) assessed
engine-conditioned human choice or accuracy. E290 used summaries
of board habits. Here we learn how choices differ across strength
groups *conditional on the available moves*, without evaluating
every alternative with an engine. Test if this supplies additional
strength information beyond identical SF19 and E344 inputs.

Use D025 June fit and calibration only. Public source guard D001 and
D002, purpose train, pinned E281. Require E325 source reconstruction,
selection, exact order, receipt, membership and paired observation
bindings and E344 fit and replay. No July or August player evidence
or numerical results are inputs. Earlier E325 August findings and
the E344 June failure informed this design. The same June calibration
sample is exposed. It can reject this idea or motivate a future
locked replication, never authorize deployment.

## Policy and estimation

Each nonforced focal decision supplies every legal move, one chosen.
See [features](choices.md). Use only legal board and prefix information
available at that decision, never future moves or realized captures,
names, time, results, game ratings or engine judgments as policy
inputs. Training labels are one of below 1000, 1000–1799 and 1800–2499
from the first pregame rating. Fit a separate conditional softmax
per band. Each selected move contributes one negative log likelihood.
Begin from zero. One pass of stochastic gradient ascent on log
likelihood with learning rate 0.12 / sqrt(1 + previous steps / 2000)
and L2 gradient penalty 0.0005 times the current coefficients. Average
post-update weights over the final ceiling-half of that band's steps.
No convergence or optimality claim.

Hash each zero-based D025 features row index with SHA-256 after
prefix E346 and a colon. Sort by first unsigned big-endian word,
assign by its low bit. Keep all three games of a player in one fold.
For each of 10,445 fit histories use only policies learned on the
other half. For 2,317 independent calibration histories use the
same deterministic routing, without updates. Record coverage and
player-averaged log probability relative to uniform for each policy.
The group label selects a training policy only. Every scored player
gets all three policies irrespective of rating.

Build 12 features using log probabilities relative to uniform.
Pool by decision across games. Include means for each policy,
below-versus-middle and high-versus-middle gaps, total lower gap,
early and late lower gap sums divided by their decision counts plus
five (split before ply index 20), fraction of strictly positive lower
gaps, minimum and maximum per-game mean lower gap and number of
games with a positive mean. Fit E322's unchanged residual booster
on all 10,445 histories with unit weights, E344 P's 198 features
and these 12. Compare to the frozen P tree directly. Compare both
to the mean of three E315 estimates B, shipped Moves only using
the same SF19 observations, and E321 H for beginner retention.

Primary is E344's same mixed unit-penalty partial move toward the
augmented tree, fivefold out-of-fold on calibration, with E344 seeds
and full calibration rules also saved. Require exact reproduction of
B, H, shipped, P and the E344 primary control on these rows. Report
plain augmented versus P and partial augmented versus partial P with
5,000 paired fixed-mix player draws, seed 322. Summarize raw and
displayed error, signed bias, cuts, overshoots, harmed and helped
players including already-low cuts by group.

## Decision and resources

Keep all E344 development gates against B including zero further
cuts. Also require no worse displayed MAE against B in either
1000–1399 or 1400–1799, no loss in either raw or displayed MAE there
against the shipped formula, and a positive point gain below 2000
over the E344 partial control. Report the visible comparison to
shipped separately. Use the same players for every paired comparison.
No substitutions or alternate hyperparameters after seeing outcomes.

Run synthetic controls first. One CPU per run. Pilot 36 fit games,
estimate both passes plus 3 minutes for boosting. Stop before scaling
if projected total including admission exceeds 90 minutes per run.
Stop on disagreement, missing observations or invalid inputs.
Use two cleanly separated runs, main and committed export, retain
identical aggregate, fitted model including the six policies, and
compact per-history policy summaries in compressed form for guarded
reuse, at most 64 MiB total per run. Expect less than 10 MiB.
Never retain per-choice matrices. Rebuild through the E325 cached
June frames and E297 exclusion roster using replay.ps1 -Task train.
Record exact inputs, method, version, environment, commands and costs.
