# E285 · Engine performance

2026-12-29 · [Protocol](plan.md) · [Observations](observations.json) ·
[Aggregate results](results.json) · [Run](evaluate.json) · [Replay](replay.json)

**The agreement description missed its target in both directions.**
When one Stockfish build followed its own first choices, the other
often returned a much lower rating. A different engine or budget
can plausibly explain a low estimate for apparently flawless play.
This study cannot identify the original player's analysis settings.

## Legal challenge

Each engine supplied the measured player's moves on 24 standard-start
lines. The other side made one prescribed opening move and then used
that same engine. Each set contained 23 distinct histories. We retained
both scenarios on the shared history. No synthetic header is a true
rating. Each number below is a median of 24 estimates rounded to 50.
A median can fall between display values.

| Played by | Reviewed by | First choices | Within both loss limits | Shipped Moves only | E284 plain | High agreement |
|---|---|---:|---:|---:|---:|---:|
| SF19 | SF19 | 719/719 | 719/719 | 3100 | 2375 | 24/24 |
| SF18 | SF18 | 706/706 | 706/706 | 3100 | 2425 | 24/24 |
| SF18 | SF19 | 478/706 | 639/706 | 2550 | 2150 | 9/24 |
| SF19 | SF18 | 488/719 | 648/719 | 2500 | 2125 | 13/24 |

All 48 measured sides had sufficient competitive decisions. SF19
and SF18 gave 0 and 1 cross-build high descriptions respectively
using only first choices and exact ties. Including losses of at most
.02 on both curves improved this by 9 and 12. Neither reached 18.
14 and 10 reviews respectively saw at least one loss over .10.
A single such loss vetoes the description. Near choices include
first choices and ties. They are never presented as identical moves.

With a 3200 header and inadequate peer support the shipped fallback
matched 3200 exactly in 4/24 SF19 and 3/24 SF18 self reviews. Ranges
were 2750–3200 and 2550–3200. With headers 1500, 2200 and 2500, SF19's
supported self reviews displayed 2700, 3400 and 3600 respectively.
The SF18 contextual path needs depth evidence and was excluded.
We checked the actual runtime moves path and SF19 context route on all
synthetic cases. The extension UI was not run. E284 regresses more
strongly toward human ratings on these inputs. Never use its raw
number alone to characterize an all-first-choice performance.

## Human selectivity and response

Reused all 560 D006 games as development evidence. Of 500 ordinary
sides, 492 had enough support per engine. The new description
appeared on 3/500 SF19 sides (0.6%, 95% paired bootstrap 0–1.6%)
and 1/500 SF18 sides (0.2%, 0–0.6%). Both met the 5% selectivity
criterion. This does not measure cheating, playing strength or false
positives. In the 2500+ group each engine flagged 3/143. See the
aggregate report for all rating bands and short games.

| Ordinary sample | Same 50-point bucket as account | Eligible single corrections | Higher display | Same display | Lower display |
|---|---:|---:|---:|---:|---:|
| SF19 Moves only | 19/500 | 484 | 468 | 16 | 0 |
| SF18 Moves only | 23/500 | 484 | 473 | 11 | 0 |
| SF19 recorded | 33/500 | 484 | 476 | 8 | 0 |

We held the original roots fixed and changed only the worst decision
with loss ≥.10. This tests scoring sensitivity. Actual play would
change later positions. Every Moves only correction increased the raw
number. Rounding hid 16 and 11 increases. Among eight unchanged SF19
context displays, four were unchanged before rounding and four were
rounded away. A flat WDL contribution affected three selected cases.
The contextual percentile can also stay fixed between peer scores.
Only one ordinary SF19 context display equaled the exact unrounded
header. E284's earlier one-point check alone missed display rounding.

## Reproduction and limits

Plan dac8f100, collection d2b660f9, evidence and evaluation a23a2685.
The two-line pilots projected 0.35 minutes of engine work and 593,544
bytes. Collection took 195 seconds including guarded cache reconstruction,
5,909 calls and 1,023 cache hits. [Synthetic lines](lines.json.gz)
retain legal histories and raw new searches in 552,386 compressed bytes.
The exact bundled builds used full history, cold 20,000-node searches
with at most 12 workers. The [collector](collect.mjs) accepts pause,
status and resume while building. It needs no rerun for replay.

Restore the [D006 cache](../../datasets/D006-high-ratings/README.md)
and guarded snapshot, then from PowerShell in the repository root run
`./research/experiments/E285-engine-performance/replay.ps1`. The
clean export ran six synthetic tests and reproduced the full unrounded
results digest `2ee55f7e9b270d67d000bb0e220928a9530ccb69606debf11abbb9cbac39e678`.
Both evaluation and replay used the train purpose for development data.
35 focused tests passed. No promotion. Next check whether the largest
cross-build disagreements persist under a selective deeper search.
