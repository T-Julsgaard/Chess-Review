# E330 · Can Peers separate exceptional performances without exaggerating routine games?

2026-12-31. Freeze before any new SF19 observations in D025.
Research only. Reuse D025, [E325](../E325-population-histories/plan.md)
and [E324](../E324-peer-visibility/RESULT.md). Peers measures the
performance of a particular game relative to comparable players.
E325 separately evaluates estimation of the player's rating.
Never use a known account rating as evidence that a performance
estimate improved.

## Reasons and main question

E314 saw better tactical ordering at 800–999 with .05 weighting and
smaller swings. E324 found that extra displayed percentile precision
reversed several close pairs. Do not select tie-breakers. Ask if a
larger, less selected reference and a game quality measure less
sensitive to a long stretch of routine moves can improve the existing
candidate below 2000, including in games with the same result.
Compare both to current SF19 Peers.

## Fixed design

Use the identical games and nonforced focal decisions as E325 from
guarded D001 D002 admission. No new searches. Preserve complete player,
membership, engine and artifact checks. June general fit players only
supply the new reference. Include all their three games at the
contemporary pregame rating and unit weight. No supplements in the
reference. Preserve Gaussian bandwidth 200 and E313's .05 opportunity
weighting and softened point display. Use the actual 50-point grid,
including display caps. Never search for a weight or threshold on
August data. Evaluate on August once E325 and E330 training have
both been independently reproduced and locked. No evaluation
changes after seeing either August study.

Compare fixed scores for each focal game.

1. Current SF19 Peers (WDL) and the frozen E313 .05 smaller-swing
   estimate, both exactly as in E324. Also show the account control.
2. Fresh reference with the same soft .05 arithmetic quality.
3. On the same fresh reference compute quality as 100 minus the
   weighted root mean square of the existing per-move quality
   deficits. This emphasizes larger drops and still gives a perfect
   move no deficit. Use E313 .05 weights in numerator and denominator.
4. Subtract the average of the three largest weighted deficits from
   100. Pad with zeros if necessary. Use the matching transformed
   reference. This captures rare severe events with no later dilution.
   Check bias by game length explicitly since longer games have more
   opportunities for such events.
5. Average the original .05 quality and the three-largest score, using
   that same average on the reference. This is the single primary
   experimental treatment. Compare to frozen E313 on the same players.
   The other treatments clarify the mechanism and cannot replace a
   failed primary. No tests select between them.

Test every candidate against the public contextual math and require
at least 20 effective peer sides for all methods. No fallback.
Require deterministic checks for missing support, zero total weight,
perfect moves never lowering quality, exact source score parity,
tie handling and observed scores on both sides of display boundaries.
Report computational burden separately from the cost of engine search.

## Independent outcomes and interpretation

Follow E324's fixed tactical pair selection, with no access to the
compared predictions, ratings or engine hints. Largest legal-audit
adverse-rate gap at least 5 percentage points, cleaner first. One
pair per player. Credit 1, 0.5 or 0 for higher, equal or lower
displayed rating. Report cleaner wins, ties, losses, weighted credit
and paired differences. Show same-result, exceptional, mate and
realized-material comparisons separately using E324 pairIndices.
For each method report the fraction of stronger games ≥300 above
the rounded account and weaker games ≥300 below, and opposite
flags in either direction. Show account matches, triple ties, and
swings of at least 300 in all supported games by decision count
(10–19, 20–39, 40+) and overall. Repeat ordering and tail checks
with each player's initial rating held fixed throughout the triple.

Use inverse sampling weights, group by first-game rating and keep
the targeted supplement in the expanded below-800 group only. Report
general, below 2000, under 800 natural and expanded, 800–999,
1000–1399, 1400–1799, 1800–1999 and 2000–2499. Use E324's 5,000
paired draws with fixed stratum sizes and seed 324. One observation
per player for each pair interval. Do not treat different comparisons
or games within a player as independent. Report all support shortfalls.

Require all checks below to justify **independent follow-up**.

* At least 500 supported contrasts below 2000, effective n ≥ 300,
  at least 150 same-result and 75 exceptional pairs and ≥95%
  weighted support in each. Primary actual-rating weighted gain over
  E313 has lower 95% limit above zero, positive fixed-rating gain,
  and no decline in actual same-result or exceptional ordering.
* No loss above two points of percentage agreement at 1000–1399 or
  1400–1799. Positive ordering gain against current SF19 below 2000.
  Require no increase above one percentage point over E313 in
  opposite tail flags overall or exceptional. On exceptional pairs
  the combined rate of correctly directed 300-point flags (mean of
  both sides) must improve. No increase above two percentage points
  in 300-point swings overall or in any length bin. Require ≥100
  supported games per bin. Treat missing checks as unresolved.

No release claim. A legal audit can penalize voluntary sacrifices and
miss strategic errors. Game length and difficulty can confound these
comparisons. Independent blind review of quality remains necessary.

## Reproduction

Use independent committed exports for reference construction and
evaluation. Separate scripts and receipts from E325 development.
A 36-game smoke test precedes extraction. Allow two hours and
128 MiB compressed evidence per role, one process per export.
Expect a few minutes per pass with cached observations. Store the
new reference and anonymous aggregate output with digests, code,
seed, engine configuration, roles, timings and environment.
Verify main and repeat byte parity at each stage. No runtime changes.
