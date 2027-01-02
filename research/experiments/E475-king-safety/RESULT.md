# E475 · The Peers advantage survives the king-safety checks overall

2027-01-02 · [Plan](plan.md) · [Results and checks](train-results.json)
· D025 June development · Retain RMS for comparison, hold Direct

**RMS Peers gained 5.58 percentage points over the existing SF19
formula when both games passed the stricter legal check.** The
intermediate point estimates stayed positive. However, the smaller
800–999 calibration subset missed the required positive lower limit.
Below 800 the general samples still disagreed. Direct Moves only
failed the follow-up checks in both samples. No production changes.

## Same scores and pairs, different evidence requirements

Use the [corrected E467 pairs](../E467-mating-decision/RESULT.md),
one per player, and keep both games and their order fixed. A game
passes the stricter check if it never offered an avoidable immediate
mate and every missed mate had a verified [short alternative](../E474-alternative-mates/RESULT.md).
A missing proof says nothing about a longer win. Never use a search
value or result to decide eligibility. All scores are frozen, with
half credit for ties. These are aggregate general samples below 1800.

| Eligibility | Pairs | Existing Peers | RMS Peers | Existing Moves only | E315 Direct |
|---|---:|---:|---:|---:|---:|
| Original corrected choices | 5118 | 59.03% | 65.43% | 65.60% | 65.82% |
| Cleaner game passes | 4335 | 60.20% | 66.99% | 67.05% | 66.24% |
| Both pass | 3488 | 60.29% | 65.87% | 66.26% | 65.94% |
| No mate errors on either side | 3382 | 60.57% | 66.03% | 66.31% | 65.82% |
| Cleaner game offered mate | 612 | 46.81% | 53.59% | 53.02% | 64.38% |
| Cleaner game had an unproved miss only¹ | 171 | 73.10% | 68.13% | 73.98% | 60.23% |

¹ At least one unresolved or budget-limited miss, no offer. Other
misses can have proofs. The two exclusion rows partition the 783
players outside the primary check. All other rows overlap.

The primary Peers gain was +6.79 points (paired 95% interval +5.35
to +8.25). The symmetric gain was +5.58 (+3.99 to +7.14).
Even excluding all mate events on either side gave +5.46 (+3.81
to +7.10). The corresponding Direct changes were −0.81 (−2.26
to +0.66), −0.32 (−1.95 to +1.30) and −0.49 (−2.13 to +1.17).
The Direct result on excluded offers was +11.36 (+7.43 to +15.52)
and on unproved misses −13.74 (−20.76 to −6.73). Agreement with
a material preference when the cleaner game allowed mate can be
a misleading reward. Do not select a model from these subsets.

## Does the gain hold by starting rating?

Both games must pass here. General fit uses held-player estimates.
Extra beginners are separate and do not resolve the below-800
disagreement. Small cells give particularly uncertain comparisons.

| Starting band | Calibration pairs | Peers → RMS | Fit pairs | Peers → RMS |
|---|---:|---:|---:|---:|
| Below 800 | 15 | 73.33 → 70.00% | 26 | 59.62 → 73.08% |
| 800–999 | 122 | 55.74 → 72.13% | 140 | 61.07 → 69.29% |
| 1000–1399 | 301 | 62.79 → 69.27% | 1164 | 60.52 → 64.82% |
| 1400–1799 | 251 | 63.55 → 64.14% | 1469 | 59.22 → 65.28% |

The follow-up screen also tests incomplete pairs where at least
one game lacked an E377 marker. At 800–999, the primary gains
were +19.35 points on 62 calibration pairs (+5.65 to +33.06)
and +20.13 on 77 fit pairs (+7.79 to +32.47). RMS passed this
screen in both samples. Requiring both games to pass reduced the
counts to 43 and 53. Gains remained +15.12 (−1.16 to +32.56)
and +17.92 (+2.83 to +33.02). The first interval crosses zero.
The E452 screen does not certify every intermediate subgroup.
For example, among 48 exceptional primary calibration pairs at
1400–1799, RMS trailed the existing formula 73.96% to 76.04%.

Direct failed the positive lower-limit condition in both samples
under either check. In primary comparisons it also lost on all
1000–1399 calibration pairs and all 1400–1799 fit pairs. This
checks one-game ordering, not three-game rating error.

## Exceptional pairs and visible swings

Of 955 original exceptional pairs, 95 had an offer on the cleaner
side, 49 had unresolved misses without offers and 811 remained.
The symmetric comparison retained 640. Among these 640, RMS Peers
scored 69.92% versus 61.48% for existing Peers. Direct scored
75.86% versus 72.97% for existing Moves only. Despite this ranking,
only 46 cleaner RMS games crossed +300 versus 146 existing Peers.
Pairs with a swing in the opposite direction fell from 139 to 26.
The [E470](../E470-peer-swing-audit/RESULT.md) scale trade-off persists.

## Verification and next action

Freeze `b99be9f7c852a3029ff038e02030a291ff1513a0`, ignored run
`22551723e6f94c4295a50d8b1bae61c8`. [Main](train.json) and
[replay](train-replay.json) took 60.694 and 59.385 seconds on one
processor. The [receipt](train-receipt.json), normalized records,
aggregate hashes and paired E453, E473 and E474 inputs matched.
Both reports reproduced the two prior audits and E467 counts for
all four methods. Four tracked JSON files total 547,885 bytes.
No searches or deviations.

Next examine which high signals could survive a check using only
information available in a single analysis. Keep the legal outcome
tests separate from the features used to trigger the signal. Measure
losses on already supported highs and both intermediate groups.
