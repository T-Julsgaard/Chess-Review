# E435 · Beginner gains have little room for mistakes at 800–999

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Receipt](train-receipt.json)

**Close the proposal to veto the last switch using the two E434
decisions.** In the timed June model, keeping both beginner targets
requires retaining about 86% of the positive benefit at 800–999.
Revoking any four helpful switches there is safe for the means.
Revoking the wrong five can already miss a target. At 1400–1799
every one of the 57 switches must be undone to preserve the means.
Even vetoing wherever either new decision disagrees undoes only eight.

## What must remain for beginners?

The [original switch](../E418-switch-benefit/RESULT.md) substitutes
E321 history H for E414 rank R, only where H displays below R
and below the three-game mean E315 B. Consider undoing any subset
of the original switches, without adding new ones. The target is
the exact blitz rating before game three. Displays round to 50.
We require half of H's positive mean absolute error improvement
against B in each beginner band on both displayed and raw scales.

| Model and rating | Original switches | Display improvements | Minimum improvements to keep | Minimum positive benefit needed, display / raw | Arbitrary beneficial vetoes tolerated |
|---|---:|---:|---:|---:|---:|
| Timed below 800 | 47 | 47 | 17 | 51% / 52% | 15 |
| Timed 800–999 | 178 | 158 | 110 | 86% / 86% | 4 |
| Plain below 800 | 52 | 52 | 18 | 50% / 49% | 17 |
| Plain 800–999 | 172 | 151 | 141 | 99% / 98% | Already misses |

The minimum counts use hindsight to choose the most valuable
switches. They allow retaining switches with no displayed benefit
for free. The same minima hold when excluding every cut from a
low or equal R or rounded tie. Benefits are the necessary fraction
of all positive switch gains relative to R on each scale separately,
before subtracting losses. A smaller number of high-value changes
can account for most of the benefit. The last column instead starts
at the original model and removes the largest contributions first
on each scale. It allows no compensating removal of harmful changes.

At 800–999 three timed changes improved raw error but hurt displayed
error, and one did the reverse. At 1000–1399 two helped only on raw
and four only on display. None of those gains turned into a tie.
This is why the same choice has to satisfy both scales.

## How many intermediate switches must be undone?

Require at least the better of R and B in each intermediate band on
each scale. Individual protection additionally requires undoing all
cuts where R is at or below target on either scale or matches the
rounded target. The last column adds that constraint to both means.

| Model and rating | Switched | Display alone | Raw alone | Both means | Mandatory individual vetoes | Both means and protection |
|---|---:|---:|---:|---:|---:|---:|
| Timed 1000–1399 | 352 | 89 | 92 | 92 | 169 | 169 |
| Timed 1400–1799 | 57 | 57 | 57 | 57 | 56 | 57 |
| Plain 1000–1399 | 369 | 104 | 109 | 109 | 181 | 181 |
| Plain 1400–1799 | 73 | 73 | 73 | 73 | 72 | 73 |

The timed model needs at least 149 intermediate vetoes for both
means and 226 including protection. They must be the right ones.
[E422](../E422-upward-repairs/RESULT.md) found 87 actions for the
first timed band on display when partial restoration was available.
Here the only alternative to H is full restoration to R, raising
the display minimum to 89. These are sample bounds with the true
rating available, never predictions.

## How close do the observed decisions get?

Veto the original switch when [E434](../E434-defense-switch/RESULT.md)
disagrees. Exposure uses opportunity counts and support. Material
adds successful defense. Either means a disagreement from at least
one of them. The gains below are displayed points saved, with
beginner gains compared to B and intermediate gains compared to R.

| Timed veto | Total undone | Below 800 | 800–999 | 1000–1399 | 1400–1799 | Remaining individual violations vs R |
|---|---:|---:|---:|---:|---:|---:|
| None | 0 | +146.70 | +71.23 | −6.35 | −2.01 | 234 |
| Exposure | 27 | +146.70 | +69.34 | −5.99 | −1.86 | 222 |
| Material | 40 | +140.35 | +68.44 | −6.09 | −1.81 | 218 |
| Either | 48 | +140.35 | +68.02 | −5.91 | −1.78 | 214 |
| All | 637 | +26.19 | +18.63 | 0.00 | 0.00 | 0 |

Either disagreement retained 149 of 158 beneficial displays at
800–999, clearing the 67.47 target by just 0.55 points. It undid
30 of 352 switches at 1000–1399 and eight of 57 at 1400–1799.
Even 38 perfectly chosen intermediate reversals would fall short
of the required 149. All plain controls missed the second beginner
target. The counts above combine raw, displayed and tie violations
once per player. The original 234 include 200 further displayed
cuts, 201 raw and 61 rounded ties with overlaps.

None of these choices can repair a low estimate inherited from R.
Reverting all switches still leaves 1,654 further displayed and
2,443 further raw reductions against B in the timed model, or
1,672 and 2,518 respectively in the plain model. Below 800 only
63 evaluation players are available against the required 100.

## Verification and next action

Two clean exports of `c2c5fc34` reproduced the E415, E418 and
E434 controls and all limits. The dynamic program retained
nondominated raw and display sums at each count, checked witness
sums and independently compared single-scale minima. Five tests
passed per run, including exhaustive comparisons on 125 small
sets for both objectives with and without individual protection.
Runs took 63.92 and 62.82 seconds on one logical CPU. Four JSON
records total 138,186 bytes. [Rerun](plan.md#verification) from
the E415 and E434 caches. No new searches, training, downloads,
evaluation months or production changes.

Move upstream to the rank estimate. Quantify whether the same
players are already underestimated across the three individual
game forecasts and how much of the remaining risk arises from
inconsistent evidence. Before another fit, test whether simple
agreement on a player's three games could protect both references
without ruling out the highest-value beginner improvements.
