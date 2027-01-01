# E400 · Could rating drift explain the three-game errors?

2027-01-01. Diagnostic on previously used June fit histories. Freeze
before measurement. [E399](../E399-score-response/RESULT.md) ruled
out monotone protected reductions from two existing forecasts on
game three. Test whether the choice of which observed rating to use
could account for the conflict between beginner gains and middle-band
losses on three games. Stop tuning thresholds on exposed examples.

## Design

Repeat the E399 D001 D002 training admission with the verified E281
source and the E396 and E398 aggregate checks. Require the exact E399
estimate projection, fit membership, artifacts and receipt. No new
engine work. Use all 10,000 general D025 June fit players and show
the 76 and 369 targeted histories separately. Use the same below 800,
800–999, 1000–1399, 1400–1799, 1800–1999 and 2000–2499 groups as
E399, by game-three pregame rating. Repeat general groups by the
first rating as in E344. Never regroup by a best-fitting label.

B averages the three E315 direct forecasts. H is the frozen E321
plain estimate of the three games, not the E344 weighted model.
Both are prefit outside D025. S and direct use game three alone
and provide context. Apply the 50-point grid only after averaging.
No predictor sees ratings or results. Report raw and displayed
errors against the unrounded target.

## Partial identification

For each person, permit any real target between the lowest and
highest of the three pregame ratings, including values never actually
recorded. This is deliberately favorable to the rating drift
hypothesis. It does not bound latent playing strength or variation
outside the observed range. Histories can skip intervening games.
Do not infer provisional status, improvement or causal effects.

* For each forecast report the minimum possible absolute error
  (distance to the interval), game-one and game-three errors, signed
  bias on game three and overestimates of 300 or more even against
  the highest rating. Count overestimates of 300 or more against
  game three too. The primary check asks if even the best label can
  remove half the game-three displayed MAE for B or H in each
  beginner group.
* For B → H compare error using the **same** target for both models.
  The difference |B−y|−|H−y| is monotone in y for a fixed pair,
  so evaluate both endpoints per person. Average the lower and
  upper gain bounds. Positive minimum means improvement throughout.
  Negative maximum means loss throughout. Count cuts of an already
  low or tied B against game three and against **every** possible
  target, and count unavoidably worse predictions. Validate the
  bounds against every observed rating. This is a separate question
  from the best label for one model.
* Report player counts, median and 90th percentile observed spans
  (nearest rank), band crossings, and results restricted to ranges
  of 25 points or less, half a display step. Preserve small groups
  as descriptions, never as independent confirmation. No selection,
  threshold tuning or population inference. If the beginner error
  survives, focus on the forecasts and evidence instead of replacing
  the label. If middle harm survives, track it separately.

## Verification

~~~powershell
$d = 'research/experiments/E400-rating-drift'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

Run the frozen source in two sequential clean exports, one logical
CPU, 6 GiB Node heap, expected 1–3 minutes per export, 15 minutes
maximum each. Stop the command to interrupt and rerun both exports
at that revision. Require matching scientific records, results and
receipt hashes. Retain aggregates and digests only, under 8 MiB.
No production change.
