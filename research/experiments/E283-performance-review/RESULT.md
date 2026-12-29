# E283 · Performance review

2026-12-29 · [Try the interactive preview](preview.html) · [Frozen test](results.json) ·
[Decision rules](plan.md) · [Data lineage](../../datasets/D005-performance-review/README.md)

**Release decision — hold.** The new estimator improves average error
versus the shipped version on both engines. Three of four comparisons fail
the prespecified strong-player protection. All four beat the shipped average
by more than 25 points. All four are less accurate overall than their E282
counterparts on this fresh, mostly clocked sample. The improvements in
clock safety and method stability warrant keeping the prototype for review.

## Progress across the five priorities

| Priority | Demonstrated | Remaining before release |
|---|---|---|
| Missing clocks | Separate path, exact partial/absent parity, change bounded by 100. Maximum observed 99.85 points or less. | Real clockless imports and imperfect timestamps across supported platforms |
| Equal and perfect moves | Exact ties get equal predictive credit. Full matches show the count instead of a fabricated 3200 label. | Nonidentical near-best moves, forced sequences, saturation and human interpretation |
| Boundary jumps | Context never switches to a strength estimate. Tested 400–3500 against five support values and real development panels. | Confirm copy, data availability, localization and behavior in actual clients |
| Single-game performance | Interactive two-view preview and working engine-specific peer adapter. | Player comprehension, tail calibration and stability. No validated performance Elo conversion. |
| Extreme ratings | Targeted fresh sample. Lower-band errors improved. **Upper-band guard failed in three comparisons.** | Strong-player data, short games and genuinely independent elite evidence |

We completed the prior audit, new sample, frozen selection, matched
evaluation and clean replay. Three mechanical problems have tested
solutions in research. The player-facing interpretation is provisional.
Elite accuracy remains open. No extension changes, promotion or rollout.

## Fresh comparison

One frozen evaluation. No D005 tuning. The ordinary sample has 300
player-disjoint games selected without reference to rating, plus 120
separately targeted games. Both colors were included before any display
abstentions. Errors are mean absolute rating points against recorded
Lichess blitz ratings. Smaller is better.

| Engine and input | Shipped | Legacy refit | E282 counterpart | E283 | Gain vs shipped, 98.75% paired interval | Decision |
|---|---:|---:|---:|---:|---:|---|
| SF19 as observed | 295.61 | 271.15 | 239.75 | 245.51 | 50.11 [28.16, 72.76] | Upper band failed |
| SF19 clocks removed | 295.61 | 271.15 | 246.69 | 250.62 | 44.99 [22.94, 67.11] | Upper band failed |
| SF18 as observed | 298.81 | 271.69 | 235.96 | 242.23 | 56.59 [35.01, 77.84] | Passed, short games unresolved |
| SF18 clocks removed | 298.81 | 271.69 | 243.68 | 247.02 | 51.79 [30.25, 73.30] | Upper band failed |

As observed uses timing on 598 of 600 sides. Masking disables it for all.
The E282 masked counterpart is its separately trained plain estimator.
All four comparisons include 600 predictions, have positive development
gains and clear the point-estimate and uncertainty requirements.
Each interval uses 10,000 resamples of games, seed 283, with both sides
together. The four primary contrasts use a familywise 5% error budget.
Both engines saw the same players, so their results are dependent.

| Engine | Within 200 points, shipped → E283 | RMSE | Signed bias | 90th absolute error | Numerical strength shown |
|---|---:|---:|---:|---:|---:|
| SF19 | 42.2% → 49.5% | 304.19 | −7.63 | 487.29 | 581/600 |
| SF18 | 38.8% → 48.7% | 300.49 | −8.41 | 498.55 | 586/600 |

The other sides received evidence because too few competitive positions
were available. This filtering does not affect the MAEs. The estimates
still miss by more than 200 points about half the time. See [results](results.json)
for all timing conditions, distribution metrics and display counts.

### Who benefited

Ordinary and enriched samples are combined only for the two rating
guards and elite diagnostic. The short group uses ordinary games only.
High and low bands were oversampled deliberately. Percentages in these
groups are not population frequencies.

