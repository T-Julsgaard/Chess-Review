# E350 · The extra boost missed the positive performance checks

2027-01-01 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Keep RMS as the research comparison.** Adding up to 50 points for
high percentiles with substantial evidence moved three more cleaner
games past +300 on the exceptional contrasts below 2000. It also
moved one additional other game past that line. The net increase
was uncertain, the cleaner-game rate remained short of E313, and
ordering slipped in several groups. No production change.

## Cleaner and other games

Use observed accounts in 221 supported exceptional contrasts below
2000, one pair per player. Each method uses the same SF19 evidence.
The cleaner game has zero adverse decisions in the independent
legal-move audit and at least 20 decisions. The other has at least
two adverse decisions and the rate gap is at least ten percentage
points. These are tactical proxies. They cannot establish an exact
Elo difference or a human judgment about either game.

Rates restore the original June mix. Counts are actual sampled
games passing a +300 comparison against the rounded account. Each
direction is counted separately. The ranking gives half credit
for a tie.

| Method | Cleaner +300 | Other +300 | Other −300 | Cleaner −300 | Ordering |
|---|---:|---:|---:|---:|---:|
| Current SF19 Peers | 49 (21.91%) | 35 (14.13%) | 24.74% | 12.20% | 62.82% |
| E313 | 18 (9.67%) | 2 (0.94%) | 11.76% | 1.38% | 66.32% |
| RMS | 13 (7.35%) | 3 (1.08%) | 14.40% | 2.46% | 70.54% |
| RMS with extra boost | 16 (9.05%) | 4 (1.73%) | 14.40% | 2.46% | 70.54% |

The cleaner minus other +300 rate gained 1.06 percentage points
over RMS (paired 95% interval −1.30 to +3.41). The increase on the
other game was 0.65 points, above the 0.5 limit. Keeping the same
account rating across all three games removed that increase, but
still missed the cleaner-game target of 9.67%. Raising the threshold
to +400 yielded 2.97% cleaner and 0.47% other, against 2.50% and
0.47% for RMS. At +200 the respective values were 21.17% and
4.37%, against 20.23% and 4.37%. Neither sensitivity replaces the
primary comparison.

## Ordering and stability

| Paired group | Players | RMS | With boost |
|---|---:|---:|---:|
| General | 1,246 | 66.27% | 66.22% |
| Below 2000 | 1,178 | 65.79% | 65.73% |
| Equal result below 2000 | 569 | 62.29% | 62.20% |
| 1000–1399 | 459 | 68.08% | 67.97% |
| 1400–1799 | 349 | 62.89% | 62.89% |

Across 1,178 pairs the raw gap rose from 87.41 to 88.80 points.
Five additional cleaner games and five other games crossed +300.
The net weighted increase was 0.20 percentage points [−0.38, 0.83].
The small ordering declines still miss the frozen no-loss rule.
Under a fixed account the under-2000 ordering fell from 66.04%
to 66.01%. No negative flags or short-game estimates changed.

Of 6,399 supported games among 2,133 players below 2000, 467 matched
their displayed account under both RMS variants (7.38% weighted).
Twelve players had the same score in all three games with each
variant (0.55% weighted), versus ten with the current formula.
Positive flags went from 323 to 374. The biggest rate increase
was among games with at least 40 decisions (3.14% to 4.85%).
The extra boost does not address unchanging estimates.

## Verification

The two isolated exports at `c4c1b959` took 506 and 511 seconds on
one CPU. They verified 221,646 decisions in 6,951 games using no new
searches. The admission, membership, code and result digests matched.
All size, support and interval prerequisites passed. Intervals use
5,000 fixed-mix player draws without refitting and omit the effect
of repeated June development. Do not select another threshold on
these results.
