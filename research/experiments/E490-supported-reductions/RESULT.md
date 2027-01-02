# E490 · Smaller reductions save upper intermediates and cost beginners

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June fit

**Reject the universal reduction limit.** On the timed history
adjustment it improved average displayed error by 1.36 points,
but gave up 19.90 points at 800–999 and cost 1.54 at 1000–1399.
The portion of the cut surviving every refit could not identify
unsafe reductions reliably. No rating or performance changes.

## Who gained and who lost?

Use the 10,000 general June histories and exact blitz rating before
game three. B averages the three E315 forecasts. R is E414 rank.
The second stage is the E418 protected choice between R and E321
history H. The four [E489 refits](../E489-training-stability/RESULT.md)
exclude the held players plus one additional fold apiece.
Evaluate the two stages separately. If a forecast decreases from
B, keep only the decrease supported by the original and every
refit. Upward forecasts remain unchanged. Round once to 50 points.

| Timed forecast | Mean absolute error | Below 800 gain vs B | 800–999 gain vs B | 1000–1399 gain vs R | 1400–1799 gain vs R |
|---|---:|---:|---:|---:|---:|
| Original rank | 174.19 | 26.19 | 18.63 | 0.00 | 0.00 |
| Rank, direction agreement | 174.08 | 25.40 | 17.94 | −0.55 | +0.36 |
| Rank, closest | 173.60 | 13.49 | 9.95 | −4.78 | +2.73 |
| Original switch | 174.22 | 146.70 | 71.23 | −6.35 | −2.01 |
| Switch, direction agreement | 173.68 | 137.97 | 64.77 | −5.23 | −1.14 |
| Switch, closest | 172.86 | 122.10 | 51.33 | −7.89 | +1.45 |

Direction agreement keeps the full reduction when every refit
is also below B. Even that falls short of 67.47 at 800–999. The
closest switch before rounding saved 125.71 and 51.75 against
90.05 and 68.73 required in the two beginner bands. Its raw loss
against R was 8.31 points at 1000–1399. The closest plain switch
saved 104.63 and 37.74 displayed points respectively and cost
8.65 at 1000–1399 versus plain rank. Vetoing all decreases raised
timed overall error to 175.52 for rank and 175.17 for the switch.

For the timed switch the change in displayed error relative to
the original switch favored the closest rule by 1.36 [0.82, 1.92]
overall. The gain by increasing rating band was −24.60 [−39.68,
−11.90], −19.90 [−25.44, −14.63], −1.54 [−2.85, −0.18] and
+3.47 [2.84, 4.11] through 1799. These conditional 95% limits use
5,000 paired player draws within fixed bands. They are development
results. Actual rating bands were used only to score outcomes.

## How many harmful reductions were prevented?

An unsafe cut starts at or below the exact target and lowers that
display again. A helpful cut strictly reduces display error. Other
cuts may overshoot or leave absolute error unchanged.

| Timed stage | Original unsafe | Removed | Shortened | Unchanged | Helpful removed / shortened |
|---|---:|---:|---:|---:|---:|
| Rank | 1,654 | 381 | 210 | 1,063 | 305 / 326 of 1,891 |
| Switch | 1,771 | 423 | 224 | 1,124 | 322 / 328 of 2,003 |

After the closest switch rule, 1,348 further cuts versus B
remained. Their total contribution to error fell from 136,800
to 96,000 points. Across all players the number whose absolute
error rose by at least 100 versus B fell from 1,019 to 764.
There were still 303 cuts from the rounded target, overlapping
the other counts. Relative to R, the closest switch still made
131 cuts from an already low display. The support and individual
protections fail, including only 63 observations below 800.

## Does agreement predict safety within comparable cuts?

Match on displayed B and end value, clock support and outer fold.
Within each group pair adjacent raw reduction sizes. For timed
rank, 3,789 cuts yielded 1,807 pairs, including 811 where only one
starting display was at or below target. The smaller supported
fraction identified that player 49.38% of the time (95% interval
46.05–52.77%). The smaller original raw reduction scored 51.42%,
giving a difference of −2.03 percentage points [−6.54, +2.59].
Greater refit standard deviation scored 49.08%. For the timed switch
the supported fraction scored 51.78% [48.63, 54.98] on 873 discordant
pairs. Plain rank and switch scored 51.83% and 52.19%. No arm met
the diagnostic criteria.

The next useful question is how much of the average improvement
comes simply from raising estimates. Compare against rules given
the same changes inside comparable prediction groups, assigned
without the refit signal. Measure the excess value of assigning
the reduction to a particular player before investing in more
refits. Keep the two stages and original beginner targets separate.

## Reproduction

Frozen source `4d37da757492914c6a4b320a42349668b5972827`, run
`99a48ede31eb42db96c97b0ce81dbe00`. [Main](train.json) and
[replay](train-replay.json) used 64.112 and 63.807 seconds on
one logical CPU. Each verified its corresponding earlier held
archive, reproduced E415, E418 and E489, and returned matching
[receipts](train-receipt.json), normalized records and results.
The four tracked JSON files total 825,159 bytes. All 683 tests
and source and engine checks passed. No protocol deviations.
