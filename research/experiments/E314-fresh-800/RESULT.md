# E314 · Recognizing better play at 800–999

2026-12-31 · [Interactive comparison](report.html) · [Plan](plan.md) · [Aggregate results](results.json) · [Sample](../../datasets/D021-fresh-800/README.md)

**The .05 rule with smaller swings passed this group's preset checks.**
On 529 fresh comparisons it earned 66.92% credit for ranking the cleaner
game higher, versus 58.79% for current SF19 Peers. The estimated gain
was 8.13 percentage points, with a paired 95% interval from 3.88 to
12.48. The advantage over the hard cutoff is uncertain. Smaller swings
hide much of the size of exceptional performances.

Keep this candidate in research. Treat a game's performance and a
player's long-term strength separately. A high peer percentile can add
useful context even when a cautious estimate moves little. The tests
below do not validate a replacement for the account rating or the
default Stockfish 18 setting. All real-game comparisons use the same
Stockfish 19 Lite searches. No runtime, default, accuracy display,
developer toggle or saved review changed.

## What was measured

We screened 5,269,418 complete games in previously registered June–August
2026 Lichess archive windows. We excluded all earlier selected accounts
and opponents through D020. We followed 720 new players, three rated
standard blitz games each and 2,880 distinct accounts including opponents.
425 histories came from June, 253 from July and 42 from August. The
first eligible rating determines membership. We retained 111 histories
that crossed a boundary. This sample favors active repeat players.
It does not represent every extension user, platform or time control.

For each player take the largest gap in the rate of adverse decisions
across three games. Require at least five percentage points. The
[legal audit](../E289-beginner-validation/tactics.mjs) checks missed
clean captures and avoidable material exposures without consulting
ratings, result or engine. These checks can miss strategic mistakes,
misread a sacrifice or reward a game with few demands. They provide
an independent tactical signal. They cannot establish a deserved Elo.

529 players supplied a pair, above the minimum 250. Cleaner higher earns
one, a tie half. The primary candidate won 334, tied 40 and lost 155.
The remaining 191 players still contribute to the full-game checks.
Raw columns precede display rounding to the nearest 50. All score
columns are percentages.

| Method | All 529 | Raw | Same result 250 | Exceptional 95 | Other 434 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Current SF19 Peers | 58.79 | 59.74 | 59.20 | 60.00 | 58.53 |
| Hard cutoff | 65.22 | 65.78 | 61.60 | 67.37 | 64.75 |
| Full accuracy | 64.74 | 64.84 | 62.20 | 67.37 | 64.52 |
| Broad .35 | 66.92 | 66.92 | 62.80 | 70.00 | 66.24 |
| Narrow .05 | 67.20 | 66.92 | 62.60 | 67.89 | 67.05 |
| **Narrow .05 smaller** | **66.92** | **66.35** | **62.40** | **67.37** | **66.82** |
| Moves only | 65.22 | 65.22 | 63.00 | 66.84 | 64.86 |
| .05 peer percentile, unrounded | 67.86 | 67.86 | 63.20 | 66.32 | 68.20 |

The narrow rule gives full weight when the best option is worth at least
.05 expected points and tapers smoothly to zero below it. Smaller swings
preserve the first 50 points of movement and halve the excess before
rounding. The peer percentile already exists in the calculation. It measures
how a game compares with games from similarly rated players. The
[fixed E313 models](../E313-narrow-peers/RESULT.md) use 5,700 training
sides. No refit or cutoff selection used D021.

### Prespecified decisions

* Both required lower bounds passed, using 20,000 paired player
  resamples with seed 311. The one-sided 97.5% lower bounds correspond
  to the lower ends of the reported two-sided 95% intervals. Against
  current Peers the bound was +3.88 points, above zero. Against hard,
  the estimated difference was +1.70 points with interval −1.32 to
  +4.63. This clears the −2 margin while leaving superiority unresolved.
  On the earlier 207 development pairs the difference was −3.38 points.
  Keep both results visible and separate.
* Against current, smaller earned more credit on 115 pairs and less on
  69, including 82 complete repairs and 42 complete reversals. Against
  hard it improved 54 and worsened 46, with 32 repairs and 22 reversals.
  Relative to uncompressed .05 it lost 0.28 points (−1.32 to +0.76).
  Relative to the percentile it lost 0.95 (−2.55 to +0.57). These
  secondary comparisons do not establish which signal is best.
