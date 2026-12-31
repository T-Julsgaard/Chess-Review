# E317 · Can beginner estimates improve without hiding uncertainty?

2026-12-31 · [Interactive comparison](report.html) · [Frozen plan](plan.md) · [Fresh histories](../../datasets/D022-beginner-intervals/README.md)

**Keep this correction and the ranges out of production.** The
targeted correction reduced average beginner error in both tests.
It also pushed already-low estimates lower, missed the sub-800 band
almost entirely and hurt the 1400–1799 group. No interval rule met
the coverage, width and availability checks. The benchmark for
recognizing especially good games remains a separate question.

## What we measured

The question is how closely a prediction from moves can estimate the
player's **recorded Lichess blitz rating before game one**. That is a
noisy reference. It cannot tell us whether the moves in a particular
game were exceptional. A previous [spread test](../E316-rating-spread/RESULT.md)
hurt intermediates. We tried a correction that depends on evidence of
beginner play, then checked whether ranges give a more honest answer.

The fresh test is a board-only experiment. It uses move habits,
opening patterns and time control with no clock readings, player
identities or current ratings at prediction time. The separate
Stockfish 19 Lite comparison uses previously studied games. Neither
study measures extension runtime. All scoring here reused observations
or board features without new engine searches.

From 3,008,283 records we selected 4,828 histories, each with three
qualifying games against distinct opponents. Both players had to be
below 2500 and within 200 points. No account appeared in two
histories. We excluded participants from prior registered samples. These are
active players, restricted to close matchmaking and repeated play at
a fixed time control. The general sample is unstratified within these
criteria. It overlaps the band rows. Do not average those rows or
interpret them as the extension's audience distribution.

The [selector](panel.mjs) used the E299 rule. In the extra sample it
checks for a full quota before parsing the next starting game, so an
invalid start in a filled band may skip a player who could have started
later in another band. The below-800 quota stopped at 228 extras of 600.
We retained the original window and never topped it up.

## Beginner calibration

[Training results](train-results.json) · [Model](model.mjs) · [Full held-out results](test-results.json)

There were 1,449 fitting histories and 8,694 side observations,
including 394 under 800 and 1,391 at 800–999. Both colors contributed
only within the fit partition. Another 483 histories supplied the
range shapes. Calibration used 966 different players including 500
general and 50 below 800. The test held back 1,930 players. Disjointness
is by account rather than by human identity across accounts.

The general symmetric half-width fell from 492.5 to 394.8 points.
For the local ranges the general additive endpoint offsets were
−3.2 and −13.0. The largest offsets came from players below 800,
+174.5 and +107.9 points. That difference is a warning that covering
the general sample alone could hide misses at the bottom.

The control is E290 without clock readings. We learned both a correction
and a separate low-rating signal. Full applies the unrestricted correction.
Targeted reduces only when both the low-rating signal and the board score
support it, by at most 300 points. The signal comes from a boosted fit on
a deliberately enriched sample. It has no probability interpretation.
For repeated estimates we averaged the model signals over three games
before applying the taper once. The starting label remained fixed.

Mean absolute error in Lichess points. Pairs are one game / three
games. The gain and 95% paired bootstrap interval compare Targeted
with the control after three games. Positive gains are improvements.

| Starting band | Players | Control | Full | Targeted | Three-game gain [95% interval] |
| --- | ---: | ---: | ---: | ---: | ---: |
| General | 1,000 | 237.5 / 203.8 | 239.2 / 209.8 | 239.4 / 203.5 | +0.2 [−0.4, +0.9] |
| Below 800 | 96 | 428.6 / 450.3 | 363.8 / 378.0 | 398.1 / 418.8 | +31.5 [+26.5, +36.7] |
| 800–999 | 341 | 346.0 / 333.8 | 272.6 / 262.3 | 326.1 / 314.9 | +18.9 [+16.3, +21.7] |
| 1000–1399 | 437 | 240.7 / 210.8 | 206.9 / 158.6 | 245.8 / 210.0 | +0.7 [−0.4, +1.9] |
| 1400–1799 | 611 | 205.5 / 155.3 | 208.4 / 160.1 | 209.7 / 156.5 | −1.2 [−1.5, −0.8] |
| 1800–2499 | 445 | 256.8 / 237.9 | 311.7 / 311.0 | 257.5 / 238.0 | −0.1 [−0.3, 0.0] |

Gains use unrounded errors and 20,000 player-level draws. The
below-800 result is exploratory with 96 players, short of the required
100. A narrow interval is no substitute for that missing support.

**The bottom remained compressed.** After three games, Targeted
helped 86 of 96 below 800, hurt none and left ten unchanged. Yet
only one displayed estimate fell below 800, down from ten with one
game. The mean signed error after three was still +418.8. Averaging
more predictions cannot remove persistent bias. For 800–999 the
three-game bias remained +310.2. The unrestricted rule helped both
beginner groups more, at a large cost above 1800.

