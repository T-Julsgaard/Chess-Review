# E408 · Repeated errors outside clock pressure were too common

2027-01-02. **Reject recurrence as an added risk signal.** At
least one kind of error recurred in 3,905 of 4,207 supported
histories. This included 1,392 of 1,489 at 1400–1799. Lowering
all 1,392 to the history estimate would worsen 1,218 displays.

[Plan](plan.md) · [Results](train-results.json) · [Main](train.json)
· [Repeat](train-replay.json) · [Admission](train-receipt.json)

## What repeated?

Among 10,000 general June histories, the E321 plain forecast H
would display below the three-game E315 mean B for 4,241 people.
4,207 had usable clocks across all three games. For a repeat an
event had to occur in at least two games with a prior clock reading
of at least 10 seconds or one tenth of the base, whichever was
greater. The three types overlap. A player can appear in all three.

| Type | People with repeats | Expected under matched placement | People whose repeat status could vary |
|---|---:|---:|---:|
| Contested error | 3,867 | 3,865.2 | 15 |
| Adverse tactical event | 779 | 788.7 | 84 |
| Avoidable material exposure | 456 | 463.6 | 59 |

The reference preserves total events per person, game, opening
status, contested status and legal-choice band. It allows moving
events between pressure and ordinary-clock decisions in the same
stratum. None of the three types reached the required 100 players
with variable repeat status. Only 1,475 of 144,248 timed contested
decisions occurred under pressure. For many people there was
almost no room to change the pattern. The control does not account
for every difference in chess difficulty or prove causation.

## Prediction of worse displayed error

Repeat the [E404](../E404-pace-risk/RESULT.md) folds, holding out
whole groups with equal B display, H display and time control.
Both new fits include pace, tactical and move summaries, E344
persistence, opportunities, event totals and expected repetition.
Only one adds observed repetition. Lower Brier score means smaller
probability error. Ordering counts ties as half a success.

| Predictor | Brier | Worse vs improved, 24,508 pairs | Already low vs improved, 20,096 pairs |
|---|---:|---:|---:|
| E404 pace | 0.221154 | 66.817% | 68.330% |
| With exposure controls | 0.222034 | 66.809% | 68.369% |
| Also observed repeats | 0.221979 | 66.905% | 68.481% |

The primary ordering gain was +0.096 percentage points [−0.004,
+0.196]. Brier reduction was 0.000056 [−0.000080, +0.000186].
Against pace alone the full model **increased** Brier error by
0.000825 [0.000090, 0.001571]. The protected comparison gained
0.112 percentage points against exposure controls, but the
comparison to pace alone included zero. Intervals use 5,000 paired
matched-group draws conditional on the fitted models.

## Could a repeat rule reach enough players?

| Rating | Supported | Any repeat | Worse if all repeats cut | Already low or tied and cut |
|---|---:|---:|---:|---:|
| Below 800 | 61 | 60 | 0 | 0 |
| 800–999 | 335 | 314 | 25 | 4 |
| 1000–1399 | 2,015 | 1,861 | 813 | 433 |
| 1400–1799 | 1,489 | 1,392 | 1,218 | 1,117 |
| 1800–1999 | 217 | 199 | 196 | 195 |
| 2000–2499 | 90 | 79 | 79 | 79 |
| All | 4,207 | 3,905 | 2,331 | 1,828 |

If we knew all targets, we could choose just the right people and
amounts, saving 168.25 and 140.67 displayed points in the two
beginner groups, above 87.63 and 67.47 required. This only shows
coverage. It does not show that repetition can make that selection.
Keep the E404 pace evidence. The next comparison should directly
target protection of low estimates, separating that outcome from
overshooting a full drop. Use the same players and pace features.

## Verification

Two clean exports of `c8d67d49` reproduced E400 and E404, all
12,723 eligible game summaries, timing cache, feature and fit
digests, held projections and result hashes. Eight synthetic tests
passed per export. Study stages took 232.2 and 231.8 seconds on
one logical CPU. Four JSON files total 193,491 bytes. Each ignored
run has a 548,694-byte compressed summary cache, bound by both
hashes in its record. [Rerun](plan.md#verification) for another
pair. No July data, new searches, downloads or production changes.