* A best move lowered the hard display 61 times among 14,596 tested
  additions after ten decisions. Neither .05 display dropped. There
  were 4,558 additions with zero expected points available. Both .05
  displays held constant across all 193 strict lost endings and no
  other long zero ending of 159 moved by 100 or more.
* An account match occurred 158 times out of 2,160 with smaller (7.31%)
  versus 169 (7.82%) for current. This clears the two-point margin.
  No player matched their account in all three games with smaller,
  versus one with current. Four players had the same smaller estimate
  three times, versus two with current. This directly tests repetition,
  without treating an account match as evidence of correct calibration.

## Further reductions and large swings

921 games already displayed below the rounded account with current
SF19 Peers. A further cut is a new display below that existing estimate
in those games. A large swing is a change of at least 300 in either
direction **relative to current Peers** over all games.

| Rule | Further cuts | At least 100 | At least 300 | Large swings |
| --- | ---: | ---: | ---: | ---: |
| Hard cutoff | 300 | 234 | 81 | 638 |
| Full accuracy | 313 | 249 | 84 | 628 |
| Broad .35 | 260 | 204 | 75 | 648 |
| Narrow .05 | 269 | 203 | 73 | 654 |
| Narrow .05 smaller | 139 | 85 | 12 | 513 |

Smaller reduced cuts by 53.7% relative to hard, clearing the required
25% and both severity checks. It resolved 181 hard cuts, retained 119
and introduced 20. The remaining 139 involved 129 players. Before
rounding, 203 of 984 raw below-account estimates fell further. Another
373 games went from at or above the rounded account to below it. This
is a reason to review examples before rollout. We cannot tell which
reductions were justified from agreement with the account.

## How much exceptional play survives?

The stricter screen qualified 95 pairs, above the 30-pair minimum.
It requires a ten-point tactical rate gap, zero adverse choices over
at least 20 decisions in the cleaner game and at least two adverse
choices in the other. The following counts are descriptive. High and
low use ±300 **relative to the rounded account** except for the peer
percentile, which uses the outer tenths. Opposite counts pairs with a
low cleaner game or high worse game. Other counts use the 434 remaining
qualifying pairs.

| Signal | Cleaner high | Worse low | Both | Either | Opposite | Other either | Other opposite |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Current SF19 Peers | 21 | 22 | 7 | 36 | 24 | 162 | 111 |
| Hard cutoff | 25 | 32 | 6 | 51 | 19 | 168 | 96 |
| Narrow .05 | 25 | 28 | 5 | 48 | 21 | 179 | 87 |
| Narrow .05 smaller | 7 | 8 | 0 | 15 | 3 | 69 | 24 |
| Moves only | 68 | 7 | 6 | 69 | 43 | 303 | 224 |
| .05 peer percentile | 17 | 14 | 2 | 29 | 7 | 106 | 47 |

Smaller correctly ordered 61 of the 95 pairs outright, tied six and
reversed 28. It never displayed both extreme signals together. Moves
only often ranked the cleaner game correctly but put **42 of the 95
worse games** at least 300 above the account. Across all games it
showed 1,352 high and 45 low. Use caution when interpreting this
account-free estimate for beginners.

Across all 2,160 games, 198 fell in the upper peer decile and 218 in the
lower. The uncompressed .05 rule displayed changes of 300 or more in
the corresponding direction for all of them. Smaller did so for 95
and 142 respectively. None of these 416 games showed the account
unchanged with smaller. All 63 cleaner-game crossings into the upper
decile and 70 worse-game crossings into the lower decile retained the
correct order with smaller. The size of the difference is the main
issue for these crossings.

The thresholds differ by design. A 90th percentile gives about +382
before rounding or about +216 with smaller swings. The same percentile
can therefore look exceptional by one definition and ordinary by the
other. A percentile label also needs enough evidence. 287 games had
fewer than ten effective decisions after weighting. Do not equate any
tail with verified brilliance, a true rating or cheating. The
[synthetic tactical controls](../../../docs/benchmarks/2026-12-30-engine-retirement/EXCEPTIONAL.md)
also show how the reference mix affects visibility.

## Where the hard cutoff and smaller rule disagreed

[Exploratory plan](followup.md) · [Matrices](followup-results.json) · [Run](followup-test.json) · [Replay](followup-replay.json)