**The gate did not protect intermediates.** At 1400–1799 it changed
103 three-game estimates. Four improved. The other 99 were already
at or below the target, and 16 dropped visibly under the rounded
comparison. At 1000–1399 there were 55 further drops and 23 visible
ones. General had 109 and 27 respectively. Rounded comparisons round
both the estimate and reference to 50 points and count ties. Those
counts use a different starting condition from the raw counts. The
false sub-800 display check passed in both middle bands. The error
and protection checks failed. The near-zero change in general error
hides the mix of players helped and hurt.

## How much uncertainty remains?

The symmetric control uses one constant distance on each side of the
targeted estimate. The local range uses different signed errors on
each side from 120 similar training histories. General calibration
uses the finite-sample 90% rank of the larger endpoint shortfall.
A conservative alternative uses the largest calibration offset among
all groups for every player. It never uses the true band to select
an individual's endpoints. We round out to 50 points. Anything over
800 points wide counts as insufficient evidence. No clipping.

Outward-rounded coverage for **all** attempts and average width after
three games. Shown counts apply the 800-point limit to the local rule.

| Starting band | Fixed coverage / width | Local coverage / width | Conservative coverage / width | Local shown | Covered among shown |
| --- | ---: | ---: | ---: | ---: | ---: |
| General | 90.6% / 839 | 91.5% / 924 | 97.5% / 1,167 | 19 / 1,000 | 16 / 19 |
| Below 800 | 53.1% / 841 | 67.7% / 863 | 87.5% / 1,108 | 15 / 96 | 13 / 15 |
| 800–999 | 69.2% / 839 | 88.6% / 896 | 96.8% / 1,141 | 41 / 341 | 41 / 41 |
| 1000–1399 | 88.6% / 839 | 96.8% / 942 | 98.9% / 1,185 | 15 / 437 | 15 / 15 |
| 1400–1799 | 97.1% / 840 | 96.9% / 932 | 99.2% / 1,176 | 4 / 611 | 1 / 4 |
| 1800–2499 | 87.0% / 840 | 81.6% / 902 | 93.9% / 1,142 | 1 / 445 | 0 / 1 |

**None passed.** Even before abstention, all 31 below-800 misses of
the three-game local rule had the rating below the lower endpoint.
The interval around the 67.7% coverage was 57.8–76.2%. At 1800–2499
all 82 misses were in the opposite direction. For a single game no
range was narrow enough to show across all three methods. Three games
made 220 of 1,000 fixed-width general ranges displayable versus 19
local and zero conservative. Rounding can cross the width threshold
by itself. For the fixed three-game rule, raw width is the same for
everyone. Its display decision reflects endpoint alignment with the
50-point grid, which is not evidence about the quality of play.

This is an empirical coverage check. Sampling quotas, repeated play,
the group examined and abstention matter. A 90% calibration target
offers no guarantee for a particular player. The [full results](test-results.json)
include both directions of miss, Wilson intervals, raw coverage
before rounding, median and 90th percentile widths, display rate and
coverage conditional on display. The strict check includes raw coverage
as well as rounded coverage. Confidence intervals are descriptive,
with no multiplicity correction.

## What changes with Stockfish 19 Lite?

[Transport results](transport-results.json) · [Code](transport.mjs)

We replayed all 5,160 previously exposed D018 games for 1,720 players
using the registered SF19 Lite observations and verified the reference
MAEs against E316. We added the board correction once to E315, with the
gate still driven by E290. The earlier cohort has no shared accounts
with D022. It is a diagnostic of transfer. The fresh board model's
range calibration does not carry over to SF19.

Each cell gives mean absolute error for **one / three games**.
The last column compares the correction against E315 alone at
three games. It isolates the incremental change from earlier gains.

| Band | Players | Shipped SF19 Moves only | E315 sequence | Sequence + targeted | Gain [95% interval] |
| --- | ---: | ---: | ---: | ---: | ---: |
| General | 1,200 | 289.1 / 218.2 | 216.5 / 183.6 | 218.6 / 183.3 | +0.3 [−0.3, +1.0] |
| Below 800 | 147 | 463.4 / 464.5 | 388.7 / 391.1 | 363.0 / 362.7 | +28.4 [+24.2, +32.9] |
| 800–999 | 199 | 435.7 / 396.6 | 280.4 / 276.7 | 264.6 / 259.4 | +17.3 [+14.0, +20.8] |
| 1000–1399 | 461 | 320.8 / 255.6 | 202.4 / 153.9 | 205.6 / 153.6 | +0.3 [−0.9, +1.5] |
| 1400–1799 | 583 | 239.4 / 145.6 | 163.0 / 120.4 | 166.6 / 121.3 | −0.9 [−1.3, −0.6] |
| 1800–2499 | 330 | 282.3 / 238.5 | 295.1 / 283.7 | 296.1 / 284.0 | −0.2 [−0.5, −0.1] |

