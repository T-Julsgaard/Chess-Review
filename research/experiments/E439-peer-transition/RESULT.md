# E439 · Gradual protection withdrew too much useful feedback

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Receipt](train-receipt.json)

**Reject the 1000–1400 transition.** On 1,178 June pairs below
2000, the rule withdrew 53 of 86 low flags on the cleaner game.
It also lost 67 of 183 useful lows on the other game. With June
design weights it retained **72.24%** [65.38, 78.55] of useful
lows against 90% required. The earlier rating-group method retained
76.06%. Both are research rules for the recorded-rating method.

## What was measured

Start from [E377](../E377-broad-tails/RESULT.md) and require agreement
with the [E381](../E381-peer-tails/RESULT.md) beginner comparison
through 1000. Reduce the beginner weight linearly to zero at 1400.
Give remaining weight to the original percentile. Both scales must
remain in the bottom tenth. High flags, eligibility and neutral
games are preserved. The tactical comparison identifies the two
games with the largest qualifying difference in adverse decisions
within one player's triple. A low on the cleaner one is a disagreement.
A low on the other is called useful for this test. These are proxy
comparisons, without independent human review.

The following counts are unweighted. Each entry gives **cleaner
lows / other lows**. The first two references cover all ratings.
The third uses separate rating groups. The final control simply
keeps as many original lows per starting band as the transition,
choosing the worst original joint percentiles across all three games.

| Starting rating | Pairs | E377 | June broad | E381 groups | Transition | Equal volume |
|---|---:|---:|---:|---:|---:|---:|
| Below 800 | 38 | 6 / 6 | 6 / 7 | 3 / 3 | 3 / 3 | 3 / 3 |
| 800–999 | 232 | 29 / 53 | 29 / 55 | 4 / 22 | 3 / 22 | 3 / 22 |
| 1000–1399 | 459 | 36 / 79 | 36 / 81 | 21 / 52 | 12 / 46 | 16 / 45 |
| 1400–1799 | 349 | 14 / 42 | 14 / 39 | 19 / 47 | 14 / 42 | 14 / 42 |
| 1800–1999 | 100 | 1 / 3 | 1 / 3 | 5 / 13 | 1 / 3 | 1 / 3 |
| Below 2000 | 1,178 | 86 / 183 | 86 / 185 | 52 / 137 | 33 / 116 | 37 / 115 |

Simply issuing fewer flags matched both beginner counts. This does
not imply identical individual selections. Below 800 there were
only 38 pairs, too few for a safety conclusion. At 800–999 the
transition retained 41.51% [28.30, 55.00] of useful lows.

The [overlap table](train-results.json) uses four bits in the order
E377, June broad, E381 and transition. Among 79 original useful lows
at 1000–1399, 37 survived both newer policies, 15 survived only E381,
nine survived only the transition and 18 survived neither. June
broad retained all 79. The analogous partition of the 36 cleaner
lows was 12, nine, zero and 15. Changing the reference population
alone does not explain the large losses.

## Decision and uncertainty

The transition retained 46 of 79 useful lows at 1000–1399. Combined
net fell 0.98 percentage points [−2.50, +0.55] vs E377. Net is
half the sum of the two directional advantages, high and low.
The interval includes zero but the required nonnegative point
comparison failed. Repeated lows fell 1.87 points. Net and repeated
lows were unchanged at 1400–1799.

Weighted below 2000, coverage was 90.11%, low flags 4.88% and net
4.90 points. Net changed by −0.46 [−1.13, +0.17] vs E377. On the
221 exceptional pairs net was 7.67 points, a change of −1.08
[−2.90, +0.66]. Basic feasibility passed. Retention and lower
intermediate net failed. Intervals use 5,000 paired, stratified
player draws with the references fixed. June is development data.

## Verification and next action

Following the [inventory correction](plan.md#export-correction--2027-01-02),
two clean exports of `a0b278f4` reproduced both earlier June controls,
221,646 decisions, observations and all results. Six synthetic tests
passed per export. Times were 110.88 and 119.80 seconds on one logical
CPU. Four JSON files total 186,853 bytes. Identical 262,469-byte
caches remain in ignored storage under
`research/runs/E439/c97bf9c4b9b54b3492afa4f7e65217d7`.
[Rerun](plan.md#verification) from the two earlier reference caches.
No new searches, downloads, July access or production changes.

Before another full evaluation, quantify all shorter transitions
on June. Include the abrupt boundary as a diagnostic and measure
sensitivity to a one-point rating difference. Check whether preserving
the beginner counts and intermediate net can recover enough useful
flags. A favorable result chosen with hindsight cannot confirm itself.
