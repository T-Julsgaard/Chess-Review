# E499 · Charging for intermediate harm reduces activity and errors

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June fit

**Keep the cost comparison for research. Reject release.** Doubling
the training cost of harmful intermediate changes reduced the timed
model's displayed changes from 4,350 to 2,231. It retained both
beginner targets and improved intermediate error versus the otherwise
identical neutral model. It still increased mean error by 7.25 and
3.98 points in the two intermediate bands versus keeping rank.

## Direct alternatives

Start at E414 rank R. The player can keep R, move toward the
three-game mean B when higher or move toward E321 history H when
eligible. Score each alternative directly relative to R on both
scales. Each training target uses the player's observed error change.
The primary doubles losses for players rated 1000–1799 during training
only. Penalized and neutral models use the same half population and
half equal-band weights. Timed and plain predictions use the same
10,000 general June histories and exact rating before game three.

Beginner gains are points saved versus B and must reach 87.63 and
67.47 displayed points. Intermediate gains are versus R and must
be nonnegative. Further cuts begin at or below target.

| Display forecast | Below 800 | 800–999 | 1000–1399 | 1400–1799 | Overall error | Further cuts B / R |
|---|---:|---:|---:|---:|---:|---:|
| E497 timed | 149.87 | 75.81 | −20.71 | +1.45 | 171.67 | 394 / 429 |
| Timed neutral | 174.48 | 114.46 | −12.94 | −12.47 | 174.19 | 1,150 / 1,002 |
| Timed penalty | 160.98 | 84.07 | −7.25 | −3.98 | 171.32 | 1,268 / 466 |
| Timed penalty, unit weights | 31.75 | 19.45 | −0.43 | −1.05 | 171.95 | 1,224 / 11 |
| Timed penalty, raises only | 26.19 | 18.63 | −0.60 | −1.33 | 171.50 | 1,077 / 0 |
| Timed penalty, decreases only | 160.98 | 84.07 | −6.65 | −2.65 | 174.01 | 1,845 / 466 |
| Plain neutral | 172.89 | 111.42 | −14.08 | −13.72 | 177.82 | 1,222 / 1,078 |
| Plain penalty | 157.02 | 77.01 | −7.79 | −4.78 | 174.71 | 1,339 / 500 |

Versus B the timed penalty saved 4.55 and 6.42 points in the
intermediate groups. It gave up part of the improvement already
provided by R. Raw gains in the four columns were 164.88, 85.85,
−7.22 and −3.98 timed, and 162.25, 79.25, −8.04 and −4.78 plain.
The raw beginner requirements were 90.05 and 68.73.

Relative to timed neutral, the penalty saved 2.87 points overall
[2.08, 3.60], 5.68 at 1000–1399 [3.73, 7.55] and 8.49 at 1400–1799
[7.41, 9.57]. It cost 13.49 [6.35, 21.43] below 800 and 30.39
[25.52, 35.52] at 800–999. Plain overall gain was 3.10 [2.30,
3.90]. Intervals resample players within bands 5,000 times with
fits fixed. Below 800 there are only 63 players against 100 required.

## Fewer changes versus better choices

Within each held fold, clock availability, displayed R and identical
available display values, redistribute the same displayed assignments
including holds. The reference is the exact expectation over donors.
This preserves the number and size of movements. The extra gain is
conditional on these groups, with no causal or transfer claim.

| Policy | Changes | In variable groups | Gain vs R | Expected | Extra |
|---|---:|---:|---:|---:|---:|
| Timed penalty | 2,231 | 1,126 | 2.872 | 2.440 | 0.431 |
| Timed neutral | 4,350 | 1,914 | 0.002 | −0.519 | 0.521 |
| Plain penalty | 2,245 | 1,088 | 2.247 | 1.761 | 0.486 |
| Plain neutral | 4,556 | 1,998 | −0.856 | −1.297 | 0.441 |

Most of the difference between the two timed policies persisted
under reassignment. Timed penalty saved 1.75 points above expected
at 800–999 and 0.80 and 0.25 in the intermediate groups. The
below-800 contrast had only 20 movable changes. Harm from further
cuts against timed R totaled 44,750 points versus 46,477 expected.

Both directions were available to 1,713 timed players. Of these
14 received displayed raises and 694 received decreases. Across
the entire sample 984 raises saved 2.69 points on average and
1,247 reductions saved 0.18 using the whole sample denominator.
At 1000–1399 all 32 raises hurt, as did 439 of 785 reductions.
At 1400–1799 all 136 reductions hurt. In total 577 of 1,654
further cuts from B were removed and 191 added. There were 317
cuts from rounded ties versus B and 128 versus R, with overlaps,
and 319 increases of at least 100 in displayed error versus R.

## Next action and verification

Compare with local training outcomes at similar raw B, R and H.
Keep fixed choices, costs and reference populations. Test whether
the local estimates improve within-group targeting after
accounting for the number of changes.

[Main](train.json) and [replay](train-replay.json) reproduced
the E497 proof and predictions at frozen revision
`73eeac25fcc3ad7bf98d0a49d7256206a59e9aa1`, run
`8213c251f76e4df09c132a961378d773`. They used 92.561 and 92.453
seconds on one logical CPU. [Receipts](train-receipt.json),
results and normalized records matched. The four JSON files total
734,918 bytes. All 741 tests and source and engine checks passed.
No protocol deviations, evaluation data, downloads, engine work
or production changes.
