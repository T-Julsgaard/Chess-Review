# E340 · Perfect play moved Peers, but the strength model read 2050

2026-12-31 · [Plan](plan.md) · [Aggregates](results.json) · [Main](main.json) · [Independent replay](replay.json)

**Do not describe the Moves only strength prediction as how well
someone played this game.** Across 24 SF19 self-reviews the player
matched all 719 nonforced choices. The direct E315 human rating model
still gave a median 2050, exactly its median for SF18 moves reviewed
by SF19. The two sets clearly differed in first-choice agreement.
This is a mismatch between the question and what the model learns.
A human-strength regression cannot assign a reliable Elo to this
out-of-sample player.

The experimental RMS peer ranking did respond to perfect play.
It exceeded the input in every self-review below 2000.
At a simulated 3200 even the current SF19 peer pool lacked support.
The score was **unavailable** in that comparison, for a different
reason from the low strength predictions.

## Same synthetic challenge, SF19 review in both columns

| Observed measurement | Played by SF19 | Played by SF18 |
|---|---:|---:|
| Scenarios / distinct histories | 24 / 23 | 24 / 23 |
| SF19 first choices | 719 / 719 | 478 / 706 |
| RMS game quality range | 100–100 | 77.37–96.57 |
| Current SF19 Moves only median [range] | 3100 [2750, 3200] | 2550 [2100, 2950] |
| E284 median [range] | 2375 [2250, 2750] | 2150 [1950, 2450] |
| E315 median [range] | 2050 [1900, 2150] | 2050 [1900, 2100] |

These [E285](../E285-engine-performance/RESULT.md) scenarios have a
single prescribed opening move by the other side. The focal moves
all come from the specified search. Review uses the same fixed
20,000-node SF19 Lite protocol throughout. No account is consulted
by the three strength scores.

## With a recorded rating

All values are medians after rounding each estimate to the 50-point
grid. A median can fall between grid points. The last column counts
cross-build scenarios in which RMS gave a lower estimate than E313.
A dash indicates missing peer support.

| Input | Current, self | E313, self | RMS, self | Current, cross | E313, cross | RMS, cross | Lower on cross / 24 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 600 | 1700 | 1200 | 1350 | 1100 | 1150 | 1100 | 18 |
| 900 | 2100 | 1600 | 1750 | 1425 | 1450 | 1400 | 18 |
| 1200 | 2450 | 1950 | 2100 | 1750 | 1750 | 1675 | 16 |
| 1500 | 2700 | 2300 | 2450 | 2025 | 2050 | 1975 | 16 |
| 1800 | 3050 | 2600 | 2750 | 2250 | 2300 | 2250 | 15 |
| 1950 | 3200 | 2700 | 2850 | 2400 | 2450 | 2375 | 13 |
| 2200 | 3400 | 2900 | 3050 | 2600 | 2650 | 2600 | 15 |
| 2500 | 3600 | 3100 | 3250 | 2850 | 2900 | 2875 | 10 |
| 3200 | — | — | — | — | — | — | — |

The fresh arithmetic and RMS scores coincided on every self-review.
A low header can keep even a perfect game below 2000. Peer comparison
answers how unusual a game is relative to that reference population.
No engine-proven rating follows. On these inputs neither tested peer
model returned an unchanged estimate where supported.

At 3200 the effective peer counts were 7.6 for current SF19, 2.8 for
E313 and 157.4 for June. The first two fall below the required 20.
E330 requires all three pools. June is drawn from players below 2500,
so even sufficient effective mass does not validate extrapolation
to 3200. [Current routing](../../../lib/calibrated-review.js) falls
back to Moves only with complete rating evidence when contextual
scoring cannot adjust. [Preview](../../../lib/rating-comparison.js)
can explain the fallback and show first-choice agreement. A cross-build
median of 2550 in Moves only could explain a number near 2600.
We cannot identify the original user's engine, game, mode or cause.

## Reproduction and follow-up

With the historical D001 D002 training preflight and revision
`74dadbe4`, run `node research/experiments/E340-peer-perfect/study.mjs main`
and `./research/experiments/E340-peer-perfect/replay.ps1`. Every
source/reviewer history and legal move, engine protocol, reference
digest, common support check, public score and baseline control passed.
Both computations matched in 34.5 and 35.9 seconds. No fresh search,
user records, browser interaction or production changes.

Keep a factual match count with the engine and budget visible when
all moves match. Do not equate exact agreement with a known human
rating, a universal best move or proof of cheating. Test whether a
single mistake hidden by many clean turns can still be recognized.
