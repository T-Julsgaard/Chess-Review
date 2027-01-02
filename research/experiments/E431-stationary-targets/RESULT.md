# E431 · A clean capture is insufficient reason to lower a rating

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Receipt](train-receipt.json)

**Reject the rule and skip a new fit on these flags.** Among
800–999 players flagged by the timed test, lowering the estimate
helped 102 of 107. At 1400–1799 it hurt 269 of 278. When pairing
players with similar forecasts and error totals, the stricter
test identified the better reduction in 54.32% of pairs with
ties scored halfway. The 95% interval includes chance. Even
perfect selection among flagged players fell short at 800–999.

## What was measured

The [earlier tactical inputs](../E321-sf19-histories/mistakes.mjs)
already cover avoidable captures of another piece. We narrowed that
category to a stationary nonpawn left open to a legal capture with
no immediate legal recapture, at least three points of net material
and no immediate mating answer. The engine's first move had to avoid
a profitable capture and mate in one. The played move had to lose
at least 0.10 expected points and avoid mate in one. This describes
a position. The engine loss may have other causes, and the player
might have intended a sacrifice.

On the same 10,000 general June histories we examined 3,661 with
an opportunity to lower either E414 rank R to E321 history H.
That required H to display below both R and the three-game mean
of E315 forecasts B. We replayed 10,983 existing games. Timed and
plain groups overlap. The timed group has 3,519 people and 312,102
nonforced decisions. Among 44,451 costly decisions, 1,542 met the
older test and 1,255 met the stricter one. Of those, 1,164 involved
only previously attacked targets and 91 involved at least one newly
attacked target. A prior geometric attack need not be a legal capture.

## What if every flagged player received the lower estimate?

Gains are points saved in mean absolute error against the exact
blitz rating before game three. Displays round to 50. A further
cut lowers an R already at or below the exact rating. The timed
test flagged 993 histories. The averages include unchanged players.

| Rating | Players | Flagged | Better / worse vs R | Further cuts | Gain vs R | Gain vs B | Raw gain vs B |
|---|---:|---:|---:|---:|---:|---:|---:|
| Below 800 | 63 | 34 | 34 / 0 | 0 | +89.68 | +115.87 | +117.70 |
| 800–999 | 363 | 107 | 102 / 5 | 1 | +39.37 | +57.99 | +59.70 |
| 1000–1399 | 2,902 | 542 | 267 / 275 | 149 | −4.95 | +6.85 | +6.79 |
| 1400–1799 | 4,118 | 278 | 9 / 269 | 249 | −9.04 | +1.36 | +1.17 |
| 1800–1999 | 1,496 | 27 | 0 / 27 | 27 | −2.87 | +5.07 | +5.07 |
| 2000–2499 | 1,058 | 5 | 0 / 5 | 5 | −0.66 | +10.34 | +10.34 |
| All | 10,000 | 993 | 412 / 581 | 431 | −3.66 | +7.34 | +7.21 |

Requiring both the strict event and the [E418 decision](../E418-switch-benefit/RESULT.md)
made 270 cuts, 82 from already low or equal R. At 800–999 this
saved only 39.27 points over B. At 1000–1399 and 1400–1799 it still
lost 2.66 and 0.57 points against R. The plain strict test alone
made 1,009 cuts including 440 further reductions. Adding the plain
E418 decision left 269 cuts including 87 further reductions.

## Can this add enough information?

Each comparison pairs different players with exactly the same nonzero
E321 other count. It limits gaps in B, R, H, decision count, costly
errors and total expected loss. Pair membership never uses ratings.
The ordering counts a win when the flagged player benefits more from
a cut than their partner. It gives half credit to ties. Intervals
use 5,000 pair draws and condition on the matches and fitted scores.
The last column uses the true ratings to keep only beneficial switches
for 800–999, separately for each flag. It measures the maximum possible
gain against B under that restriction.

| Timed flag | Flagged | Pairs | Ordering [95% limits] | Maximum gain at 800–999 |
|---|---:|---:|---:|---:|
| Existing E321 other | 1,178 | — | — | 67.79 |
| Strict, primary | 993 | 185 | 54.32% [47.57, 60.81] | 59.11 |
| Strict in multiple games | 111 | 71 | 51.41% [40.14, 62.68] | 27.12 |
| Newly attacked | 91 | 83 | 45.18% [35.54, 54.82] | 22.29 |
| Already attacked | 923 | 253 | 56.32% [50.59, 62.25] | 56.82 |

All 185 eligible controls for the primary test were matched. In
66 pairs where one cut would help and the other would lower an
already low or equal R, the flag chose correctly 35 times and
incorrectly 31 times. The plain ordering was 52.20% [45.60, 58.52]
across 182 pairs. The already-attacked comparison was secondary,
without multiple-testing adjustment. Its limited reach and the
failed primary comparison preclude selecting it for a new fit.

The timed strict maximum of 59.11 misses 67.47. On unrounded scores
it reached only 60.75 of 68.73. The plain display maximum was 51.40.
There are still only 63 evaluation players below 800 against the
required 100. June is development data, and the band differences
do not establish a general measure of skill.

## Verification and next action

Two clean exports of `b52dfe85` reproduced the E418 controls,
legal alignment, event cache and results. Eight synthetic tests
passed per run, including a pinned recapturer and both colors.
Runs took 150.30 and 150.32 seconds on one logical CPU. Four JSON
records total 671,823 bytes. Each ignored event cache is 92,320
bytes under `research/runs/E431/b4d9de81df6742ecb850e6e989f0887a`.
See [reproduction](plan.md#reproduction). No new engine searches,
downloads, holdout access or production changes.

Stop using the occurrence of a mistake as a prerequisite. The
event counts omit successful defenses. Next check how often
players faced comparable material threats, including cases where
they protected the piece. Verify that there are enough independent
opportunities before using a rate to distinguish similar histories.
