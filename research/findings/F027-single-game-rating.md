# F027 · Predicting recorded blitz rating and interpreting one performance

2026-12-29. [E282](../experiments/E282-rating-models/RESULT.md) and its
[held-out comparisons](../experiments/E282-rating-models/results.json)
support two improvements on the registered Lichess blitz samples. The
[study](../experiments/E282-rating-models/plan.md) fixed the comparison
and required a fresh, player-disjoint test and clean replay. Both passed
for the following narrow claims.

- On 1,350 games with clock annotations the SF19 and SF18 moves-only
  candidates reduced MAE by 53.07 [41.93, 64.00] and 47.85 [36.75, 58.82]
  rating points versus production. Both exceeded the 25-point threshold
  against same-data refits as well. Confidence intervals are 99.5%.
- Peer quality CRPS improved by 12.4% on 1,350 games and 13.5% on 675.
  Effective peer counts fell below 20 for some players. Independent
  calibration in the tails remains open.
- Inconclusive for the displayed adjustment. On 450 disjoint later games
  neither method beat retaining the recorded rating by the required .01
  nats with a positive lower bound. Stronger persistence claims need
  fresh, chronologically separated performance evidence.

Do not promote. Both candidates made larger errors at 2200+, the top
test rating was 2714, and missing clocks caused extreme extrapolation.
The [D004 lineage](../datasets/D004-rating-prefix/README.md) covers
public human blitz games only. The original bot case remains unverified.
Retire these test roles to development. Require fresh coverage of clock
gaps, extreme ratings and method boundaries before revisiting adoption.
