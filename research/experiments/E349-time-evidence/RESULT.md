# E349 · Pace helped, aligning time pressure with mistakes did not

2027-01-01 · [Plan and commands](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Retain B.** Overall pace and reserves reduced mean absolute error
below 2000 by about four points compared with matched clock-free
fits. Adding information on exactly which mistakes coincided with
pressure or unusual thinking time did not improve on pace. The
full proposals lost to B in both intermediate bands and cut many
already-low estimates. Keep these timing results in research.

## Timing on the same players

Use three games to estimate the recorded Lichess blitz rating before
game one. B averages the three E315 direct scores. P uses persistent
mistakes. A also uses E346's legal-choice summaries. For each family
fit three models on the same supported histories. Compare no clock
readings, pace including reserves and pressure, and full timing which
also measures how error and elapsed time vary together. Each uses
its own five-fold partial adjustment. Unusable clocks leave B intact.
Values are weighted raw mean absolute errors, lower is better.

| Starting band | B | P no clock | P pace | P full | A no clock | A pace | A full |
|---|---:|---:|---:|---:|---:|---:|---:|
| Below 800 | 395.3 | 275.2 | 258.3 | 255.9 | 265.9 | 255.2 | 256.6 |
| 800–999 | 294.6 | 223.4 | 212.1 | 211.7 | 218.3 | 210.5 | 210.0 |
| 1000–1399 | 161.1 | 165.4 | 162.6 | 162.8 | 163.5 | 161.9 | 161.2 |
| 1400–1799 | 138.5 | 150.2 | 147.0 | 147.6 | 150.1 | 144.8 | 145.5 |
| 1800–1999 | 225.0 | 162.9 | 157.8 | 157.5 | 160.9 | 157.3 | 157.4 |
| Below 2000 | 169.1 | 161.5 | 157.7 | 157.9 | 160.2 | 156.3 | 156.4 |

Gains below 2000 in rating points with paired 95% intervals.

| Change | P | A |
|---|---:|---:|
| Pace vs matched no clock | +3.85 [2.23, 5.48] | +3.85 [2.16, 5.52] |
| Full vs matched no clock | +3.62 [1.99, 5.20] | +3.81 [2.16, 5.49] |
| Full vs original unrestricted | +3.24 [1.52, 4.94] | +3.95 [2.23, 5.64] |
| Full vs pace | −0.23 [−0.73, 0.27] | −0.04 [−0.57, 0.50] |

On supported histories alone, full timing gained 3.66 and 3.86
points over the matched no-clock proposals. The two comparisons
use the same players. Intervals use 5,000 fixed-mix player draws,
without refitting. Repeated June exploration and the shared folds
limit inference. No independent confirmation claim.

## Why the checks failed

Full P and A retained the required beginner gains. At 1400–1799,
displayed errors still rose from 138.7 to 148.1 and 146.3
respectively. At 1000–1399 they went from 162.1 to 163.3 and
161.5. Across the 2,317 players full P and A lowered 188 and 203
already-low or tied estimates on the raw scale, 175 and 173 on
screen. Pace alone still had 177 and 173 further displayed cuts.
Timing cannot by itself justify a general downward adjustment.

## Coverage and replay

Of 10,445 June training players 10,361 qualified, as did 2,289 of
2,317 calibration players. The 28 calibration exclusions included
26 clock gains above increment, one control and one initial reading.
All 45 below 800 and 313 of 322 at 800–999 qualified. Among 212,022
eligible timed calibration decisions 7,851 were under pressure.
There were 30,514 mistakes at the stated threshold, 514 under
pressure. Position difficulty, clock resolution and compensation
limit interpretation. Clock availability for extension users is
unknown.

Main and isolated replay at `c4c1b959` took 906 and 897 seconds,
checking 38,286 games each. Both matched code, admission, data,
observations, model and aggregate digests. No additional engine
searches. No production changes.
