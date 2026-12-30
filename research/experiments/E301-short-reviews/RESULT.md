# E301 · Why did a queen loss earn a 1600 estimate?

2026-12-30 · Reproduced · **The average improved without a recovery.**

[Interactive example](report.html) · [Plan](plan.md) · [Evidence](results.json)
· [First run](test.json) · [Repeat](replay.json) · [Finding](../../findings/F045-short-reviews.md)

In [E300](../E300-browser-ratings/RESULT.md) White started at 1500,
lost a queen and resigned. SF19 Lite displayed 1600 with the
recorded rating, 800 in Moves only. Reconstructing the same
12-decision loss explains both numbers. It does not identify a
specific uninstaller's game or establish how common the problem is.

## What moved the estimate?

The contextual comparison on SF19 uses mean expected points lost,
measured by the engine's win/draw/loss distribution. It compares
the resulting quality with that of similar-rated players. The
displayed accuracy uses another curve. Here that difference matters.

- On White's third turn the best move had 0.4535 expected points.
  The chosen move scored zero. Including the earlier 0.0865 loss,
  the total loss was 0.5400. Quality after three decisions was
  100 × (1 − 0.54 / 3) = 82.
- For **all nine** later White decisions, even the best move had
  zero expected points at the search budget. Those turns added
  no loss. The very same 0.54 divided by 12 yielded 95.5 quality.
  White matched just 3 of 12 first choices. No recovery on this
  engine measure. A human opponent could still have erred.
- Quality 95.5 reached the 65.28th peer percentile with 573.71
  effective sides. The published conversion added 109.70 points
  to 1500. Displayed accuracy was only 71.81%. Moves only used
  separate features and yielded 797.41. Neither figure measures
  true strength. Do not equate 95.5 quality with 95.5% accuracy.

The table shows diagnostic application of the existing full-game
models after successive decisions. Early prefixes are outside
the reliable evidence range. They are not recommended estimates.

| Decision | SF19 quality | Peer estimate | SF18 primary quality at depth 8 | Peer estimate |
|---|---:|---:|---:|---:|
| 1 | 100.00 | 2724 | 100.00 | 2352 |
| 2 | 95.67 | 1626 | 68.49 | 1247 |
| 3 | 82.00 | 641 | 45.71 | 797 |
| 4 | 86.50 | 976 | 54.97 | 914 |
| 5 | 89.20 | 1177 | 60.33 | 1016 |
| 6 | 91.00 | 1311 | 66.94 | 1208 |
| 7 | 92.29 | 1387 | 71.66 | 1368 |
| 8 | 93.25 | 1451 | 68.43 | 1247 |
| 9 | 94.00 | 1508 | 71.94 | 1401 |
| 10 | 94.60 | 1542 | 71.37 | 1346 |
| 11 | 95.09 | 1573 | 72.74 | 1449 |
| 12 | 95.50 | 1610 | 68.97 | 1286 |

SF18 also had nine zero-opportunity turns in its fixed-node
rating search. Its contextual comparison instead used primary
accuracy, yielding 1286 at depth 8 and 1309 at depth 16, both
shown as 1300. The zero-opportunity trace is from the separate
Moves only run. The default-depth contextual run skipped those
searches for White. It supplied no fixed-node trace for White.

## What players could see

The [local concept](report.html) keeps account rating and
decision evidence separate. It names the engine search and
explains automatic fallback. For the two-decision mate it
reports too little evidence. Both contextual models extrapolated
from those two decisions, displaying 300 and 600. Both Moves only
models withheld a rating. The example shows today's numbers for
comparison. It never labels either estimate personal strength.
No additional searches would be needed for the displayed first
choice counts. The diagnostic fixed-node chart for SF18 would
require matching evidence and must stay out of an unsupported
contextual path. Headerless Moves only uses the E300 bot fallback
observation for both views because both select that same model.

Do not turn this example into a universal discount. Earlier
[recovery work](../E295-recovery/RESULT.md) found harms.
Next quantify exact zero-opportunity stretches and genuine
recoveries on development games, keep independent data separate,
and test whether an evidence warning is safer than a score change.

## Reproduction

Local main `a76bec96`. Two clean Chrome exports reconstructed all
available original estimates within 1e-7 and matched display values.
The browser's entire untimed evidence and reconstructed output
matched byte for byte. SHA-256
`f6ba23b453bbdf3406b1f1b67f3704c294edff02aa86e4f097460dc3fc9d2a07`.
The interactive review passed 60 combinations and 144 prefix checks
at widths of 1200, 390 and 320 CSS pixels, with no external resources.
Only synthetic examples. No extension changes or outside review.

```powershell
$dir = 'research/experiments/E301-short-reviews'
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose inspect
if ($LASTEXITCODE) { throw 'Preflight failed' }
node --test "$dir/*.test.mjs"
node "$dir/report.mjs"
node "$dir/report-check.mjs"
node "$dir/browser.mjs" test
node "$dir/browser.mjs" replay
```

The report check verifies the frozen receipts and recorded
reconstructions. Optional new Chrome exports use distinct
`research/runs/E301` folders. The raw synthetic inputs and
permission receipts stay in their approved locations.
