# E346 · Legal move preferences added little to the strength estimate

2027-01-01 · [Plan](plan.md) · [Features](choices.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Retain B.** The extra features reduced mean error below 2000 by
0.8 points against the E344 partial adjustment. The paired 95%
interval [−0.5, 2.2] includes zero. Against the E315 three-game
average B, both intermediate bands lost on both raw and visible
error. There were 196 further cuts on the displayed scale, up from
187 for the E344 primary. Of those 196 cases, 188 were at 1000–1799.
No production change or independent confirmation is justified.

## Same June players, with and without choice evidence

Each row aggregates three games per player. Compare mean absolute
errors against the first pregame rating. Use the same E344 booster,
calibration folds and correction policy with and without 12 extra
summaries. The last column isolates that change. Intervals use
5,000 fixed-mix player draws, without refitting. June has been
examined repeatedly and remains a development sample.

| Starting rating | B | E344 partial | With choices | Displayed B → with choices | Gain over E344 and 95% interval |
|---|---:|---:|---:|---:|---:|
| Below 800 | 395.3 | 274.3 | 269.1 | 393.0 → 271.7 | +5.2 [−5.2, 15.3] |
| 800–999 | 294.6 | 218.4 | 216.5 | 294.8 → 218.6 | +1.9 [−1.6, 5.3] |
| 1000–1399 | 161.1 | 164.8 | 163.6 | 162.1 → 163.6 | +1.2 [−0.9, 3.3] |
| 1400–1799 | 138.5 | 151.2 | 150.6 | 138.7 → 150.7 | +0.6 [−1.6, 2.8] |
| 1800–1999 | 225.0 | 160.7 | 160.4 | 226.0 → 160.9 | +0.3 [−3.2, 4.0] |
| Below 2000 | 169.1 | 161.1 | 160.3 | 169.7 → 160.5 | +0.8 [−0.5, 2.2] |

Before partial weighting, adding choices reduced error below
2000 by 1.0 [−0.4, 2.3]. Calibration group choice probabilities
were highest on average for the matching policy in all three
bands. The advantage over the next policy was about 0.009, 0.003
and 0.006 natural log units per decision for beginners, intermediate
and higher-rated players respectively. A group preference can exist
while adding little information for an individual estimate.

## Verification

Two runs at `7f72e823` reconstructed and scored 1,233,867 decisions
with 36,905,275 alternatives on 10,445 training and 2,317 other
calibration histories. No calibration labels entered the choice
models. Training players were scored by policies from the other
fold. The June pilot projected 1,235 and 1,217 seconds. Actual
times were 1,044 and 1,054 seconds. Source, receipt, input,
aggregate and compressed model digests matched. The compressed
policies, player summaries and fit use 1,505,663 bytes. No extra
Stockfish searches. Next compare differences in how players use
their own time, with an explicit fallback for missing clocks.

The nine feature controls passed against both the maintained move
generator and the pinned E281 version. The full 16 checks also cover
the conditional logit update, stable probabilities, fold assignment,
history aggregation, inputs and displayed harm. A synthetic estimate
of 211,000 alternatives in 0.91 seconds suggests about 155 seconds
per 36 million alternatives on this CPU before fitting, admission
and scoring. The registered pilot and time limits still apply.

Run D001 D002 training preflight and retain the E297 exclusion
cache and E325 June frames. Hold HEAD constant between runs.

```powershell
$study = 'research/experiments/E346-choice-habits'
node --max-old-space-size=6144 "$study/study.mjs" train main
& "./$study/replay.ps1" -Task train
```

Compare all bindings and output hashes before interpreting results.
