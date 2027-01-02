# E469 · July Peers gains survive the checkmate correction

2027-01-02 · [Plan](plan.md) · [Test and checks](test-results.json)
· D026 July sensitivity check · Retain RMS for research

**The original decision survives.** Below 2000, RMS Peers ranked
the tactically cleaner game higher with 65.74% agreement compared
with 58.22% for the existing SF19 formula. Ties count half. Both
runs first reproduced the [original July report](../E335-peer-confirmation/RESULT.md)
exactly, then removed only legally verified missed-capture labels
on moves that delivered mate. All scores stayed fixed. No new fit,
new test players, engine searches or production changes.

## Same scores, different qualifying games

Of 4287 nonforced focal mates in the 8000 general histories, 353
(8.23%) across 350 players had been counted against the player
on the mating move. The 15 supplemental histories added one such
case in eight mates. Earlier errors and all denominators survived.
The original 7201 general players below 2000 had 336 corrections
in 4017 mates. Of their 3859 original pairs, 3742 retained both
games in the same order, 44 changed one game, 73 dropped out and
none reversed. Another 17 qualified. All 3803 revised comparisons
had common peer support.

| General group | Original pairs | Original RMS | Revised pairs | Existing SF19 | E313 | RMS |
|---|---:|---:|---:|---:|---:|---:|
| Below 800 | 98 | 69.90% | 98 | 64.29% | 64.80% | 69.39% |
| 800–999 | 292 | 68.84% | 288 | 55.38% | 67.53% | 68.92% |
| 1000–1399 | 1554 | 65.09% | 1540 | 58.02% | 63.73% | 65.29% |
| 1400–1799 | 1477 | 65.74% | 1447 | 58.88% | 64.93% | 66.00% |
| 1800–1999 | 438 | 63.36% | 430 | 57.21% | 60.70% | 63.49% |
| 2000–2499 | 310 | 62.74% | 306 | 61.76% | 61.11% | 62.91% |
| All below 2000 | 3859 | 65.55% | 3803 | 58.22% | 64.16% | 65.74% |
| Same result below 2000 | 1760 | 62.33% | 1728 | 56.51% | 60.39% | 62.27% |
| Exceptional below 2000 | 649 | 69.41% | 629 | 59.86% | 67.41% | 69.79% |

The final three rows overlap. The original columns use the frozen
E335 labels. All three methods at right use the corrected labels.
The below-800 result is still based on only 98 contrasts. On the
45 exceptional pairs at 2000–2499, RMS trailed the existing formula
62.22% to 64.44%. The full-band direction need not hold in every
subset.

## How large is the difference?

The original below-2000 advantage over the existing SF19 formula
was 7.49 percentage points. The corrected gain was **7.52 points**
(paired 95% interval +5.90 to +9.12). Against E313 the gain was
+1.58 (+0.82 to +2.33) and against the June arithmetic reference
+1.70 (+0.93 to +2.42). The original gates all passed using 5000
stratified player resamples. Holding account rating fixed across
the three games gave 66.22% RMS agreement.

RMS ranked 2337 cleaner games higher, tied 326 and reversed 1140.
Against the existing SF19 formula, 815 comparisons gained credit
and 489 lost it. Of those, 536 outright reversals became wins and
290 wins became reversals. Neither formula is consistently right.
The 955 mate-only pairs and their entire reports stayed identical.
Mate agreement was 64.45% for RMS and 65.39% for E313. Same-result
material comparisons gained eight new pairs and six changed one
game. On 1755 material contrasts RMS scored 57.86% versus 55.24%
for E313.

## Exceptional performances still need distinct evidence

In 629 corrected exceptional pairs below 2000, RMS ranked the
cleaner game higher 420 times, tied 38 and reversed 171. The gain
over the existing formula was +9.94 points (+6.04 to +13.83).
The following counts compare each game with its own rounded
recorded rating. Opposite means either game moved by at least 300
in the direction opposite the tactical ordering.

| Method | Cleaner +300 or more | Worse −300 or more | Either opposite |
|---|---:|---:|---:|
| Existing SF19 | 121 (19.24%) | 165 (26.23%) | 133 (21.14%) |
| E313 | 45 (7.15%) | 69 (10.97%) | 36 (5.72%) |
| June arithmetic | 31 (4.93%) | 81 (12.88%) | 40 (6.36%) |
| RMS | 32 (5.09%) | 89 (14.15%) | 31 (4.93%) |

Better ordering and fewer large wrong-direction swings coexist with
fewer large positive estimates. The audit cannot establish that
a 300-point increase is deserved, rate one player's actual strength
or evaluate SF18 against SF19. The previously failed June pooled
fits were excluded. Keep decisions about exceptional play separate
from the three-game strength comparison.

## Verification and next action

Freeze `67d2c9a001828c3a15d1b96a9882ed2d30c656f4`, ignored run
`0f96768f773a4abf9d88ba942b1117a7`. The [main](test.json)
and [replay](test-replay.json) passes took 519.805 and 518.508
seconds on one logical processor. All 24,045 game records, 770,383
decisions, 108 parity checks, E335 report hash, [receipt](test-receipt.json),
normalized records, edit mask and revised report hashes matched.
Both reports retained exact coverage, game bins, complete histories
and mate controls for every group. Four tracked JSON files total
545,264 bytes. The two exports used 167,698,590 bytes excluding
hard-linked frames. Initial local setup stopped on frame-link
permissions before scoring. A fresh export with link access ran
the unchanged protocol. No scientific deviations.

Next examine what limits recognition of strong games in June,
separating the peer reference distribution and display conversion
from tactical selection. Keep the original and corrected July
results as audit evidence only. Do not select thresholds on July.
