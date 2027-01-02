# E440 · Shortening the transition recovered intermediate feedback

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Receipt](train-receipt.json)

**Keep 1000–1100 as a research comparison only.** Against the
[longer transition](../E439-peer-transition/RESULT.md) it recovered
28 useful low flags at 1000–1399 while keeping the same beginner
counts. It also restored 18 cleaner-game lows there. Compared to the
original rule it still lost more useful than misleading flags at
800–999. No tested transition passed the stronger screen.

## Fixed comparison

Keep the original [E377](../E377-broad-tails/RESULT.md) high, neutral
and unsupported decisions. For low flags require beginner agreement
through 1000 then return linearly to E377 by 1100. Use the rating
before each game for that decision. Group the results by the player's
first rating. Each entry counts **low flags on the cleaner game /
low flags on the other game**. The second count is considered useful
in this comparison. Both are based on a tactical proxy.

| Starting rating | Pairs | E377 | 1000–1400 | 1000–1100 | Net change vs E377, percentage points |
|---|---:|---:|---:|---:|---:|
| Below 800 | 38 | 6 / 6 | 3 / 3 | 3 / 3 | 0.00 |
| 800–999 | 232 | 29 / 53 | 3 / 22 | 3 / 22 | −1.08 [−4.05, +1.69] |
| 1000–1399 | 459 | 36 / 79 | 12 / 46 | 30 / 74 | +0.11 [−0.53, +0.76] |
| 1400–1799 | 349 | 14 / 42 | 14 / 42 | 14 / 42 | 0.00 |
| 1800–1999 | 100 | 1 / 3 | 1 / 3 | 1 / 3 | 0.00 |
| Below 2000 | 1,178 | 86 / 183 | 33 / 116 | 51 / 144 | −0.02 [−0.34, +0.29] |

Counts are unweighted. June deliberately sampled the bands at different
rates. **144/183 is 78.69% in the sample**. After design weighting,
useful low retention below 2000 was 90.10% [86.22, 93.33] versus
72.24% for the longer transition. That barely passes 90% on the
point estimate. The interval does not establish 90% retention.
Below 2000 the repeated-low rate fell 0.55 points [0.33, 0.82]
and exceptional net changed by −0.38 [−1.03, +0.15]. Intervals
use 5,000 paired, stratified player draws, holding references fixed.

Useful retention was 93.67% [87.78, 98.67] at 1000–1399, but only
41.51% [28.30, 55.00] at 800–999. In that beginner band removing
26 cleaner lows cost 31 useful flags. Net combines the advantages
of high and low flags with equal weight. Its intermediate point
estimate cleared zero but the uncertainty includes a loss.
Below 800 there are only 38 comparisons. No safety conclusion.

## How much does a one-point change matter?

The peak counts how many of 6,951 games could flip at the same
adjacent rating step if every game were scored at that boundary.
Local counts use the actual rating before each game, testing one
point up and down. Fixed counts compare with holding the first
rating constant throughout each triple. All changes are low versus
neutral. There were 538 original low flags, 428 of which could
change over the full range.

| Transition | Weighted useful retention below 2000 | Peak | Local | Fixed | Cleaner lows 800–999 |
|---|---:|---:|---:|---:|---:|
| Abrupt at 1000 | 93.49% | 428 | 0 | 8 | 4 |
| 1000–1025 | 93.29% | 38 | 0 | 6 | 3 |
| 1000–1050 | 92.65% | 24 | 1 | 8 | 3 |
| 1000–1100 | 90.10% | 14 | 1 | 4 | 3 |
| 1000–1200 | 83.72% | 11 | 1 | 2 | 3 |
| 1000–1400 | 72.24% | 8 | 1 | 0 | 3 |
| 900–1100 | 92.41% | 11 | 2 | 5 | 9 |
| 800–1000 | 96.45% | 11 | 1 | 7 | 14 |

## Limits and next step

Of 80,601 linear rules with integer starts from 800 to 1000 and
ends from 1000 to 1400, 3,652 preserved the beginner cleaner-low
counts and both intermediate net scores. Of those, 1,797 also
retained 90% by weight. None did so without a net loss in at
least one beginner band. The best weighted retention under the
first two constraints was 93.69%, the smallest peak among the
1,797 was 11 and the widest qualifying transition was 144 points.
These extrema refer to different rules and come from a search on
the same development sample. No selected rule is validated.

Two clean exports of `ba27211a` reproduced the E381 paired table,
E439 outputs, cache identity, exhaustive results and receipts. Six
tests passed per run including exhaustive small-grid checks of the
one-point search. Times were 28.64 and 33.56 seconds on one logical
CPU. Four JSON files total 117,941 bytes. [Rerun](plan.md#verification)
from E439's verified pair. No engine work, downloads, July access
or production changes.

Keep the fixed comparison. To prevent a loss at 800–999 the
method must recover at least five additional useful flags there
if cleaner counts stay fixed. Test whether engine evidence about
severe individual mistakes can separate the withdrawn games,
without using tactical audit labels as prediction inputs. Preserve
the equal-volume comparison and check intermediate net separately.
