# E329 · Search budget changes the Brilliant shortlist

2026-12-31 · [Plan](plan.md) · [Results and subgroups](results.json) · [Main](main.json) · [Replay](replay.json) · [Ordered pairs](deeper.json.gz)

**Test targeted verification before changing the extension.**
At ten times the node budget, 11 of 95 ordinary offers failed the
combined screen, exceeding the preset threshold of five. Seven more
moved into the category requiring a check for other winning moves.
Eight of 130 near misses newly passed. None of the 135 initially
eligible offers fell to −150 cp or worse or a losing mate. The
deeper search uses the same engine and can be wrong too.

## Results before book and verification

One focal decision per row of the retained proof, grouped below.
All counts include targeted beginner games. A decisive candidate
still needs the second-line test. This is eligibility for consideration,
not the number of awards a user would see.

| At 20,000 nodes | Decisions | At 200,000 ordinary | Potential decisive check | Near miss | Outside window | Other winning choice |
|---|---:|---:|---:|---:|---:|---:|
| Ordinary | 95 | 77 | 7 | 3 | 6 | 2 |
| Potential decisive check | 40 | 0 | 34 | 1 | 0 | 5 |
| Near miss | 130 | 8 | 0 | 82 | 25 | 15 |

Of the eleven ordinary exits, five fell below the soundness floor,
four more lost at least two expected percentage points and two
were no longer the top move in an already won position. Six failed
the expected-point test counting overlaps. The top-choice status
changed on fourteen of 95. Among forty decisive candidates five
ceased to lead the winning position and one failed mate preservation.
The eight incoming near misses included seven below 2000.

| Original ordinary offers | Decisions | Still pass either screen | Left both |
|---|---:|---:|---:|
| General | 87 | 77 | 10 |
| Additional below 800 | 8 | 7 | 1 |
| Below 2000 including extras | 84 | 74 | 10 |
| 2000–2499 | 11 | 10 | 1 |
| Matched first engine choice | 70 | 63 | 7 |
| Different choice | 25 | 21 | 4 |
| Moved piece | 47 | 39 | 8 |
| Stationary piece | 48 | 45 | 3 |
| Opponent took piece | 67 | 58 | 9 |
| Opponent declined | 28 | 26 | 2 |

The 95 ordinary offers come from 92 players. The 40 decisive offers
come from 37 and the 130 near misses from 111. These selected groups
can overlap. The differences are descriptive, with no claim that
taking an offered piece causes search instability. The board test
itself remains unchanged. [E328](../E328-real-brilliant-labels/RESULT.md)
studies a different problem, voluntariness in check.

## Reproduction and follow-up

Use the [D024](../../datasets/D024-history-calibration/README.md)
source and frame caches, then run

```powershell
& ./research/experiments/E329-brilliant-depth/replay.ps1 -Revision ea0879bf98deaf6a218f83ea302810f64b3436fe
```

D001 and D002 test preflight passed twice. Two checked exports took
146.081 and 139.006 seconds including admission. The 12-case pilots
projected 81 and 82 seconds for deeper search. Each completed 414
search calls with no duplicate cache hits. Peak process memory was
571,368 KiB. The engine is the pinned SF19 Lite with 32 MiB hash,
one thread, fresh engine state per query, full history and same-root
played restrictions. All legal alignments and score encodings passed.
Replays matched the aggregate and the 49,954-byte compressed proof.

Next, measure the coverage and incremental work of rechecking just
the potential awards and the nearby cases. Compare to a still larger
search on the same positions and count changes in both directions.
Independent confirmation and human judgment are still needed before
changing any label. No production code, engine budget or saved score
was modified.