| Band | Games / sides | SF19 shipped → new / plain | SF18 shipped → new / plain |
|---|---:|---:|---:|
| Below 1000 | 82 / 140 | 416.56 → 334.68 / 363.98 | 396.66 → 328.87 / 353.39 |
| 1000–2199 ordinary | 279 / 548 | 282.59 → 231.47 / 233.94 | 287.59 → 229.35 / 231.94 |
| 2200+ | 69 / 114 | 387.21 → 402.55 / 411.42 | 379.22 → 384.93 / 394.66 |
| 2500+ exploratory | 6 / 9 | 587.48 → 569.84 / 565.00 | 607.72 → 584.18 / 581.93 |
| 10–14 decisions | 15 / 27 | 395.57 → 349.30 / 380.90 | 385.96 → 331.75 / 362.30 |

The 2200+ errors worsened by 15.34 and 24.21 points on SF19, and by
5.72 and 15.45 on SF18. Do not relax the 15-point rule after seeing
the data. The observed 2200+ biases were −401 and −384 points. All 114
upper sides would have received numbers. The current abstention policy
therefore fails to catch this problem. The same high-band errors fell
versus E282's clocked estimates (430.97 and 416.60) but remain too large.
The 2500+ and short samples are below 40 games. They cannot establish
a benefit or resolve how a 3200-rated bot game should score.

### What the clock and context checks mean

All 840 sides on each engine had finite predictions. Forcing the partial
or absent path produced the same raw estimates. This equality is by
construction. Separate tests simulate missing first, middle and last
tags and invalid clock gains before routing. On ordinary games, clocks
changed estimates by 47.32 / 47.36 points on average in absolute value.
The tradeoff for safety was a 5.76 / 6.26 point increase in MAE versus
E282 with usable clocks. True clockless performance remains untested.

The [development routing audit](comparison.json) checks the peer adapter
independently of strength prediction. SF19 showed comparative evidence
on 1,732 of 1,800 player sides. Low support accounted for 25 abstentions
and insufficient competitive decisions for 43. SF18 showed comparisons on
615 of 676 sides, with 54 and 7 abstentions. In each case both a simulated
bot flag and removal of the rating caused evidence-only output. This
checks routing, not fresh percentile calibration. No adjustment was fitted.
The E282 conclusion about predicting later results remains unchanged.

## What changed

- In the E282 fit a near-constant clock-coverage feature turned missing times
  into a roughly 2,100–2,600 point penalty. E283 removes this predictor.
  The plain model uses move evidence and the time-control rule. The timed
  model trains only on complete timing. Any missing tag makes both players
  use the plain path. An invalid measured duration on a player's decision
  disables timing for that player. The first turn contributes no elapsed
  time. For a complete record, take the plain estimate plus
  `100 × tanh((timed − plain) / 100)`. This limits the contribution to
  100 raw points. The bound is a design choice, not a measured error bar.
- For strength features an alternative gets the same match credit if
  CP and all WDL entries agree exactly, or signed mate distance agrees.
  We still show first-choice and equal-score counts separately. WDL
  saturation alone does not establish a tie. Slightly different scores
  remain distinct. Forced moves are excluded from decision counts.
- Known-rating comparisons use E282 peer distributions with their
  engine-specific quality definitions. Display peer rank only with
  effective support ≥20 and no strength conversion. No context request
  emits an Elo value. Missing support produces move evidence. The
  separate moves view ignores the recorded rating. It rounds to 50.
- The prototype limits scoring to identified Lichess human blitz.
  It withholds numbers for bots, other pools, fewer than ten decisions,
  fewer than five competitive decisions, or a full match. Competitive
  means root WDL expected score strictly between .05 and .95.
  Raw strength outside 600–2700 is also withheld. These display rules
  are provisional safeguards and require player testing.