Of 147 beginners below 800, the correction helped 118 and hurt none
after three games. Misses of at least 400 fell from 61 to 48. Yet
**zero of the 147** displayed below 800 with three games and only two
did after one. The gate cannot fix this by averaging. At 800–999
the three-game adjustment helped 145, hurt two and left 52 unchanged.

For one game the general error increased by 2.1 points [1.1, 3.1]
versus E315. At three games it barely changed. On the 1,200 general
histories, 146 estimates already at or below target fell further
relative to E315, including ties. There were 37 further drops using
rounded values. Relative to shipped SF19, the corresponding counts
were 301 raw and 286 rounded. At 1400–1799 the incremental change
hurt 88 and helped five. At 1800–2499 both sequence versions lagged
shipped. Do not equate an average gain with user-level protection.

## Exceptional games and Peers

How often did each method rank the cleaner game higher for the same
player? The comparisons below use the 1,200-player general cohort.
They measure tactical signals rather than agreement with a reviewer.

| Signal | Pairs | Shipped Moves only | E315 | Corrected | Current Peers | Smaller swings | Peer percentile |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Exceptional capture gap | 102 | 78.9% | 72.5% | 74.0% | 66.7% | 69.1% | 70.6% |
| Mate opportunity | 147 | 72.4% | 65.6% | 65.0% | 56.8% | 70.1% | 72.8% |
| Mate, same result | 39 | 61.5% | 65.4% | 65.4% | 51.3% | 55.1% | 59.0% |
| Material, same result | 287 | 50.2% | 56.8% | 56.1% | 52.4% | 55.2% | 54.7% |

The targeted correction recovered a little on exceptional capture gaps
but fell short of shipped. Smaller swings and the percentile beat
current Peers on those 102 pairs. On the enriched cohort the percentile
scored only 42.4% on 66 same-result mate comparisons. The mix matters,
and matching results may select different games. Peers was rechecked
with existing parameters. No new peer model was fitted.

The paired comparisons always use **single games**, with ties worth
half. The E315 guard slot is repurposed only within this diagnostic,
renamed adjusted in the output. For strength tables, base denotes E315.
For paired metrics, direct denotes E315 and base denotes E284. The
existing [blind review](../../../docs/benchmarks/2026-12-30-engine-retirement/BLIND.md)
is still awaiting independent judgments. No reviewer contact or
distribution. A [separate synthetic test](../../../docs/benchmarks/2026-12-30-engine-retirement/OPPORTUNITY.md)
shows why exact top-move agreement can undervalue a slower forced win.

## Reproduction and next step

[Train](train.json) · [Replay](train-replay.json) · [Test](test.json) · [Replay](test-replay.json) · [Transfer](transport.json) · [Replay](transport-replay.json)

D001 and D002 preflight passed for collection, training and testing
on the pinned verification source. Clean reproduction used committed
exports on the existing main branch. Acquisition code was frozen
at `4ee0603b`, selection and rules at `cffa1112`, histories at
`2c8a5d1f` and the 139,370-byte compressed fit at `46c66c35`.
Registration, model and all aggregate outputs matched the independent
runs. Durations in seconds, main / replay, were 852 / 876 for
registration, 500 / 469 for training, 173 / 176 for fresh evaluation
and 273 / 287 for the SF19 check. The report checker verifies hashes,
denominators, gain arithmetic and 36 offline views. The relevant
regression run passed 456 tests, including eight new E317 tests.

Use the approved E281 source snapshot, E297 exclusion cache, D022
frames and E299 frames. [D022 recovery](../../datasets/D022-beginner-intervals/README.md)
covers the source and registration. The stages below run preflight
and use distinct exports of committed inputs. Each can restart from
the preceding retained stage. The last command checks the reports
using only the retained aggregates. Do not move HEAD during a run.

```powershell
$study = 'research/experiments/E317-beginner-intervals'
& "./$study/replay.ps1" -Task train
& "./$study/replay.ps1" -Task test
& "./$study/replay.ps1" -Task transport
node "$study/verify-report.mjs"
```

**Next experiment** — Train a dedicated SF19 model with additional
beginner histories and held-out opponents. Compare predicting a
distribution over rating bands with correcting a single mean. Check
the calibration of under-800 and under-1000 probabilities against
the unstratified population before choosing a cutoff. Reserve enough
fresh below-800 players for the minimum count and repeat the raw
and rounded harm checks. Separate uncertainty from display rounding.
Keep the performance judgment study blind.
