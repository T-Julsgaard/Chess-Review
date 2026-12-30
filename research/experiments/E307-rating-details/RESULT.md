# E307 · Same moves, different reviewers

2026-12-30 · Reproduced · **Ready for owner review only**

[Try both reviewers locally](review.html) · [Decision checklist](../../RATING-REVIEW.md)
· [Local review protocol](review.md) · [Plan](plan.md)
· [Finding](../../findings/F051-rating-details.md)
· [Main](test.json) and [repeat](replay.json)
· [Observations](test-results.json) and [repeat observations](replay-results.json)

**We reproduced a 2600 estimate with 3200 recorded for White and
Black.** This time the file really did include both ratings.
[E300](../E300-browser-ratings/RESULT.md) had tested cross-engine
agreement at 1500 and each engine’s own choices at 3200. Here we
keep the entire game file identical when switching reviewers or
settings. The headers are hypothetical. We have no version, game,
settings or ratings for the player who sent the feedback.

## How can 3200 become 2600?

| White’s moves | SF19 Lite review | SF18 NNUE review |
|---|---:|---:|
| SF18 first choices | **2600** · 22 / 30 | **3150** · 30 / 30 |
| SF19 first choices | **2900** · 29 / 29 | **2250** · 19 / 29 |

Each cell was observed in both modes. The peer setting lacked
enough comparable players at 3200 and fell back to Moves only.
Directly choosing Moves only produced the same raw number.
The cross-engine values matched E305 with 1500 recorded. Each
count uses that reviewer’s first choices at 20,000 nodes, excluding
forced replies. A different first choice can be equally good.
A single-game prediction on a Lichess blitz scale does not impose
a lower bound from the account header, a bot rating or a perfect
match count. The current bot score sheet conversion also supplied
no ratings in the controlled test. This is a separate fallback.

## What we recommend showing

The overview pairs the approximate value with **Peers** or
**Moves only**. Select either side to see the supplied rating,
method, fallback, search and count. The [first prototype](../E305-rating-preview/review.html)
led with a count. [E306](../E306-match-rate/RESULT.md) found the
match fraction ordered tactical pairs less reliably than Moves
only on both engines. This revision keeps it in the explanation.

- Below ten nonforced decisions show **Too short**. In the two-move
  mate this withholds 300 and 600 for White on the two peer paths.
- For a substantial zero-expected-points ending after a decisive
  loss of expected points, show **Limited** on the SF19 peer path.
  White’s queen-loss example withheld 1600 against 1500 recorded.
  The independent prediction remained 800. No player rating is
  lowered. The SF18 primary comparison lacks this fixed-node screen.
- The [E305 rule](../E305-rating-preview/RESULT.md) also covers
  games with fewer than ten decisions before the ending. The
  [under-800 test](../E304-under-800/RESULT.md) quantified increases
  only where there were at least ten earlier decisions. The warning
  covers more games. It does not assert a forced result. See the
  [coverage tradeoff](../E306-match-rate/RESULT.md#who-loses-a-comparison).

No new model or user benefit is established. The proposed display
still shows the original approximate 2600 in the controlled case.
A change to the number requires independent evidence for a safer
estimator. Do not equate predicting rating with recognizing an
exceptional performance.

## Browser verification

At `6bb639f6`, 0.7.1, Windows, i7-14700K, one worker, Chrome 159.
A four-review pilot passed. Two full runs took 102 and 103 seconds.
Each checked 26 observations (20 fresh, two reloads, four switches)
and both sides. Untimed data agreed exactly, SHA-256
`201a4bec584017ce29c017c3c11eec9f4d95aaddde4fe1d71b0699152ceb351e`.
Raw ratings, methods, accuracy, eligible counts, search plans and
agreement matched the corresponding E305 evidence. Cross-engine
3200 inputs used the identical other build’s native game and
matched its 3200 header. The numeric comparison used the 1500
cross-engine run on the same reviewing build.

Opening the dialog preserved the batch. Median summary computation
was 0.019 / 0.020 ms per pair and p95 was 0.306 / 0.341 ms,
below the 2 ms limit. Seven batch means of 100 warmed calculations
per observation. This excludes DOM work and engine time. The
existing SF18 switch from supported context to Moves only took
5.795 / 5.771 s, SF19 took 0.017 / 0.017 s. Results on one machine
are not a latency guarantee. No new searches for the explanation.

The local tool checked 66 combinations and 132 player dialogs
across widths 1200, 390 and 320. It verified identical input hashes
across available settings per example, labels, recorded and
rounded numbers, explanations, disabled controls, focus, Escape,
horizontal fit and zero page resources. The current column uses
the published rounding function on saved raw scores. It is an
illustration of the values. The proposed buttons and dialogs share
the extension prototype code. The integrated browser trial used
a test iframe, programmatic activation and the settings handler.
It does not cover live import, every layout, translation, screen
reader or comprehension. No production authorization or outreach.

## Reproduction

The two observation files total 135,870 bytes. Local receipts,
profiles and isolated exports remain under `research/runs/E307`.
From the repository root with the verified D001/D002 snapshot
and Chrome, check the retained proof first. The last two commands
repeat the browser matrix in new profiles and separate directories.

```powershell
$dir = 'research/experiments/E307-rating-details'
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose inspect
if ($LASTEXITCODE) { throw 'Preflight failed' }
node --test "$dir/*.test.mjs"
node "$dir/verify.mjs"
node "$dir/review-check.mjs"
node "$dir/browser.mjs" test
node "$dir/browser.mjs" replay
```

All test browsers and analyses finished. Next review the proposed
method labels and the two withholding decisions locally. No new
production work before that decision.
