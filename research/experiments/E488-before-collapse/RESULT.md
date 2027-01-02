# E488 · An earlier-error check still removes the stronger intermediate games

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June

**Reject the stricter exception.** Both disputed Peers games
contained substantial losses before the offer. Neither contained
a severe loss confirmed by both engines on both scales. The check
failed to recover either comparison, while retaining the adverse
1400–1799 change in each method from [E487](../E487-before-mate/RESULT.md).
The protected beginner flags remain intact. No numerical or
extension changes.

## Was there a single deciding error?

A substantial drop requires at least 0.10 expected points on both
scales and both 500k-node builds. Severe requires 0.30. A direct
transition requires a best value of at least 0.10 on all four
measures and a played value of at most 0.05 on all four at the same
decision. The first mate offer itself is excluded from the prefix.

Of the 11 high games affected by an immediate mate warning, seven
had a substantial decline earlier. All eight such declines came
on moves outside the adverse material labels. None of the 352
earlier decisions met the direct transition condition. This
definition can miss declines spread over several moves or
disagreement between measurements. It cannot rule out a decisive
error. The last earlier decision meeting the best-value condition
was one focal move back in two games, two to five back in two,
and more than five back in seven. At the offer itself, seven
games had low best values throughout and four were uncertain.

Of the two Peers regressions, one had a last available chance just
one focal decision earlier and one more than five back. Across
their 77 decisions before the offers, both the original and deeper
scores found the same three substantial drops. No joint severe
drop was present. A game can still outperform its counterpart on
all three whole-game measures as in [E486](../E486-whole-pair-audit/RESULT.md).

## Compare full games

All 11 affected games had a control from a separate player with
the same rating band, sample and source of praise. Method overlap
and decision count broke ties. The controls retained praise under
E485 and had no immediate offer. The 12 target games are from a
different rating band. The selected groups cannot estimate a
population error rate.

| Group | Games | Decisions | Games with original drop | Games with deep drop | Deep drops | Severe drops | Deep drops caught on same move |
|---|---:|---:|---:|---:|---:|---:|---:|
| Affected | 11 | 367 | 6 | 7 | 8 | 1 | 6 |
| Matched controls | 11 | 363 | 7 | 8 | 14 | 2 | 8 |
| Protected 800–999 | 12 | 314 | 11 | 6 | 6 | 1 | 6 |

The affected group did not show more confirmed substantial drops
than the controls in these games. All eight occurred before the
first offer. In the beginner group, five games had an original
alert without any corresponding confirmed deep decline. Extending
a one-drop veto indiscriminately would put 11 of 12 targets at risk.
The tested exception only affects mate offers, so none were removed.

## Net outcome

E487 restored five Peers and three Moves only additions. The
stricter exception lets that restoration stand only in games
without a substantial loss on both original scales. Two additions
survived per method, all at 1400–1799 in fit. Their pre-offer
losses were legally proved. The two deeper engines did not jointly
flag any substantial drop in the 61 decisions per method, although
they disagreed on four. One restored game per method had a realized
material loss. A legal certificate for a late forced loss says
little about exceptional play.

| Main sample | Additional highs | With E377 | Cleaner / worse additions | Changes vs E485, better / worse | Changes vs E479, better / worse |
|---|---:|---:|---:|---:|---:|
| Peers | 1,152 | 2,342 | 309 / 59 | 0 / 1 | 4 / 2 |
| Moves only | 867 | 2,057 | 219 / 44 | 0 / 1 | 2 / 0 |

All 5,118 denominators stayed fixed. The 1400–1799 fit change
relative to E485 was −0.050 percentage points for both methods
(95% stratified player interval −0.149 to 0). No calibration pair
changed. The targeted 12 and five beginner flags survived, as did
the nine and seven unresolved worse-game exceptional additions.
Both methods fail stability, net retention, improvement and the
unconditional direction and mate checks. Keep E485 as the warning
comparison baseline only. Avoid further tuning on these 11 games.

Next return to the broader player-strength problem. Investigate
how much evidence exists for recognizing uncertainty in a proposed
downward change across the full player sample, without using the
player's actual rating as an input or changing the performance
marker. Keep the two disputed intermediate cases as a review set.

## Verification

Frozen source `c68861d5214591e6eea5e426e6f261f45fe0c17b`, ignored run
and attempt `3141943f63e24922b64b6f1fe9583921/483854fc7dee45f0a7f0a282371fade1`.
[Main](train.json) and [replay](train-replay.json) took 346.593
and 347.087 seconds. Each checked 1,044 focal decisions. SF19
reused 798 of 1,576 distinct requests and SF18 reused 796 of 1,573.
Exact-score recoveries were 19 and 16. The [receipt](train-receipt.json),
normalized records, aggregates and compressed 288,496-byte proofs
matched. Four tracked JSON files total 273,428 bytes. All 672 tests,
source checks and engine hash checks passed. No protocol deviations.