- Both engines chose Huber models with double representation of training
  sides below 1000 or at least 2200. Selection used validation only. The
  extra emphasis cost 3.8 / 3.4 points of overall development MAE versus
  equal weights, while reducing the mean of low and high band errors by
  32.4 / 32.3. See [training](train.json), [development](development.json)
  and [frozen models](models.json.gz).

## How to explore

Open [preview.html](preview.html) in a browser directly from this checkout.
Choose an example and switch between **This game** and **Moves only**.
Click a decision or use the arrow keys to inspect it. Try **Perfect choices**,
**Outside peer range**, **Missing clocks**, and **Against a bot**.

The preview uses a legal authored line and illustrative numbers. It uses
the same routing logic as the study, with no imported player data, model
weights, downloads or engine work in the page. It does not analyse a PGN.
The measured candidate and peer pipeline are separate research code.
[Chrome checks](browser.mjs) exercised 42 combinations covering two modes,
seven scenarios and three viewport sizes. Both the model test suite and
the preview include explicit failure states. Passing them establishes
behavior on fixtures, not that players understand or prefer this design.

## Evidence, cost and reproducibility

2026-12-29. [Protocol](plan.md) 0c530fdf. The historically isolated
research branch was absent. Only research files were changed by this
study. D001 and D002 preflight passed in the immutable E281 snapshot
at 8be6edde. All runs used the shared guarded loader and retained receipts.
[D005](../../datasets/D005-performance-review/README.md) derives from
CC0 standard Lichess blitz archives. The roster excludes D001–D004, their
prior test players and the later opponents from E282. Registration
caa84b18 fixed 100 ordinary, 20 high and 20 low games per month. Upper
games prioritize ratings of at least 2500. The archive frames and month
range were reused, so this measures generalization to new players in that
sample rather than a new period or platform. Roles are now consumed.

Collector source caa84b18. The twelve-worker run admitted 420 games for
each engine after a 12-game pilot per engine. No additional rated games
or external data were acquired. Full histories, 20,000 nodes, single
thread per search, 32 MiB hash, cold reset, exact restricted played search
when needed. 62,716 plies across both engines, 93,607 calls and 8,700
cache hits. The pilot projected 8.8 minutes plus startup and 9,208,949
bytes. Collection and verification took 754.3 seconds wall time including
admission, with 1.83 worker-hours of game processing and 9,295,565 bytes
of local checkpoints. The [input inventory](../../datasets/D005-performance-review/scores.json)
binds 764,237 bytes of replayable engine scores. Node 26.13.0 on an i7-14700K.

Both engines used 2,850 D004 training and 900 D004 validation games.
We excluded D004 test games from fitting and selection. We reused
matching engine queries from the E282 search cache. Model code 78f4a3f4,
development freeze dabeef77, score registration 62ca4b71 before unblinding.
The training run took 221.36 seconds, peak 743 MiB. [Test](test.json) 140.76 seconds, peak 723 MiB. [Clean replay](replay.json)
218.99 seconds, peak 709 MiB. Both ran at 62ca4b71. They produced
byte-identical fitted models and unrounded result JSON, SHA-256
`1d2a120acbc1d9b3e4aca16a4fd5e82f0597f7478881062b2547bf9707cb9ebf`.
The clean export ran in parallel after the freeze. This is a reproducibility
check on the same players. All D005 roles are now development-only.

Reproduce at 62ca4b71 or a descendant with unchanged dependencies. Prepare
the [pinned data snapshot](../../datasets/D003-paired-prefix/README.md)
and run `./research/experiments/E283-performance-review/replay.ps1`
in PowerShell from the repository root. This checks permissions, exports
the committed study and dependencies into an empty location under
research/runs/E283, runs the fixture and focused checks, refits both
models, verifies the development comparison and repeats the frozen test.
No new engine work is needed. The peer routing audit uses D001 D002 train
preflight and `node research/experiments/E283-performance-review/check-comparison.mjs`.
Use `node research/experiments/E283-performance-review/browser.mjs`
for isolated Chrome checks. Optional CHROME_PATH points at the browser.
Browser profiles and screenshots stay under scratch. Compute times,
run IDs and file timestamps can differ.
