# E502 · Reassigning cuts within the same rank cannot protect 1400–1799

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June fit

**Reject fixed cut counts within displayed ranks.** Even with
perfect knowledge of ratings, keeping the same number of first
cuts in each rank and time control forces 63 harmful reductions at
1400–1799. The best possible mean still loses 2.64 displayed and
2.79 raw points there. Removing the time control constraint alone
leaves 58 harmful cuts. Removing the rank constraint alone leaves
four. These bounds describe an experimental comparison. The extension
does not assign cuts by quota.

## When can recipients change?

Reproduce [E501](../E501-fixed-action/RESULT.md) for all 3,519
timed opportunities among 10,000 general June histories. Preserve
1,247 [E499](../E499-band-cost/RESULT.md) downward decisions. Give
each recipient the first 50-point displayed step below E414 rank R.
Use the same interpolated raw step in every comparison. Gains are
reductions in mean absolute error against exact blitz rating before
game three, per eligible player in the stated group. All comparisons
respect held folds and clock availability. Rank means displayed R.
Control means base plus increment.

| Additional count constraints | Groups | Forced cuts | Interchangeable cuts | Fewest harmful cuts overall | Fewest harmful at 1400–1799 | Best display gain at 1400–1799 |
|---|---:|---:|---:|---:|---:|---:|
| Rank and control | 362 | 773 | 474 | 440 | 63 | −2.64 |
| Rank | 122 | 632 | 615 | 423 | 58 | −2.43 |
| Control | 56 | 13 | 1,234 | 69 | 4 | +3.68 |
| Neither | 10 | 0 | 1,247 | 6 | 1 | +3.84 |

Harm here means increased displayed error. Each column optimizes
its own objective. The best mean for one band permits shifting harm
to others. Positive ceilings do not establish joint feasibility.
With both constraints, 39 cuts were in singleton groups, 734 more
were forced by all-cut groups, 1,651 people had to stay at R, and
1,095 people could exchange 474 cuts. At least 370 cuts overall
started at or below target. Overshooting also hurts accuracy.

## Can clocks choose better recipients?

At fixed rank and control, the clock model replaced 91 recipients
versus the summary model. It saved 0.09 displayed points overall
[−0.26, 0.47]. Without either constraint the difference was 0.36
[−0.15, 0.88]. Both paired intervals include zero. Each uses 5,000
player draws within rating bands with assignments and fits fixed.

| Fixed rank and control | Cuts | Overall gain | Below 800 | 800–999 | 1000–1399 | 1400–1799 |
|---|---:|---:|---:|---:|---:|---:|
| E499 recipients | 1,247 | 2.642 | 50.000 | 40.392 | 0.305 | −5.695 |
| Summary | 1,247 | 2.602 | 50.000 | 40.234 | 0.110 | −5.486 |
| Summary plus clocks | 1,247 | 2.695 | 50.000 | 39.601 | 0.439 | −5.528 |

Randomly reassigning within these cells has expected overall gain
2.04. Clock selection lowered 132 players in the upper intermediate
group. All 132 were already at or below target. It also missed the
800–999 preservation requirement on both scales. Do not pursue
this restricted selection.

## How many decisions would have to be skipped?

Here use a single assignment across all bands with access to the
true ratings. Each cut must avoid a low start on either scale, a
rounded tie and any increase in displayed or raw error. Keep safe
E499 beginners first. Fill up to each group's capacity with other
safe players, beginners first. Excess slots must stay unused.
This counts only new harm from R and leaves any earlier B-to-R
harms untouched.

| Count ceilings | Minimum skips | Cuts made | Both beginner first-step gains retained on both scales |
|---|---:|---:|---|
| Rank and control | 455 | 792 | Yes |
| Rank | 435 | 812 | Yes |
| Control | 82 | 1,165 | Yes |
| Neither | 6 | 1,241 | Yes |

For rank and control the joint assignment keeps 58 cuts below 800,
285 at 800–999, 449 at 1000–1399 and none higher. Displayed gains
are 50.000, 44.975, 12.191 and 0 respectively. These gains can exceed
the fixed-count bounds because the assignment can withhold harmful
cuts. This is a feasibility demonstration using the answers. It
does not meet or test the full multi-step beginner goals.

## Next and reproduction

Test whether a model can learn to abstain across displayed ranks
without knowing ratings. Distinguish the effect of fewer changes
from selecting better recipients. Keep both beginner targets and
the two intermediate groups separate on both scales.

[Main](train.json) and [replay](train-replay.json) reproduced
the E493, E497, E499 and E501 downward predictions. Frozen revision
`941f4781c411dd52bed4b2e71642411dd17b2073`, run
`e313ee3b0c164cfc87762f5a5e19467f`. One logical CPU for
42.998 and 42.784 seconds. [Receipts](train-receipt.json), results
and normalized records matched. The four JSON files total 196,723
bytes. All 761 tests and source and engine checks passed. No
deviations, new searches, downloads, July access or production edits.
