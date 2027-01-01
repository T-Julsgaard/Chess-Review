# E346 · Legal choices and player strength

2027-01-01 · [Plan](plan.md) · [Move features](choices.md)

**Registered for development.** E344's 17 additional summaries
did little to distinguish a beginner from an intermediate player
having a bad game. Fit separate choice models on the June fit data
and compare identical calibration players with and without the
12 additional indicators. No new Stockfish searches or extension
changes. Applicability to other time controls remains unknown.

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
