# E335 · Larger mistakes help order two games by the same player

2027-01-01 · [Interactive results](report.html) · [Plan](plan.md) · [Test](test-results.json) · [Main](test.json) · [Replay](test-replay.json)

**RMS Peers passed all prespecified checks on independent July
players.** Proceed to practical evaluation and independent judgment.
The result is about ranking game performance. It cannot certify
an account rating, an exact size of a rating swing or the perceived
quality of a game. No production change.

## Same player, two contrasting games

RMS uses the root mean square of move losses so that larger mistakes
carry more weight. The reference comes from 30,000 June games. E330
identified this measure after its primary blend failed on August.
Freeze the formula and reference for [July](../../datasets/D026-fresh-confirmation/README.md).
The panel excludes previously reserved people, including opponents.
It tests new players within a historical blitz sample.

Use one pair per player per comparison, a gap of at least five
percentage points in the independent legal audit's adverse-decision
rate, and the 50-point grid. Score a cleaner game ranked higher as
one, a tie as half and a reversal as zero. Comparisons overlap.
All selected primary pairs had common peer support. Unit weights
in the natural sample, no supplemental beginners in this table.

| Natural group | Pairs | Current SF19 | E313 | RMS |
|---|---:|---:|---:|---:|
| Below 2000 | 3,859 | 58.06% | 63.92% | 65.55% |
| Same result below 2000 | 1,760 | 56.42% | 60.28% | 62.33% |
| Exceptional contrast below 2000 | 649 | 59.94% | 66.87% | 69.41% |
| Below 800 | 98 | 65.31% | 66.84% | 69.90% |
| 800–999 | 292 | 55.65% | 67.12% | 68.84% |
| 1000–1399 | 1,554 | 57.79% | 63.48% | 65.09% |
| 1400–1799 | 1,477 | 58.53% | 64.52% | 65.74% |
| 1800–1999 | 438 | 57.42% | 60.62% | 63.36% |

Below 2000 the paired gain was 7.49 percentage points over current
SF19 [5.96, 9.04], 1.63 over E313 [0.91, 2.37] and 1.75 over June
arithmetic [1.02, 2.50]. These 95% intervals use 5,000 fixed-mix
player resamples. Holding the account rating fixed across games
gave 65.99% for RMS. Against E313 the exceptional contrast improved
by 2.54 points [0.92, 4.24]. These contrasts are tactical proxies,
with no external reviewer labels. Stronger ordering can coincide
with modest absolute recognition.

## How much still fails?

Against E313, 322 pairs improved and 229 worsened. Of these, 65
changed from outright reversal to correct and 32 went the other way.
RMS matched the rounded account on 7.31% of below-2000 games and
showed the same number in all three games for 0.94% of histories.
A 300-point swing occurred on 10.75% of games. The separate
[one-move intervention](../E341-move-response/RESULT.md) found
slightly fewer visible increases than E313. Check both kinds of
evidence before recommending a display change.

## Verification

D001 D002 guarded test preflight passed. At `e9b44b40`, main and
committed export matched on 24,045 games, 770,383 decisions, 108
parity checks, receipt, code, input and aggregate hashes. They took
870 and 872 seconds. Reuse D026 and the E297 exclusion cache. Run
[replay.ps1](replay.ps1) with `-Task test` and compare against test.json.
The [offline report verifier](../E330-peer-quality/report.mjs) with
`--july` reproduced 90 views. No new searches were required.

## Direction matters

For the 649 exceptional contrasts below 2000, RMS put the cleaner
game higher 430 times, tied 41 and put it lower 178 times. The 69.41%
agreement figure includes half credit for ties. For all 3,859 contrasts
the corresponding counts were 2,364, 331 and 1,164.

The combined directional check passed, but the improvement came from
the worse games. The following percentages concern a gap of at least
300 points from the rounded account. The last column counts pairs
with a large move in the wrong direction for either game.

| Method | Cleaner game higher by 300+ | Worse game lower by 300+ | Either opposite |
|---|---:|---:|---:|
| Current SF19 | 19.88% | 26.04% | 21.57% |
| E313 | 7.40% | 10.94% | 6.32% |
| June arithmetic | 5.08% | 12.79% | 6.63% |
| June RMS | 5.24% | 14.02% | 5.70% |

The secondary mate comparison was also weaker than E313, 64.45%
against 65.39% across 955 contrasts. The realized-material comparison
improved from 55.41% to 58.04% across 1,747 contrasts. These are
descriptive subgroup comparisons. The legal audit orders two games.
It does not assign a correct rating difference to either one.
Evaluate positive and negative responses separately on development
data before considering any scale change.
