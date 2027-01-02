# E427 · July does not confirm the primary within-display signal

2027-01-02 · [Plan](plan.md) · [Results](test-results.json) · [Run](test.json) · [Replay](test-replay.json) · [Permission](test-receipt.json)

**The three primary checks were inconclusive. Keep the individual
correction out.** On 8,000 general July players the fixed rule
increased displayed error relative to the E419 starting forecast.
Matching estimates more precisely than the display is insufficient
evidence for the proposed raise.

## Frozen comparison

Use the original [June comparison](../E426-raw-evidence/RESULT.md)
and [locked July forecasts](../E419-july-switch/RESULT.md). Among
3,370 timed opportunities match the same displayed rank R,
three-game mean B, median M, history forecast H, switch status
and E404 fold identifier. All July predictions use the same
frozen June models. The fold identifier is only a matching key.

The 2,003 matching groups yielded 897 disjoint pairs, covering
1,794 players. Give one raise per pair to the higher unrounded R.
Compare the same start and end displays and the same number of
raises with uniform random assignment within each pair.

| Primary timed comparison | June | July [95% limits] | July denominator |
|---|---:|---:|---:|
| Correct order by exact rating | 53.33% | 51.84% [48.49, 55.07] | 897 pairs |
| Correct assignment if one helped and one hurt | 56.89% | 54.23% [49.21, 59.26] | 378 pairs |
| Extra points saved per pair vs random | +4.75 | +3.57 [−0.20, 7.37] | 897 pairs |

The point estimates favored using R. All three lower limits missed
their registered thresholds. This leaves uncertainty about a small
effect. Against keeping both displays unchanged, the assignment
**increased** error by 3.91 points per pair. Random assignment
increased it by 7.48. A perfect assignment with the same number of
raises could save 27.72. Even an advantage over random assignment
would not establish that the raise is useful.

With the median omitted, 1,327 disjoint timed pairs yielded
51.32% ordering, 52.15% correct on opposite outcomes and 2.14
[−1.24, 5.76] points relative to random. The strict plain control
had 925 pairs and stronger results, 55.41%, 55.67% and 4.85
[1.03, 8.57]. That was a secondary comparison with a different
population of pairs. It cannot replace the registered primary result.

## Standalone effect

For every eligible player with a positive R remainder, raise the
E419 estimate S to the higher of R and B. Among 1,885 timed raises,
987 increased error. Randomly reassigning the same number in each
matching group would yield 1,002.56 such losses in expectation.
The rule cost 19,866 points of absolute display error versus keeping
S, or 2.48 per player across all 8,000. The plain rule also cost
11,780 points overall, with 992 losses among 1,944 raises.

| Rating | Keep S vs B | Timed rule vs B | Timed rule vs B raw |
|---|---:|---:|---:|
| Below 800 | +162.64 | +80.81 | +82.23 |
| 800–999 | +77.53 | +30.58 | +32.29 |
| 1000–1399 | +7.84 | −2.22 | +0.03 |
| 1400–1799 | +6.83 | +11.35 | +10.45 |

Gains are reductions in mean absolute error against the exact
rating before game three. The two display targets were 93.82 and
67.77. There were 533 further cuts from already-low B displays
and 102 from R. Before rounding these counts were 1,111 and 109.
None of the ten fixed rules met all average requirements.

## Verification and next action

Two clean exports of `1e2168d2` took 104.47 and 103.81 seconds
on one logical CPU. Each verified both June locks, the June signal,
all 24,045 game identities, player and opponent exclusions, timing
cache, decision proofs and complete E419 result. Fifteen supplemental
histories were excluded. Receipts and results matched. Four JSON files
total 379,163 bytes. The combined run passed 251 tests including
the six E426 checks repeated by the E427 suite. Source and engine
verification passed. [Rerun](plan.md#reproduction) with the verified
E414 timing cache. No new searches, fitting or production changes.

July is separate from June but has prior research uses. Do not tune
on it. Close this correction family. Check the role, prior use,
overlap and available features of June supplemental beginner histories
before considering additional development fits.
