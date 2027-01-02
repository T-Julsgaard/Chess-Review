# E463 · Rounding hides some wins but cannot repair every subgroup

2027-01-02 · [Plan](plan.md) · [Results and interval widths](train-results.json)
· D025 June development · End the rounding-only approach

No shared offset of the 50-point Peers grid or the one-point
percentile grid cleared every directional check in both general
samples for any tested formula. All six also failed at least one
check before rounding and on the average over offsets. Keep prior
decisions. Do not select a new grid origin. This says nothing about
whether these small subgroup differences will persist in fresh data.

## Where an apparent loss comes from

For each display count a loss when RMS put the cleaner game strictly
higher on the actual grid and the alternative did not. Inspect the
alternative's continuous scores before clamping or rounding. Counts
use all 5177 general pairs. The last three columns give percentages
of one step passing the full directional checks within each sample
and both together, using the same offset for all comparisons.

| Alternative | Lost wins | Wrong raw order | Correct raw order hidden | Calibration % | Fit % | Both % |
|---|---:|---:|---:|---:|---:|---:|
| Peers learned | 309 | 218 | 91 | 8.75 | 10.48 | 0 |
| Peers half | 157 | 75 | 82 | 0 | 7.26 | 0 |
| Peers pooled | 161 | 76 | 85 | 0 | 1.95 | 0 |
| Percentile learned | 296 | 283 | 13 | 0 | 17.11 | 0 |
| Percentile half | 139 | 123 | 16 | 0 | 22.85 | 0 |
| Percentile pooled | 146 | 123 | 23 | 0 | 26.22 | 0 |

No lost win was a raw tie. A wrong raw order can still become a
display tie. This is why the wrong raw counts exceed the full
display reversals in [E462](../E462-pooled-ranks/RESULT.md).
The general Peers comparisons had three, two and two score values
outside display limits respectively across the four inputs per pair.
Clamping made no difference to the net raw order in those bands.
No percentile value required clamping.

## What survives a different boundary?

Each entry gives unrounded / displayed / average-over-offsets change
in percentage points of E324 order agreement versus the respective
RMS baseline. Ties are worth half. Average uses one common offset
uniform over one step. The incomplete 1400–1799 group contains pairs
where E377 abstained on at least one game.

| Pooled ranks | Pairs | Peers | Account-free percentile |
|---|---:|---:|---:|
| Calibration below 800 | 38 | −2.63 / 0 / −1.73 | −2.63 / −3.95 / −2.53 |
| General fit below 800 | 48 | −2.08 / −3.13 / −1.88 | 0 / 0 / +0.53 |
| Calibration 800–999 | 232 | +3.88 / +2.80 / +2.79 | +3.02 / +2.80 / +3.06 |
| General fit 800–999 | 255 | +1.18 / +2.75 / +0.99 | +0.78 / −0.20 / +0.32 |
| Calibration incomplete 1400–1799 | 64 | −1.56 / −1.56 / −2.29 | −3.13 / −3.13 / −3.13 |
| General fit incomplete 1400–1799 | 388 | +0.77 / +0.52 / +1.20 | +0.77 / +0.64 / +0.62 |

All six alternatives improved 800–999 calibration agreement across
the entire interval. In general fit, pooled Peers improved across
85.87% of the interval and declined across 6.53%. The remaining
width tied. Below 800 the same Peers comparison declined across
86.30% of the interval in general fit. Its displayed improvement in
the stronger beginner group is sensitive to rounding magnitude.

In the 64 incomplete intermediate calibration pairs, both half
and pooled Peers declined across the entire step. Three of the four
strict RMS wins lost under each were already wrong before rounding.
In the larger fit group the direction differed. These narrow
subsets are diagnostics. No confidence interval or independent
validation is implied by fractions of a rounding interval.

## Verification and next action

Freeze `c81a08c4d1e5b261ec0609b9a15eaa03a0b0729d`, ignored run
`db3bdbe312984c3ebf8baffb85aa75ad`. [Main](train.json) and
[replay](train-replay.json) took 90.567 and 90.779 seconds on one
logical processor. [Receipt](train-receipt.json), results, normalized
records and E452–454, E460 and E462 aggregate hashes matched. Four
tracked JSON files total 193,514 bytes. All grid integrals agreed
with the clipped-gap identity and all actual display counts matched
the prior studies. No new searches, deviations or runtime edits.

Next check sensitivity to the tactical comparison itself. E324 picks
the largest qualifying gap in each three-game history. Compare it
with all qualifying pairs weighted equally within player and with
the remaining comparisons that did not supply the selected pair.
Keep the original screen and every previously counted player. This
tests whether the weaker groups are sensitive to pair selection
before spending more effort on a formula.
