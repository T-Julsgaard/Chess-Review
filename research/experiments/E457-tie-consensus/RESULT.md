# E457 · Four agreeing scores leave most ties unresolved

2027-01-02 · [Plan](plan.md) · [Results and controls](train-results.json)
· D025 June development · Insufficient beginner coverage

**Do not use this as a Peers tie-breaker.** With RMS Peers the rule
affected only four of 487 judged 800–999 pairs in the two general
samples. All four agreed with the tactical ordering. Each sample
had fewer than 40 ties even before the four-way filter. Neither met
the required coverage. On incomplete 1400–1799 general fit pairs,
two ties were resolved correctly and four incorrectly.

## Four-way agreement

Compare the same player's two games when their 50-point Peers displays
tie. Require both account-free percentiles and both Moves only estimates
to rank the games strictly in the same direction. Votes share engine
inputs. Correct means consistent with E324's tactical audit. It does
not certify a person's strength or which game a coach would prefer.

| RMS Peers | Pairs | Tied | Correct | Wrong | Unresolved | Change, pp |
|---|---:|---:|---:|---:|---:|---:|
| Calibration below 800 | 38 | 5 | 1 | 0 | 4 | +1.32 |
| General fit below 800 | 48 | 5 | 0 | 0 | 5 | 0.00 |
| Extra below 800 | 61 | 9 | 0 | 0 | 9 | 0.00 |
| Calibration 800–999 | 232 | 11 | 2 | 0 | 9 | +0.43 |
| General fit 800–999 | 255 | 21 | 2 | 0 | 19 | +0.39 |
| Extra 800–999 | 260 | 20 | 1 | 1 | 18 | 0.00 |
| Calibration 1000–1399 | 459 | 35 | 8 | 1 | 26 | +0.76 |
| General fit 1000–1399 | 1,759 | 159 | 24 | 6 | 129 | +0.51 |
| Calibration 1400–1799 | 349 | 31 | 6 | 3 | 22 | +0.43 |
| General fit 1400–1799 | 2,037 | 169 | 19 | 10 | 140 | +0.22 |

No cell reached 40 resolutions for a conditional interval. At 800–999
the two general samples resolved 18.18% and 9.52% of ties. Even always
resolving every tie correctly would gain at most 2.37 and 4.12 points
respectively. The increase assumes half credit for each original tie.

## Scope of the effect

These totals include extra beginners and are descriptive. All 5,498
judged pairs kept their original strict rankings where present.
Comparisons over each of 9,795 triples preserved strict direction and
passed antisymmetry and transitivity checks. An undecided comparison
is a lack of evidence.

| Baseline | Tied | Correct | Wrong | Still tied | Overall gain, pp |
|---|---:|---:|---:|---:|---:|
| RMS | 465 | 63 | 21 | 381 | +0.38 |
| Current SF19 | 274 | 85 | 26 | 163 | +0.54 |
| Learned | 449 | 59 | 22 | 368 | +0.34 |

On current SF19 pairs where both displays matched their own rounded
accounts, 27 of 36 pairs tied. Agreement resolved seven correctly
and six incorrectly. This small group is particularly relevant to
repeated account-matching complaints. Across all histories with
three identical displays, four-way agreement distinguished at least
one pair for 31 of 84 RMS, 21 of 28 current and 47 of 104 learned
histories. These counts include unlabeled games and say nothing
about correctness.

On RMS ties, requiring only both Moves only scores yielded 197 correct
and 93 incorrect resolutions. The two percentiles alone yielded
145 and 97. Greater reach increases the count of errors. No control
replaces the predeclared rule. This pairwise test cannot fix a
single-game estimate.

## Reproduction and follow-up

Freeze `6af4beab33f87e0ccb5c85921298cf196950e540`, ignored run
`ef156b7d4f744ef4bcc8d963a0074b59`. [Main](train.json) and
[replay](train-replay.json) took 60.101 and 60.210 seconds on one
logical processor. [Receipt](train-receipt.json), normalized records
and results matched. Four tracked JSON files total 388,455 bytes.
Earlier E452–454 aggregate hashes reproduced. No additional engine
searches, runtime edits, deployment or deviations.

Next return to the original single-game question. Use the already
verified E391 perfect lines and their one-move alternatives to check
both new performance paths, including how often exceptional displays
still move with account rating, and keep the strength estimate separate.
