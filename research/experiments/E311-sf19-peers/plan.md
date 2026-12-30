# E311 · Dedicated Stockfish 19 Lite performance comparison

2026-12-30. [E310](../E310-engine-switch/RESULT.md) found large peer changes
below 2500 without method switches. [E302](../E302-zero-opportunity/RESULT.md)
identified apparent gains after a decisive loss. [E282](../E282-rating-models/RESULT.md)
showed how shrinking adjustments can make estimates look frozen. Test whether
a peer distribution learned directly from 19's displayed quality separates
better and worse games, independently of whether it predicts future strength.
No production change, new downloads, reviewer contact or locked scores.
Use the same local main workflow as E310 because no isolated research checkout
or dedicated branch exists. Freeze this plan and code before scoring.

## Fixed recipes

Use [D004](../../datasets/D004-rating-prefix/README.md) training only, 2,850
games and 5,700 sides. Each side has weight one. Gaussian peers with 200-point
bandwidth, minimum effective count 20, midpoint ties, regularized percentile
and published rating transform, clamped to 0–5000 and rounded to 50. Use only
nonforced decisions and the same fixed 20,000-node 19 Lite best and played
scores. No 18 scores, extra engine pass, clock, game result or tuning. Fit
three distributions with the same rows.

* **WDL refit** controls for the new pool using the existing win/draw/loss statistic.
* **Accuracy** uses the displayed mean from the public centipawn and mate
  formula evaluated on 19's scores. Only its peer distribution is fit.
* **Ending rule** uses the same accuracy, omitting a final run of zero best
  WDL expected points only if the E302 strict condition holds and at least
  ten nonforced decisions precede the run. The drop immediately before it is
  retained. Require at least three trailing decisions, at least one quarter
  of all decisions, and a drop from ≥.35 to ≤.10. All earlier zero turns,
  recoveries and other cases stay in the score. Apply identically to peers.

Compare to **shipped SF19** and unchanged **Moves only**. Never silently
omit a failure. Record peer coverage. Use the existing Moves only fallback
on insufficient support and fail the peer screen for any missing support.
The internal percentile and the implied rating are distinct outputs.
Do not score a contextual estimate against the account number it consumes.

## Development screens, fixed before running

Use all 900 D004 validation games. Check the original 130 same-band displays.
Report peer deciles, extreme ranks and average quality prediction CRPS
against an unconditioned empirical distribution for **each statistic on
its own scale**. Seek ≥5% lower CRPS with positive lower 95% bound,
resampling games with both sides. No comparisons of raw CRPS across scales.
Compare the implied continuous rating against the recorded rating alone
and shipped 19 for the 150 designated players with a later result. Logistic
log loss with half credit for draws must improve by ≥.01 nats over both,
lower 95% bounds positive and no Brier harm to support further strength
testing. These two secondary diagnostics cannot qualify a performance model.

Use [D017](../../datasets/D017-longer-history/README.md) development,
disjoint from fit, first three games each for all 2,215 focal players.
Reuse E298's engine-free legal tactic audit and E293's contrast. Per player
take the largest gap in tactical error rate if at least five percentage
points, ties resolved in chronological order. Expect 1,179 pairs. Primary
score is how often the cleaner game ranks higher by displayed estimate,
half for ties. For each of Accuracy and Ending rule require ≥3 percentage
points gain over each of shipped and WDL refit, positive lower bounds with
four Bonferroni-adjusted comparisons (98.75% two-sided intervals). Also
report unchanged Moves only, retaining the account number, same-result
pairs, unstratified and the five existing starting bands. Require no drop
over two points versus shipped on any of those subsets with ≥30 pairs.
Smaller cells are unresolved. Use all eligible cases without optional
stopping. 20,000 deterministic paired bootstrap draws per contrast, seed
311, one unit per focal player or D004 game. At this size small differences
can remain unresolved. All evidence is previously exposed development data.

Check strict endings separately with ten prior decisions, comparing each
method to its own prefix. Verify E302's 326 eligible general games and
326 large shipped rises. Require ≥75% fewer rises of 100 or more in the
full panel, at most 10% new falls of 100 or more versus prefix, and no
increase over two percentage points in same-band frequency for the
unstratified group. Report already-low shipped values lowered again and
large shifts in either direction. A mechanically fixed prefix is no proof
of better play. A tactic proxy can penalize sacrifices and miss strategy.
Assessments from independent reviewers remain absent. Never promote
on these screens. All qualifying candidates need fresh blinded evidence.

## Reproduction

Run D001 D002 train preflight in the pinned source root before using the
guarded D004 and D017 readers. Bind to the original score and dataset hashes
and check legal counts and order. Fit before validation. Only training and
validation D004 SF19 and the admitted D017 first-three SF19 file are read.
Retain two reproducible run records, receipts, output hashes, compressed
fitted peers and aggregate results. No game rows in reports. Repeat from
a clean committed export. Use up to three tactical audit workers per run,
two runs maximum. Start with synthetic checks. Based on E298 and E302,
allow 3–10 minutes per run, under 2 MiB of retained outputs per run plus
the temporary verification export. No new Stockfish searches.
