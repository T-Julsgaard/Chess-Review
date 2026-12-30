# E305 · Showing evidence without another search

2026-12-30 · Reproduced · **Ready for design review only**

[Offline preview](review.html) · [Decision checklist](../../RATING-REVIEW.md)
· [Plan](plan.md) · [Finding](../../findings/F049-rating-preview.md)
· [Run](test.json) and [repeat](replay.json)
· [First observations](test-results.json) and [repeat observations](replay-results.json)

Two unpacked Chrome exports of 0.7.1 at `4dd9154d` agreed on all
34 untimed observations each. Both sides were checked independently
in each observation. The published raw ratings, accuracy, match
counts, eligible decisions, recorded inputs, mode, depth, worker
count and search plans matched [E300](../E300-browser-ratings/RESULT.md).
The new control opened details and returned focus without starting
a new batch. All prototype changes were confined to disposable
exports. Nothing was added to the released UI or scoring code.

## What changed on screen?

The overview offered first-choice matches out of nonforced decisions.
The details distinguished the supplied rating, a game compared with
peers and an independent Lichess blitz prediction. With a 3200 header
or missing bot rating the actual method was Moves only. A 2600
prediction remained visible behind 22 / 30 on the cross-build line.
SF18 contextual counts come from the primary depth search even
after returning from Moves only. Other counts use 20,000 nodes.

- 43 of 68 player displays had every eligible move match. These
  are deliberately engine-heavy examples, including repeated lines.
  Another 16 showed partial agreement with an estimate.
- Eight player displays had fewer than ten decisions. Both
  methods explained why no estimate was shown, even when the
  contextual formula could still calculate one.
- One had a long final stretch after a decisive drop, the
  [queen loss](../E301-short-reviews/RESULT.md). SF19 contextual
  showed 3 / 12 with a warning instead of 1600. Moves only still
  showed 800 in details. **No estimate was numerically reduced.**

The warning uses the strict condition from [E302](../E302-zero-opportunity/RESULT.md).
It does not require ten decisions **before** the final stretch.
That additional restriction was necessary to quantify a change in
[E303](../E303-beginner-evidence/RESULT.md) and [E304](../E304-under-800/RESULT.md).
White here had only three earlier decisions. The quantitative
confirmation does not cover this extension of the display rule.
No fixed-node warning is inferred for the SF18 primary comparison.

## Timing

Intel i7-14700K, Windows, Chrome 159, one worker. The ten-observation
pilot passed before the two full runs (163 and 156 seconds).
Seven warmed batches of 100 two-player summaries per observation.
Across 238 batch means, medians 0.019 / 0.020 ms, 95th percentiles
**0.190 / 0.175 ms** per pair, below the 2 ms limit. This excludes
DOM work and the engine. Full wall times in seconds follow.

| Task | E300 released logic | E305 preview |
|---|---:|---:|
| Median across 28 fresh jobs | 3.825 / 3.650 | 3.661 / 3.630 |
| SF19 contextual at depth 16 | 3.728 / 3.829 | 3.651 / 3.656 |
| SF18 contextual at depth 16 | 30.302 / 27.335 | 32.072 / 27.817 |
| SF19 switch to Moves only | 0.015 / 0.015 | 0.028 / 0.019 |
| SF18 switch to Moves only | 5.571 / 5.873 | 5.628 / 5.428 |

The SF18 switch needs additional evidence under existing logic.
The preview can use what is already present. No speedup or
general guarantee follows from two sequential runs on this PC.

## Verification and limits

The offline tool shares the prototype dialog and reads the two
verified runs. It adds names for White and Black to its triggers.
The three widths (1200, 390, 320 CSS pixels) passed 84 settings
checks and 168 side dialogs including focus return, Escape,
available options, content, horizontal fit and zero resource
requests in the page. These are scripted checks. The integrated
test uses an iframe, programmatic button activation and the
real settings handler. It does not certify screen reader behavior,
pointer hit areas, every layout or translation, or live bot import.
The offline surrounding page is illustrative. No independent
players have evaluated understanding. Check the risk that match
rate itself is mistaken for a performance score before promotion.

Untimed observation SHA-256
`1d20e89a8e796e50e7af1fd5fef500a073056c498b70f154af70910562881ee7`.
The two timestamped local run directories under `research/runs/E305`
hold receipts, Chrome artifacts and exports. The two retained
JSON observation files total about 173 KiB. From the repository
root with the verified snapshot and Chrome available, check the
proof and optionally repeat the full browser runs sequentially.

```powershell
$dir = 'research/experiments/E305-rating-preview'
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose inspect
if ($LASTEXITCODE) { throw 'Preflight failed' }
node --test "$dir/*.test.mjs"
node "$dir/verify.mjs"
node "$dir/review-check.mjs"
node "$dir/browser.mjs" test
node "$dir/browser.mjs" replay
```

All test browsers exited. No recruitment or production changes.
