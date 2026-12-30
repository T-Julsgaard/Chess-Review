# E300 · What rating did the player see?

2026-12-30 · Reproduced in Chrome · **The number can mislead even when the display updates correctly.**

[Plan](plan.md) · [Finding](../../findings/F044-browser-ratings.md) ·
[First run](test.json) · [Repeat](replay.json) · [All observations](test-results.json)
· [Repeat observations](replay-results.json)

**We reproduced 2600 on a line played entirely with engine choices.**
The focal player followed Stockfish 18's 20,000-node choices. Stockfish
19 Lite agreed on 22 of 30 nonforced moves. Its Moves only estimate
was 2603.31, shown as 2600. Intel hardware, Chrome, one controlled
line. The reverse cross-build comparison reached 2250 (19 of 29).
An engine choice at one budget can differ at another. Even perfect
agreement is a feature of a prediction model, with no guaranteed
Elo floor. [E285](../E285-engine-performance/RESULT.md) had similar
results across more lines. We do not know the reporting player's
moves, version, settings, actual opponent or account rating.

## Same moves, different metadata

Both sides had separate estimates. Each column uses the measured
side's own engine line except for the cross-build and loss cases.
Use a 3200 opponent unless both ratings are missing. C means a
supported contextual comparison. M means Moves only, including
fallbacks. Each value was read from the rendered rating element
after analysis and checked against the raw estimate. Every label
identified the actual method in the DOM. We did not test how
easily a person can find or understand it.

| Focal input or action | SF19 Lite | SF18 NNUE |
|---|---:|---:|
| 700, use recorded rating | 1800 C | 1450 C |
| 1500, use recorded rating | 2700 C | 2350 C |
| Reload 1500 | 2700 C | 2350 C |
| Switch to Moves only | 2900 M | 3150 M |
| Switch back | 2700 C | 2350 C |
| 3200, use recorded rating | 2900 M | 3150 M |
| Missing focal rating, rated opponent | 2900 M | 3150 M |
| Bot score sheet, both ratings absent | 2900 M | 3150 M |
| Explicit Moves only at either 1500 or 3200 | 2900 M | 3150 M |
| Native engine as Black, Moves only | 2850 M | 3100 M |
| Other engine as White, Moves only | 2600 M | 2250 M |
| Depth 16, 1500, use recorded rating | 2700 C | 2100 C |

A 3200 header had insufficient effective peers on both engines.
The [bot converter](../../../lib/computer-game.js) took names,
result and legal moves, without Elo. Both routes used Moves only.
This test started at the converter or PGN handoff. No external
site, live account, DOM scraping or real match with a bot was
tested. The imported draw is synthetic for truncated lines.

The SF18 native line matched all 30 fixed-node rating decisions.
In the primary accuracy search it matched 24 at depth 8 and 22 at
depth 16. The SF18 contextual estimate uses that primary quality
signal. SF19 uses fixed-node WDL for comparison at both depths.
For SF19 the native White line matched all 29 decisions and
yielded 2909.77 in Moves only. For SF18 it yielded 3169.59.
The recorded rating is not a target for either synthetic line.

## A bigger concern for ordinary players

One synthetic White loss included a queen sacrifice with no
compensation and resignation after 12 moves each. Only 3 of 12
nonforced moves matched each engine's fixed-node choices. The
strong line ranked above the loss in every comparison, yet the
SF19 peer estimate was **above the 1500 input**. Its raw value
was 1609.70 versus 797.41 for Moves only. The next step is to
trace which decisions and reference distribution caused this.
A loss alone does not establish a poor performance.

| Case at 1500 | SF19 Lite | SF18 NNUE |
|---|---:|---:|
| Poor loss, use recorded rating | 1600 C | 1300 C |
| Poor loss, Moves only | 800 M | 700 M |
| Mate after two decisions, use recorded rating | 300 C | 600 C |
| Mate after two decisions, Moves only | — | — |

The two-decision peer numbers are extrapolations. We would withhold
a personal strength estimate here. The contextual model and the
ten-decision minimum for Moves only yield different behavior by
design. This audit cannot justify changing a player's lasting
strength based on one game.

## Timing

Seconds for two isolated runs, one worker on an i7-14700K,
Chrome 159.0.8154.113, Windows. From starting a review to an
observable finished score, excluding Chrome startup and staging.
Polling at 100 ms. The SF18 switch to Moves only includes a 600 ms
wait for scheduled work. Two observations cannot establish a
population median or worst case.

| Operation | SF19 Lite | SF18 NNUE |
|---|---:|---:|
| 60 plies, contextual, depth 8 | 3.87 / 3.94 | 4.18 / 4.28 |
| Same settings, cached reload | 0.22 / 0.20 | 1.01 / 0.95 |
| Switch to Moves only | 0.015 / 0.015 | 5.57 / 5.87 |
| Switch back | 0.011 / 0.012 | 0.022 / 0.013 |
| Fresh Moves only at 1500 | 3.88 / 3.67 | 5.56 / 5.61 |
| Contextual at depth 16 | 3.73 / 3.83 | 30.30 / 27.34 |

SF18 skipped separate rating evidence for the supported player
in context mode. Switching to Moves only then required a new
batch. SF19 reused the existing evidence. The time cost of always
requesting that extra SF18 search needs to be considered before
adopting any new statistic. This measures the shipped logic only.

## Verification and limitations

Local main `14b7a803`, extension 0.7.1, fresh unpacked exports
in disposable profiles, no production changes. The first pilot
timed out while startup hid the page. A diagnostic retry found
the elements under a hidden root. Activating the local tab let
startup paint. No visibility override. The new pilot then passed
before either complete run. The same test-only hook captured
per-side state and invoked the real rating setting handler.
The test did not simulate menu clicks or measure overlay occlusion.
Both complete runs had 28 fresh jobs, two reloads and four switches
each. No visible estimates matched a recorded input exactly in
this deliberately extreme matrix. [E299](../E299-independent-ranks/RESULT.md)
provides the independent human-game comparison.

The two complete runs matched across all 34 untimed observations,
including raw values, evidence counts, search plans and method
attributes. The separate output hashes include timings. The
normalized SHA-256 was
`713577aebe0a1d0cb7c63b7d2f5aa9b443f6f61dfa2202afc5c0a2fd2b77199c`.

From the repository root in PowerShell, with the verified D001/D002
snapshot and local Chrome, check the retained proof or run a new
local export. Keep the two timed runs sequential.

```powershell
$dir = 'research/experiments/E300-browser-ratings'
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose inspect
if ($LASTEXITCODE) { throw 'Preflight failed' }
node --test "$dir/*.test.mjs"
node "$dir/verify.mjs"
node "$dir/browser.mjs" test
node "$dir/browser.mjs" replay
```

All test browser processes exited. The temporary exports and
receipts remain under ignored `research/runs/E300/`. Commit
only the study and compact evidence. No invitations sent.
