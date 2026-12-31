# E322 · How much of the intermediate loss came from beginner weighting?

2026-12-31 · [Interactive comparison](report.html) · [Plan](plan.md) · [Rules](rules.md) · [D024 sample and recovery](../../datasets/D024-history-calibration/README.md)

**Keep the E315 research reference.** No combination retained half the
beginner gains while protecting the other bands and avoiding further
cuts. Changing the weight explained part of the damage to intermediates.
At zero weight their error was still 27.3 points higher than E315
[18.8, 36.0]. The underlying history fit also needs work.

## Same training players, six weights

The trial predicts the recorded pregame rating at the start of three
Lichess blitz games. E315 is the earlier average of three SF19 estimates.
Hold the original 1,772 histories fixed and vary the weight of the 412
additional beginner histories. Zero removes their influence. The original
sample itself included some targeted histories and required six games.
Even zero cannot recover a natural population. Changing mass also changes
effective regularization. Full weight reproduced the E321 plain tree
exactly and matched its held-out numerical errors and harm counts.

Mean absolute errors in points on the **previously examined** D024
diagnostic. Lower is better. Below 800 uses the expanded 112, including
29 natural players. Only general players enter weighted overall figures.

| Direct model | Below 800 | 800–999 | 1000–1399 | 1400–1799 | 1800–1999 | Under 2000 | Overall | Further raw cuts |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| E315 average | 400.3 | 283.6 | 159.1 | 142.6 | 228.7 | 168.1 | 181.7 | 0 |
| Zero | 270.4 | 198.9 | 182.1 | 172.7 | 170.7 | 176.3 | 179.4 | 132 |
| 1/16 | 257.7 | 188.8 | 179.7 | 176.4 | 168.5 | 176.6 | 179.8 | 129 |
| 1/8 | 244.5 | 186.6 | 180.5 | 173.7 | 167.6 | 175.3 | 179.0 | 134 |
| 1/4 | 232.9 | 172.7 | 178.7 | 180.2 | 167.8 | 177.5 | 180.3 | 135 |
| 1/2 | 210.3 | 161.3 | 181.0 | 184.4 | 171.4 | 180.5 | 184.1 | 136 |
| Full | 195.3 | 141.4 | 179.5 | 195.3 | 173.5 | 185.0 | 188.6 | 146 |

At 1400–1799, removing the extra beginners recovered 22.6 points
relative to full weight. At 1000–1399 it cost 2.6. Both beginner
bands retained more than half of the full-weight gains at zero.
Even then the error below 2000 increased by 8.2 [0.8, 15.6].
This was the leading direct weight on calibration. Choosing a
different weight after seeing this table would use test information.

## Corrections and protection

For the residual method, train a second model to predict the error of
E315. Rebuild E315 without the focal player, their opponents and every
other player in that development fold. Do this for each of the four
original folds. The 412 later supplements were already separate from
the E315 fit. No recorded rating, label, player ID or sample membership
is available to either model as a feature.

The calibration-selected residual weight of 1/16 improved overall error
from 181.7 to 173.5 [gain 1.3, 14.8] but increased error below 2000 to
172.6 [gain −11.9, 2.5]. It reduced errors below 800 and at 800–999
to 235.2 and 182.3. The next two bands rose to 175.1 and 173.2.
The 1800–1999 group improved by 64.6 points, and the 53 players
at 2000–2499 by 132.6. This is why the overall average hides harm.
The separately recalibrated E315 achieved 166.9 overall and 164.3 below
2000, but its 1000–1399 error was 185.9. It still made 51 further cuts.

Of 794 scored general players, 343 already had a reference at or below
target. The 1/16 residual fit lowered 116 of those. It made 109 further
cuts after rounding both numbers to 50. Of the 741 general players
below 2000, 115 raw and 108 displayed estimates were lowered further.
On the full general sample 465 displays were closer and 235 farther
away. The remaining 94 had the same absolute error. Counts are sampled
people. The below-2000 effective sample size was about 533 after weighting.

Only one active calibration rule met the protection conditions alone.
It used the 90th percentile margin at half weight. It made no visible
calibration changes. On diagnostic test it lowered seven raw estimates,
including one already too low. It helped one displayed estimate and
hurt one. A different variant made one raw change and no visible change
without a further cut. Neither protected any meaningful beginner gain.
The locked decision was to fall back to E315. **Zero of 66 passed**
on calibration and zero passed this exposed diagnostic. No production
behavior changed.

## Evidence and limits

[Features](features.json) · [Replay](features-replay.json) · [Train](train.json) · [Replay](train-replay.json) · [Calibration](train-results.json) · [Diagnostic inputs](holdout.json) · [Replay](holdout-replay.json) · [Test](test.json) · [Replay](test-replay.json) · [Results](test-results.json)

Frozen extraction at `46309782`, fits and safety logic at `7de53d3e`,
matching models at `ea36c0a3` and diagnostic inputs at `6635c5a8`.
E321 retained the 20,000-node SF19 evidence. There were no additional
searches. The two cleanly matched feature builds took 373 and 362
seconds. Training took 36 seconds each, diagnostic extraction 81 and
80 seconds and evaluation 20 and 19 seconds. D001 D002 admission
passed. New compressed archives store per-history features and quality
measures without account IDs. Only summary data go into the explorer.
18 synthetic checks and 132 offline views passed. Reproduce in a
committed export with the pinned E281 source and E297 and E321 caches.

```powershell
$study = 'research/experiments/E322-weighted-histories'
& "./$study/replay.ps1" -Task features
& "./$study/replay.ps1" -Task train
& "./$study/replay.ps1" -Task holdout
& "./$study/replay.ps1" -Task test
node "$study/report.mjs"
```

Exploratory paired 95% intervals resample players 5,000 times at fixed
observed stratum sizes. Weight fitting, multiple comparisons and transfer
to other populations add uncertainty. Neither a three-game rating target
nor an aggregate error validates the strength of one exceptional game.
Next, compare against a much larger randomly selected three-game
training population and prospectively reserve fresh test accounts.
Keep the E315 reference unchanged for comparison.
