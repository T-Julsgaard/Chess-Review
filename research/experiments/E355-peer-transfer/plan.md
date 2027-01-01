# E355 · Do SF19 Peers rankings transfer to an SF18 criterion?

2027-01-01. Retrospective research on D018 only. E335 motivated checking the locked E330 RMS ranking beyond a legal-move proxy. Test the frozen E350 asymmetric transform separately. No fitting, changes to analysis or additional searches.

## Evidence and limits

Use E299's 5,160 paired July 2026 games, 1,720 players with three games apiece under a single clock and distinct opponents. Use its test preflight, raw frame reconstruction, exclusions through D017, player and game membership, engine settings, full-history legality and signed-off input hashes. Verify both 20,000-node archives. Require consistency for repeated unrestricted and played-move searches within each engine.

Check the E313, E330 and E350 training and replay evidence. Verify zero account and game overlap with the entire hashed D025 roster, including June fitting and calibration, before scoring. The E297 prior roster excludes the public and fresh baseline participants through D016 and E299 additionally excludes D017. Peer tables do not themselves carry identity keys. Disjointness for older controls relies on registered exclusion provenance. The shipped and E313 references can share historical inputs. E330 fresh, RMS and E350 deliberately share their June reference, with E350 using the exact RMS percentile. These are paired comparators, not independent replications.

D018 was already used in earlier research. The target uses a distinct frozen SF18 search stream. The builds share chess logic, positions and evaluation conventions. In particular WDL is related to SF19 scoring. Search disagreement, finite budgets, an opponent's errors and forced tactics can affect this proxy. This cannot establish human preference, true game strength, independent confirmation or that SF18 should be shipped.

## Contrasts, specified before scoring

Only focal, nonforced decisions count. For each SF18 root, use 1/0 for winning/losing mate and (wins + draws/2)/1000 otherwise. Record an opportunity when best expected score is at least .10 and an incident when best minus played is at least .10. A severe incident is a loss of at least .30. Use the incident count divided by opportunities, without squaring, averaging loss magnitudes, or using the public move-quality curve. At least ten opportunities per game. A game with fewer remains in the attrition report.

Select one pair from each triple by largest absolute incident-rate difference of at least five percentage points, ties chronological. **Primary** requires the larger number of decisions and the larger opportunity count each at most 1.5 times the smaller, and at most 15 percentage points between opportunity fractions. The game with fewer incidents per opportunity is the cleaner member. Finalize selections before loading SF19 observations or looking up rating estimates. Never replace a pair that lacks peer support.

- Use this same primary pair for equal-result, severe (at least one severe incident in the other game), quiet (neither game with a severe incident), and broad-tail subsets. The latter requires a gap of at least ten percentage points, zero incidents in at least 20 opportunities for the cleaner member, at least two incidents for the other.
- Independently repeat selection without the balance filters. For a curve sensitivity, repeat balanced selection with fixed expected score logistic(0.5 × pawns) for non-mates in place of WDL, using the same incident definitions. Neither sensitivity changes primary membership.
- Compare the original E324 legal-audit pair separately. Partition SF18 primary pairs by legal adverse-rate gap on those exact games (agrees by ≥5 points, opposes by ≥5 points, or neither). Also report exact pair and direction overlap. No legal audit condition determines SF18 primary selection.

## Estimates and reporting

Use E350's exact build function and E330 common eligibility for shipped SF19 Peers, E313 fiveSoft, E330 fresh and RMS, and E350 tail. At each game use the actual account and separately the first rating throughout the triple. Require support for both games in both modes, with no moves-only substitution. Report unavailable counts and coverage. Compare displayed ratings with half credit on ties. Show clean wins, ties, reversals, unrounded separation, account-centered separation and ±200/300/400 flags relative to displayed account. Keep cleaner high, other high, other low and cleaner low separate. These are relative signals only.

Primary sample is the general draw below 2000 by first rating. Also show the full 1,200 general players, all 1,720 including targeted supplements, general-only bands and bands including targeted players. Use separate 1000–1399 and 1400–1799 checks. Equal weight per player, no interpretation of the combined mix as population prevalence. Use E324 paired player resampling (5,000 draws, seed 324, two-sided central 95%) for the general-under-2000 comparisons. One player contributes at most one pair per contrast. Keep draws unstratified in this general draw. Intervals describe sampled players conditional on selection and fitted references. Only RMS versus E313 on primary actual-account ordering is the main comparison.

## Frozen screens

A result is unresolved without at least 200 supported primary pairs, 60 equal-result, 40 quiet and 100 fixed-curve pairs in the general draw below 2000, plus 60 primary pairs per intermediate band including supplements. Require ≥95% common support for each checked cohort and an available primary interval.

- **RMS transfer** requires a strictly positive lower bound for primary actual-account ordering gain over E313. Require no ordering loss versus E313 and shipped on primary pairs under both account modes, no more than two percentage points extra reversals versus E313, and at most two points ordering loss versus E313 on equal-result, quiet, curve and both intermediate checks in both modes. Misses fail transfer. Fresh separates a reference change from an aggregation change descriptively.
- **E350 secondary** additionally needs 30 supported broad-tail pairs below 2000, ≥95% common support there and a positive actual-account lower bound for improvement in cleaner high minus other high at +300 against RMS. In both modes require more cleaner highs on broad tails, at most 0.5 percentage point additional other highs on primary and broad tails, and no primary ordering loss versus RMS. Low flags must remain exactly unchanged. Thin evidence is unresolved. This separate diagnostic cannot rescue an RMS failure or select a threshold. Its interval and other secondary comparisons are descriptive and unadjusted.

No positive outcome authorizes production changes. No retuning here. Record separate main and replay runs from the same commit, one CPU, no searches. Require matching aggregate hashes and a pilot projected full pass below two hours per engine. Store ignored receipts and aggregate reports without game or player identities.

~~~powershell
$frozen = git rev-parse HEAD
$study = 'research/experiments/E355-peer-transfer'
node --test --test-concurrency=1 "$study/*.test.mjs"
& "$study/replay.ps1" -Stage main -Revision $frozen
& "$study/replay.ps1" -Stage replay -Revision $frozen
~~~
