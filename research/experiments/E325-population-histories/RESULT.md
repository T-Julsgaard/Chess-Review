# E325 · Fresh SF19 rating histories

2026-12-31 · [Interactive comparisons](report.html) · [Plan](plan.md) · [Decision rules](rules.md) · [Data and checkpoints](../../datasets/D025-population-histories/README.md)

**Keep the E315 research control for both horizons.** Changing the
training population and weighting helped the three-game fit below
2000, but its gains came with worse estimates at 1400–1799 and
hundreds of further cuts to already low estimates. No candidate
met the June conditions. No August result overrules that choice.
There is no change to default or developer scoring.

## What was measured

Two selections from 11,012,230 complete public game records agreed.
From disjoint players and opponents, June supplied 10,445 training
and 2,317 calibration histories. August supplied 4,056 natural test
histories plus 34 extra below 800. Each history has three eligible
close-match blitz games. Scores use the focal player's moves alone.
The target is their first pregame Lichess rating. A lower mean absolute
error (MAE) means closer to that rating. It does not measure whether
an exceptional game was recognized. See [Peers](../E330-peer-quality/RESULT.md)
for that separate question.

Weights restore the sampled August strata to the 16,000 natural
histories. They say nothing about the extension's traffic. The table
uses raw MAE and sampled player counts. The extra 34 contribute only
to the expanded first row. The SF19 column applies the extension's
Moves only formula to these same SF19 observations. E315 averages
three prior research predictions. E321 learns a history directly.
The last column is June's best unrestricted fit below 2000, a three-game
residual correction trained with full weight on extra beginners.
It is a diagnostic. Positive gain means improvement over E315.
Intervals use 5,000 paired fixed-mix draws by player.

| First rating | Players | SF19 | E315 | E321 | New fit | Gain and 95% interval |
|---|---:|---:|---:|---:|---:|---:|
| Below 800 expanded | 186 | 480.9 | 396.8 | 210.0 | 292.2 | +104.6 [96.9, 112.4] |
| Below 800 natural | 152 | 486.6 | 396.3 | 211.0 | 294.3 | +101.9 [93.6, 110.2] |
| 800–999 | 704 | 399.0 | 290.6 | 155.0 | 219.7 | +70.9 [65.7, 76.0] |
| 1000–1399 | 1,250 | 280.4 | 166.3 | 180.9 | 168.5 | −2.2 [−6.2, 1.9] |
| 1400–1799 | 1,250 | 153.7 | 129.2 | 170.4 | 144.6 | −15.4 [−19.5, −11.1] |
| 1800–1999 | 398 | 190.6 | 226.5 | 182.4 | 170.2 | +56.3 [47.1, 65.2] |
| 2000–2499 | 302 | 314.1 | 358.7 | 266.4 | 221.9 | +136.8 [128.2, 145.6] |
| Below 2000 | 3,754 | 220.0 | 167.9 | 175.6 | 162.3 | +5.7 [3.0, 8.5] |
| All natural | 4,056 | 229.7 | 187.6 | 185.0 | 168.4 | +19.2 [16.6, 21.8] |

Differences were calculated before rounding. Even after the improvement,
mean signed error was +291.7 below 800 and +210.5 at 800–999. The
middle two bands together lost 9.4 points [6.5, 12.3]. The general
signed error of +0.8 hides this pattern. The display also hid some harm.
Of 1,919 raw cuts, 480 lowered an estimate already at or below target.
On the 50-point grid this happened on 391 of 1,560 cuts. The middle
two bands accounted for 439 raw and 359 displayed cases.

## What changed the result

* Training the same residual fit with zero extra beginner weight gave
  162.7 below 2000, 350.1 below 800, 255.1 at 800–999 and 139.6 at
  1400–1799. Increasing the weight helped beginners while costing
  another five points in the latter band. Removing it still left
  396 further raw cuts in the general sample.
* Adding explicit mistake features to plain zero-supplement training
  saved 1.34 points [0.34, 2.34] below 2000 on the direct history,
  0.93 [0.48, 1.40] when averaging singles, and 1.17 [0.38, 1.92]
  for game one. These are small diagnostic comparisons.
* June's strict agreement thresholds allowed only 1, 1 and 5 of
  78, 86 and 166 proposed history cuts at zero, quarter and full
  supplement weight. Even choosing only beneficial surviving cuts
  could save zero points below 800 and at most 0.17 at 800–999.
  The full-weight cut-only variant still had two further raw and
  three further displayed cuts in August. A higher threshold on
  this signal cannot deliver the desired beginner gains in June.
* On **one game** below 2000 the SF19 formula scored 288.5, E315
  199.7 and the June unrestricted direct/residual mean with quarter
  supplement weight 199.1. The gain was +0.6 [−1.5, 2.6]. Its errors
  rose from 403.8 to 504.2 below 800 and 296.4 to 373.3 at 800–999.
  A history result cannot justify altering the single-game display.

## Reproduction and follow-up

See [training](train.json), [replay](train-replay.json),
[confirmation](test.json) and [replay](test-replay.json) for exact
revisions, commands and input bindings. Both feature extractions,
fits, selection and August evaluation matched their independent
exports. Run `node research/experiments/E325-population-histories/report.mjs`
to recheck role hashes and 264 views. [June](train-results.json)
and [August](test-results.json) retain all checks including failures.

Next test whether the risk of a wrong-direction correction can be
learned independently of the size of that correction. Keep June
training separate from threshold calibration and reserve new people
for testing. The player's true rating is unavailable to Moves only.
Zero observed harm on one sample cannot guarantee it in the next.
