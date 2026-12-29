# E286 · Deeper review

2026-12-29 · [Interactive comparison](comparison.html) · [Plan](plan.md)
· [Search inventory](observations.json) · [Results](results.json)
· [Run](evaluate.json) · [Clean replay](replay.json)

**Hold the deeper policy.** It recovered five descriptions across
48 cross-engine reviews. Both builds fell short of the target of 18
out of 24. SF18 also fell short of three additional descriptions.
This follow-up reused E285 and D006. The results are development
evidence on known scenarios. There are no independent human
performance labels and no calibration of a 3200 game.

## Did the large losses persist?

The measured side followed one engine's first choice on every turn.
When the other build assigned a large loss in an otherwise strong
line, we reran that position at 160,000 nodes with the same reviewer.
The [predeclared rule](plan.md) selected up to three losses per side.
Only those selected positions changed. The 20,000-node first-choice
counts remain available, as do the original ratings. We did not refit
a model or replace the published score.

| Reviewer | Large losses rechecked | Still above .10 | At most .02 | First choices before → after | High agreement before → after |
|---|---:|---:|---:|---:|---:|
| SF19 on SF18 play | 22 | 11 | 4 | 478 → 480 of 706 | 9 → 12 of 24 |
| SF18 on SF19 play | 13 | 6 | 5 | 488 → 492 of 719 | 13 → 15 of 24 |

18 of the 35 selected losses no longer exceeded .10. Only nine fell
within .02 on both scales. Six became literal first choices. Moving
below the severe cutoff alone does not establish that the moves are
equivalent. Both same-build controls kept 24/24 descriptions. Across
40 separate ordinary controls per engine, all 80 losses remained
above .10. These controls deliberately selected the worst move from
less consistent play. Do not interpret that contrast as a causal
effect or a calibrated human error probability.

## Human selectivity and cost

| Reviewer and group | Triggered / sides | Severe after / reviewed | Descriptions before → after |
|---|---:|---:|---:|
| SF19 ordinary | 17 / 500 | 23 / 28 | 3 → 3 |
| SF18 ordinary | 17 / 500 | 25 / 26 | 1 → 1 |
| SF19 at 2200+ | 66 / 469 | 101 / 125 | 9 → 10 |
| SF18 at 2200+ | 66 / 469 | 99 / 114 | 4 → 4 |
| SF19 at 2500+ | 24 / 143 | 36 / 43 | 3 → 4 |
| SF18 at 2500+ | 22 / 143 | 33 / 38 | 3 → 3 |
| SF19 all | 85 / 1120 | 125 / 157 | 12 → 13 |
| SF18 all | 85 / 1120 | 126 / 142 | 5 → 5 |

On ordinary sides the trigger rate was 3.4% on both engines. The
description rates remained 0.6% [0, 1.6%] and 0.2% [0, 0.6%].
These are 95% intervals from resampling the 250 paired games 10,000
times with seed 285. Both ordinary gates passed. The cost would be
concentrated among stronger players. Even on this enriched set the
policy added only one human description, on SF19. No claim follows
about human assistance or the correctness of that description.

## Reproduction and decision

Protocol 4b406341. A pre-search pause at c90a2ad1 retained zero jobs.
The pause marker worked. The status reader lacked an import and code
review caught an obsolete final configuration check. Fixed both in
ef2fd9f4, confirmed the paused state, repeated preflight and resumed.
The pilot projected 20 seconds of search and about 257 kB. The run
took 67 seconds including admission. The 414 engine-specific roots
required 829 calls and 241 worker-seconds across up to 12 workers.
[Raw deep results](searches.json.gz) occupy 115,966 bytes. Derive
histories deterministically from the parent observations using
[sample.mjs](sample.mjs). No new download or games were needed.

Restore the [D006 snapshot and cache](../../datasets/D006-high-ratings/README.md)
and run `./research/experiments/E286-deeper-review/replay.ps1` from
the repository root in PowerShell. Evaluation and clean replay from
f751febe rebuilt the E285 counts, checked every deep score and returned
identical aggregate SHA-256
`2e1c67ebc903a81acee012237848ee6ead14490cc3ac5b77282a9aac26c21931`.
The original searches remain frozen. Collector commands pause, status
and resume apply only before finalization. The local comparison page
uses aggregate summaries only. Run `node research/experiments/E286-deeper-review/browser.mjs`
for isolated Chrome checks of both directions at three viewport widths.

For the next study, compare a direct first-choice count plus small-loss
count and the most consequential disagreement against the current
rating-only interpretation. Test comprehension with independent players
before deciding how to present exceptional games. For rating prediction
retain E284's separate future-period, high-rating uncertainty task.
No change to the extension.
