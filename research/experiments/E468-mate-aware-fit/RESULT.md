# E468 · Retraining after the mate correction does little for Peers

2027-01-02 · [Plan](plan.md) · [Results and checks](train-results.json)
· D025 June development · Hold both displays

**Keep the correction to the benchmark. Neither new fit passed.**
At 800–999, pooled Peers retained the advantage over RMS in both
general samples. It still lost below 800, and a small intermediate
subset still lost. The account-free percentile lost its small
800–999 advantage in general fit. No extension changes.

## Hold the comparison fixed

[E467](../E467-mating-decision/RESULT.md) established which delivered
mates had been counted against players. The general training sample
went from 4099 to 4043 comparisons. The revised fit used the
same five held-player folds, optimizer, rank pooling, display and
comparators. Each row below scores identical game pairs for all
three methods. Ties earn half credit. General samples exclude extra
beginner histories. The two sets of pairs overlap.

| Display and benchmark | Pairs | RMS | Old pooled fit | Refit |
|---|---:|---:|---:|---:|
| Peers, original | 5177 | 65.08% | 66.80% | 66.76% |
| Peers, corrected | 5118 | 65.43% | 67.16% | 67.12% |
| Peers, corrected exceptional | 955 | 69.74% | 71.88% | 71.88% |
| Percentile, original | 5177 | 65.29% | 67.14% | 67.06% |
| Percentile, corrected | 5118 | 65.70% | 67.51% | 67.45% |
| Percentile, corrected exceptional | 955 | 70.05% | 72.09% | 72.04% |

On the 5118 corrected pairs the refit gained 11 strict wins and
lost 14, all 14 becoming ties. Including other tie transitions,
the net change was −2.5 wins with half credit, or −0.049 percentage
points. The greater apparent change from 66.80% to 67.16% came
entirely from revising the benchmark.

## What happened by rating?

Changes below are percentage points versus RMS on corrected pairs.
Calibration and held-out predictions within general fit stay separate.

| Group | Calibration pairs | Peers | Percentile | Fit pairs | Peers | Percentile |
|---|---:|---:|---:|---:|---:|---:|
| Below 800 | 38 | −1.32 | −3.95 | 48 | −2.08 | 0.00 |
| 800–999 | 231 | +3.03 | +3.03 | 251 | +3.19 | −0.20 |
| 1000–1399 | 457 | +1.75 | +1.86 | 1737 | +2.25 | +1.70 |
| 1400–1799 | 349 | +2.15 | +1.86 | 2007 | +0.92 | +1.99 |

The 800–999 Peers intervals were 0.00 to +6.28 and +0.60 to +5.78.
The first missed a strictly positive lower bound. On 63 incomplete
1400–1799 calibration pairs, Peers and percentile still lost 1.59
and 3.17 points. In general fit the same Peers subset tied RMS
but lost 0.52 points against the old fit. Below 800 the samples
remain small. Intervals condition on fit. Extra beginner results
are separate in the linked evidence.

Against the prior pooled fit on unchanged control pairs, Peers
slipped 0.12 points on 1279 mate comparisons and 0.03 on 4420
material comparisons. The corresponding percentile changes were
+0.08 and −0.11. The mate and material protections apply separately
in each sample, including a 0.22-point Peers decline on calibration
material pairs. No strict reversal of a joint win occurred.

## What a player might see

Of 28,050 general games, 275 Peers displays rose and 282 fell,
none by 300 or more. Among the 398 corrected games, six rose and
two fell. A training change does not add a direct bonus to a mate.
Rounded account matches rose from 2036 to 2039, still below RMS's
2075. Flat triples stayed at 74 against RMS's 82. The percentile
had four flat triples against two for RMS. This single-game
percentile is separate from the three-game strength model.

## Verification and next action

Freeze `01f530afa9b8e7d6a7b3e7870a88b9faa6dc6a68`, ignored run
`7f9d112f9f954cff8a15a08cfa8a3ee8`. [Main](train.json) and
[replay](train-replay.json) took 142.727 and 141.728 seconds on one
processor. The [receipt](train-receipt.json), prior checks, both
E467 edit arrays, normalized records and results matched. Four
tracked JSON files total 317,446 bytes. No new searches or deviations.

Next verify the previously reported E335 July comparison on its own
corrected benchmark. Keep the original scoring models frozen and
these failed June fits out of the July test.
