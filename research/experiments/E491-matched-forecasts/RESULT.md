# E491 · A useful targeting signal still leaves beginner losses

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June fit

**Keep the timing and assignment evidence for diagnosis. Reject the
rule for release.** Among 10,000 players the timed adjustment saved
1.36 points in mean absolute error against its original forecast.
Giving comparable players the same mix of changes at random saved
0.36 in expectation. The extra 1.00 point does not close the losses
at 800–999 or 1000–1399. No extension changes.

## How much did assignment matter?

B averages three E315 forecasts. Rank is E414. Switch is the E418
choice between rank and history. The [E490 adjustment](../E490-supported-reductions/RESULT.md)
retains only the downward distance supported by the original and
all four training deletions. The comparison uses the 50-point
display and exact rating immediately before game three. Positive
gains mean lower mean absolute error versus the corresponding
original rank or switch.

Within the timed switch, 271 groups with identical displayed B,
displayed switch, fold and clock availability had more than one
possible adjusted display. They contained 3,890 players and 1,370
of the 1,426 changes. The other 194 singleton groups and 383
constant groups contribute identically to both arms. Every
assignment permutes donor indices within a group, preserving the
display histogram and permissible endpoints. Compute the exact
reference mean over all donors including each player themselves.
Use 5,000 shuffles to describe variation around that mean.

| Forecast | Observed gain | Expected shuffled gain | Extra gain | Central 95% of shuffles | Already-low cuts observed / expected |
|---|---:|---:|---:|---:|---:|
| Timed switch | 1.360 | 0.360 | 1.000 | −0.004 to 0.729 | 1,348 / 1,396.4 |
| Timed rank | 0.593 | 0.097 | 0.496 | −0.157 to 0.349 | 1,273 / 1,313.5 |
| Plain switch | 1.455 | 0.885 | 0.570 | 0.484 to 1.275 | 1,331 / 1,368.4 |
| Plain rank | 0.471 | 0.221 | 0.250 | −0.036 to 0.477 | 1,259 / 1,280.4 |

No shuffle matched the primary timed switch gain. Its remaining
cuts from displays at or below target cost 96,000 points versus
100,875.65 expected. It removed 322 originally helpful reductions
versus 367.09 expected. There were 764 losses of at least 100 points
versus B, compared with 789.06 expected. This meets the registered
diagnostic criteria. Plain rank fell within its reference range.

## Who still loses?

| Rating | Players | Movable / changed among movable | Timed switch gain | Expected shuffled gain | Extra gain |
|---|---:|---:|---:|---:|---:|
| Below 800 | 63 | 40 / 12 | −24.60 | −40.95 | +16.35 |
| 800–999 | 363 | 202 / 72 | −19.90 | −24.92 | +5.02 |
| 1000–1399 | 2,902 | 1,348 / 504 | −1.54 | −2.79 | +1.25 |
| 1400–1799 | 4,118 | 1,530 / 528 | +3.47 | +2.74 | +0.73 |
| 1800–1999 | 1,496 | 489 / 167 | +5.29 | +5.01 | +0.29 |
| 2000–2499 | 1,058 | 281 / 87 | +4.40 | +4.32 | +0.08 |

The two beginner bands and the top band miss 100 movable changes.
Avoid claims about individual targeting in those bands. At 1000–1399
the actual assignment recovers 1.25 points compared with shuffling
and still loses 1.54 points against the original switch. The original
switch itself already cost 6.35 points against timed rank there.

The reference keeps between-group effects and shared fits. Players
within a group can differ in raw estimates, even when both displayed
endpoints agree. Shuffling breaks that information too. These are
conditional comparisons on development histories and cannot establish
causation, isolate refitting or predict performance on new players.
E490's pair results examined which cut started too low. This study
also measures how large the mistakes were and how much useful
correction was retained.

Next compare observed assignments with ones preserving the order
of the original unrounded estimates within groups. Quantify how
much simple rounding information explains before spending more
time on refitting. Keep the original band and individual protections.

## Reproduction

[Main](train.json) and [replay](train-replay.json) from frozen
`a6ccf1b6d38b44e661b1aacc5600b0f83deaa695` took 74.373 and 75.441 seconds
on one logical CPU. Run `1ee8750cfb414a2cab80f98ad901aeb6` reproduced
E415, E418, E489 and E490, then matched the [receipts](train-receipt.json),
normalized records and results. The four JSON files total 111,892
bytes. All 690 tests, source checks and packaged engine verification
passed. No new searches, downloads, July comparisons or protocol
deviations.
