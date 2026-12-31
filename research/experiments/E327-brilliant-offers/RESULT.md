# E327 · Two real decisions merit final verification

2026-12-31 · [Plan](plan.md) · [Results](results.json) · [Main](main.json) · [Replay](replay.json) · [Case list](cases.json.gz)

In 81,465 nonforced SF19 decisions, disabling the shortcut changed
22 local offers. Only **two** met the initial quality conditions.
One was an ordinary candidate. One was a potential request for a
second-best line in an already winning position. These are possible
effects before the opening book and decisive verification. Neither
is a confirmed label error. Keep production unchanged.

## Exposed D024 test sample

The general sample has 794 players and 74,895 decisions. The targeted
supplement adds 83 players below 800 with 6,570 decisions. All played
three selected games against distinct opponents. Count only the focal
side. Across both groups 27,049 decisions exposed a non-pawn piece
to legal capture, including 2,363 check evasions. Every such evasion
was checked. Outside check, only the registered quality window was
screened. Budget exhaustion occurred 79 and 3 times respectively.
It can hide offers and should be examined separately.

| Sample | Decisions | Removed | Quality passed among removals | Ordinary offers | Potential decisive checks | Near misses |
|---|---:|---:|---:|---:|---:|---:|
| General | 74,895 | 19 | 2 | 87 | 37 | 107 |
| Additional below 800 | 6,570 | 3 | 0 | 8 | 3 | 23 |

No gained offers or substitutions with the gate still passing. Counts
refer to the original rule unless otherwise stated. The quality window
for near misses extends to a loss below five expected percentage points
and an assessment of at least −1.5 pawns or winning mate. It is an
exploratory sample for deeper review, not evidence that the threshold
should move. In particular, a delay of a winning mate is a separate
reason for exclusion. Other winning alternatives and the unfiltered
check evasions outside this window are separate categories.

| General starting rating | People sampled | Eligible moves | Ordinary offers | Potential decisive checks | People with ordinary offer |
|---|---:|---:|---:|---:|---:|
| Below 800 | 29 | 2,273 | 2 | 1 | 2 |
| 800–999 | 165 | 14,152 | 23 | 11 | 22 |
| 1000–1399 | 250 | 23,000 | 20 | 10 | 19 |
| 1400–1799 | 200 | 19,547 | 14 | 2 | 14 |
| 1800–1999 | 97 | 10,177 | 17 | 10 | 17 |
| 2000–2499 | 53 | 5,746 | 11 | 3 | 10 |

The general sample contained 87 ordinary offers in 85 games by 84
people. Forty-two exposed a stationary piece. Opponents took 60
and declined 27. Twenty-three were not the first engine choice.
The 37 decisive candidates occurred in 35 games by 34 people.
Ten involved stationary pieces. Opponents took 24 and declined 12,
with one missing reply. Additional beginners had eight ordinary
offers (six stationary, seven taken) and three decisive candidates
(one stationary, two taken).

In the weighted general frame the ordinary screen found 1.07 offers
per thousand decisions, and 0.97 below 2000. Weighting corrects the
general sampling fractions only. These frequencies do not describe
the extension's user base or the rate of final Brilliant awards.

## Replay and next step

Use the [D024](../../datasets/D024-history-calibration/README.md)
source and frame recovery instructions. The following runs two
sequential committed exports and compares both output hashes.

```powershell
& ./research/experiments/E327-brilliant-offers/replay.ps1 -Revision 15820c16cc787d541f9012a014bc7456eabdf3a5
```

D001 and D002 test preflight passed twice with 185 artifacts per run.
The two tests, guarded input checks, E321 membership, paired legal
alignment, instrumented classifier and output checks passed in both
exports. No new searches. Run times 317.880 and 291.073 seconds. The case and aggregate
archives matched byte for byte. Compressed cases 8,100 bytes.

Next, replay the 22 affected decisions through opening and final
eligibility rules. Separately test deeper engine agreement on all
95 ordinary, 40 potentially decisive and 130 near misses. Keep
human assessment independent.