We added this breakdown after seeing the primary results and froze it
in `da47dd99`. The two independent runs each took 128 seconds and
produced identical aggregates. We reused the same scores and rules.
A repair earns one point of additional credit, a loss becoming a tie
earns half. Worsening costs the corresponding amount.

| First condition met in either game | Pairs | More credit | Less credit | Net credit vs hard | Net vs current |
| --- | ---: | ---: | ---: | ---: | ---: |
| Strict lost ending | 90 | 10 | 6 | +4 | +9.5 |
| Other long zero ending | 56 | 10 | 6 | +4 | +8.5 |
| Recovery without either ending | 309 | 30 | 28 | +3 | +19.5 |
| Remaining games | 74 | 4 | 6 | −2 | +5.5 |
| All | 529 | 54 | 46 | +9 | +43 |

A long ending has at least three decisions at exactly zero expected
points, at least a quarter of the game, and ten earlier decisions.
Strict endings also immediately follow a drop from at least .35 to at
most .10 expected points. Recovery means an opportunity worth at least
.25 after a decisive drop. Either game can trigger the classification.

Eight of the nine net points relative to hard came from the 146 pairs
with a long ending. The remaining 383 pairs netted just one point.
Across all 434 pairs with a recovery, including those with endings,
the net was +9. Those overlapping slices cannot isolate a cause.
Among exceptional pairs, six improved and eight worsened, for zero
net change. The data support keeping the ending safeguard. They do
not establish that the smaller rule is better at identifying exceptional
performances than the hard cutoff.

## Verification and next action

[Selection](../../datasets/D021-fresh-800/manifest.json) · [Selection replay](../../datasets/D021-fresh-800/registration-replay.json) · [Score inventory](../../datasets/D021-fresh-800/test-scores.json) · [Test](test.json) · [Clean replay](replay.json)

Selection protocol `15f1a095` and registered panel `14ce1b99` preceded
the searches. Selection took 301 and 308 seconds. The selection counts,
input hashes, receipts and raw and compressed game hashes matched in
the clean export. E314 reused the same guarded D001/D002 snapshot and
verified complete frames as earlier studies. No acquisition. Earlier
score caches, including prior test searches, were opened for exact
history and restriction matches only. No account or labels entered
model fitting from this test. Compact D021 scores contain nulls for
opponents and forced moves. Future cache readers must respect the mask.

The 12-game pilot preceded full dispatch. Collection took 886 seconds
including validation with up to 12 single-thread workers. 93,894 search
calls, including exact recoveries, and 12,627 cache hits supplied
105,437 required observations. Both test runs independently verified
63,655 focal choices, 65,319 skipped plies and agreement on 7,970
repeated keys. The checkpoints occupy 9,290,904 compressed bytes under
`research/runs/E314/search`. Retained games and scores together use
1,561,093 bytes. The [dataset notes](../../datasets/D021-fresh-800/README.md)
explain pause and resume.

Scoring was frozen in `e3f7a76f`. Both runs used `00b935f0` with
matching code, sources, fit, receipts and byte-identical aggregates.
The primary test took 144 seconds and replay took 150 seconds.
Aggregate SHA-256 follows.

```text
a39142778e6f13855abd1a0a3e62ea6847fe9d578c7e3f82878deee01a1b64e4
```

With the pinned approved source, E297 exclusion cache and registered
frames available, run D001 D002 test preflight in the pinned source
before either live test command. The replay scripts perform their own
preflight and use new exports of committed files. They repeat scoring
from the frozen observations without running a new engine search.
To reproduce the panel itself, use `replay.ps1 -Task panel` and compare
the new registration record to the manifest. The test runner checks the
retained replay against the original. To check the aggregate report
without opening any games run the last command alone.

```powershell
$study = 'research/experiments/E314-fresh-800'
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose test
node "$study/study.mjs" test
& "./$study/replay.ps1" -Task study
node "$study/followup.mjs" test
& "./$study/followup.ps1"
node research/experiments/E314-fresh-800/verify-report.mjs
```

**Next step** — freeze an independent blind comparison of the
exceptional pairs and disagreement cases with identity, rating,
result and model outputs hidden. Include ordinary controls and small
effective samples. Ask reviewers which game shows better decisions
and whether either performance deserves an exceptional label. Then
compare a separate supported performance band with the smaller rating
alone. Keep validation outside this exposed panel for any new rule.
No invitations or game files were sent.
