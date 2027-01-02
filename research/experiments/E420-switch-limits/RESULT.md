# E420 · Changing the cutoff or weighting cannot close the gap

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Permission](train-receipt.json)

**Retire the search for a better cutoff on this score.** On 10,000
June histories even a gradual rule based only on the E418 benefit
score cannot preserve the 1400–1799 rank estimate's mean accuracy
and meet the 800–999 raw target. This finding concerns a common
nondecreasing fraction of the downward gap. A model using additional
information or different actions could behave differently.

## What was measured?

B is the three-game mean of E315 estimates. R is the E414 rank
forecast and H the lower E321 history estimate on eligible cases.
Gains are points saved in mean absolute error against the exact
pregame rating for game three. To keep half the benefit of H versus
B, we need display gains of 87.63 below 800 and 67.47 at 800–999.
The raw targets are 90.05 and 68.73. The additional question is
whether this can be done without losing any of R's improvement at
1000–1399 and 1400–1799.

### Full changes above a cutoff

Each row scans every possible cutoff, including switching nobody,
and treats equal scores as one block. The third column counts rules
meeting all group targets against B on both scales. None also
preserved both intermediate means against R.

| Score | Cutoffs | Meet B targets | First number switched retaining both beginner gains | Further low intermediate displays at that point |
|---|---:|---:|---:|---:|
| Timed weighted | 3,520 | 569 | 589 | 185 |
| Plain weighted | 3,567 | 5 | 709 | 233 |
| Timed natural | 3,520 | 430 | 1,105 | 399 |
| Plain natural | 3,567 | 0 | 1,476 | 566 |

At the first qualifying beginner prefix the primary timed weighted
rule saved 144.32 and 67.51 points in the beginner groups, costing
6.17 and 1.93 points versus R in the middle. It lowered 185 already-low
or equal intermediate displays, the minimum among qualifying prefixes
because the count can only increase. It also lowered 54 rounded ties,
which can overlap the 185. Before rounding there were 184 further
cuts. Keeping both intermediate means at least as good as R on both
scales allowed at most 18.63 display points at 800–999, achievable
already by R alone.

### Partial changes

Grant each beginner the best answer individually subject only to
the lower limit on scores implied by intermediate protection. A higher
or equal decision score must receive at least as large a fraction of
its own downward gap. The calculation allows the decisions for
different beginners to conflict. It also omits protection of rounded
ties above the exact rating. These deliberately optimistic bounds
still require intermediate cuts.

| Score | Maximum possible display gains with zero further cuts, below 800 / 800–999 | At least this many further displays | At least this many further raw cuts |
|---|---:|---:|---:|
| Timed weighted | 29.37 / 19.04 | 83 | 116 |
| Plain weighted | 21.43 / 10.80 | 126 | 162 |
| Timed natural | 28.57 / 19.18 | 165 | 326 |
| Plain natural | 20.63 / 10.39 | 246 | 417 |

For the timed weighted arm, even allowing 82 further intermediate
display cuts yields at most 67.36 at 800–999. At 83 the relaxed bound
reaches 67.49. This does not establish that 83 can be achieved.
Raw and display counts overlap and must not be added.

### Allow individual losses and protect only the mean

A stronger disproof comes from 1400–1799 alone. For any rule keeping
that group's raw gain over R nonnegative, adding 16 times that gain
to the 800–999 raw improvement over B can only raise the latter.
Even the upper bound on this sum was **44.94**, short of 68.73.
The corresponding ceilings were 30.85 plain weighted, 23.85 timed
natural and 12.05 plain natural.

For each of 512 fraction intervals we allowed an independent best
prefix, using the more favorable slope of absolute-error improvement
at the left edge. Slopes can only fall as a downward move passes the
target, so this overstates what a single consistent rule can earn.
The result holds for the observed June scores. It is not a population
estimate. Only 63 players were below 800 against the 100-player gate.
All prior harms of R relative to B remain relevant.

## Verification and next action

Two clean exports of `dbe662c2` took 48.29 and 47.91 seconds on one
logical CPU. The E415 and E418 caches, scores, full prior reports,
receipts and new results matched. Four JSON files total 110,858 bytes.
Six study tests include exhaustive small monotone policies on both
scales. All 209 related tests, source verification and packaged engine
hash checks passed. [Rerun](plan.md#reproduction) with the two
verified held caches. No July access, new searches or runtime changes.

Next isolate how much headroom remains for a decision that predicts
the risk of an already-low R separately from expected benefit. Check
whether independent evidence changes which players rank highest
before spending more compute on a new full model.
