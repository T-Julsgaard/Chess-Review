# E281 · Keep the published accuracy calculation for both engines

2026-12-29. Complete. The proposed refit **failed the prespecified gates**.
The magnitude of any small benefit remains inconclusive. No promotion or
runtime change. [Protocol](plan.md) · [Results and subgroups](result.json) ·
[Input registry](../../datasets/D003-paired-prefix/README.md) · [Run](run.json).

## What a player would notice

On the **same 125 full games**, averaging over 250 player scores, the refit
would have moved the displayed numbers as follows. This is a sensitivity
check on the published development games. It does not independently
establish how accurate a player was.

| Calculation | SF18 depth 16 | SF19 Lite 20k |
| --- | ---: | ---: |
| App today | 75.56 | 74.69 |
| Change only the mapping from position to expected points | 73.77 | 74.79 |
| Change only the penalty for lost expected points | 72.20 | 71.44 |
| Both changes | 70.35 | 71.55 |
| Mean absolute change from today | 5.21 | 3.14 |
| Winner scored higher, today (124 decisive games) | 99 | 100 |
| Winner scored higher, both changes | 93 | 99 |

All 250 current SF18 scores and eligible counts reproduced exactly. The mean
absolute gap between engines for a player's game **grew from 2.64 to 3.13**
points. The refit made both engines more punitive. The larger penalty
accounted for most of the decline, especially on SF19. Winner ordering is
only a sanity check. Winners can play worse moves and still win. Agreement
between engines alone is not validation either.

## New players, frozen tests

From three previously registered [CC0 Lichess exports](https://database.lichess.org/),
we reconstructed 1,800 additional standard blitz games with 3,600 distinct
players after excluding D001/D002 IDs and players. Each game supplied one
decision, including its played move and a deterministic random alternative.
The two engines got identical complete histories. No result or rating was
used in choosing a decision. A pre-search amendment added Black plies to
the initial White-only schedule. All three protocols covered all games.

The app uses the same slope 0.213677 and penalty 21.4270 for accuracy on
both engines. These are separate from move-label and rating calculations.
Each refit used 900 games (884 common centipawn roots), followed by 300
validation games (292 such roots), then 600 reserved games (585 such roots).
We excluded the union of mate roots for the outcome fits and primary tests.
The choice tests retained all 600 decisions and used signed mates. The
15 excluded outcome cases remain in the all-root Brier diagnostic.

| Protocol | Fitted slope | Fitted penalty | Outcome validation gain | Choice validation gain |
| --- | ---: | ---: | ---: | ---: |
| SF18 depth 16 | 0.26172 | 28.386 | +0.00437 | +0.01005 |
| SF19 Lite 20k | 0.21110 | 28.237 | −0.00020 | +0.00202 |
| SF18 20k, diagnostic | 0.28669 | 29.253 | +0.00697 | +0.02030 |

Positive gains below favor refitting. Values are baseline minus refit log
loss in nats with 98.75% paired game-bootstrap intervals. We required
at least +0.010 for outcomes and +0.020 for choices, positive lower bounds
and validation gains, no Brier regression, subgroup protection and a win
against a constant predictor. There was no tuning after viewing test results.

| Held-out task | Current | Refit | Gain [interval] |
| --- | ---: | ---: | ---: |
| SF18 depth 16 outcomes | .65728 | .65877 | −.00149 [−.00713, +.00382] |
| SF18 depth 16 choices | .35790 | .35873 | −.00083 [−.03027, +.02276] |
| SF19 Lite 20k outcomes | .66174 | .66149 | +.00025 [−.00013, +.00065] |
| SF19 Lite 20k choices | .34598 | .34731 | −.00132 [−.01790, +.01218] |
| SF18 20k outcomes | .65777 | .65992 | −.00216 [−.01016, +.00555] |
| SF18 20k choices | .34611 | .33816 | +.00795 [−.02808, +.03500] |

The candidates beat the simple controls. Both production choice Brier scores
improved (.11211 to .10577 and .10862 to .10568). The primary choice log
loss did not, and both production engines regressed beyond the .02 guard
after ply 31 and in August. The 210 later decisions lost .03059 on SF18
and .02043 on SF19. Those groups may overlap. No other prespecified group
failed. The SF18 outcome Brier score worsened from .22497 to .22553.
SF19's improved slightly from .22609 to .22601. Even the upper ends of
both outcome intervals fall below the required effect.

At matched 20k budgets the engines picked different first moves in 180/600
positions. The mean absolute difference in single-move quality went from
9.96 to 11.66 points. At production settings 169/600 top moves differed,
and the gap grew from 9.58 to 11.09. Changing only SF18's budget changed
157/600 top choices. A different first move need not mean a materially
different evaluation.

## Do random alternatives tell the whole story?

We also scored the recorded move against **every** legal alternative in
two previously exposed archives. Mean game-weighted multinomial log loss
went from 2.46573 to 2.51426 on 400 SF18 positions across 100 games and
from 2.37330 to 2.39525 on 600 SF19 positions across 600 games. On just
their original validation roles the changes were 2.55249 to 2.59638
(20 SF18 games) and 2.32315 to 2.32359 (150 SF19 games). Lower is better.
These controls use different cohorts and should only be compared within
an engine. They provide no support for raising the penalty.

## Interpretation and next step

This tests the expected-points curve and the penalty, with the arithmetic
mean held fixed. Neither observed results nor a binary choice task uniquely
identifies the right percentage. The sampled positions come from three
archive prefixes, with unknown provisional status, and later plies require
games to have lasted that long. No inference to other platforms, time
controls or subjective move quality follows. Test roles are now consumed.

The next useful test is to hold the two existing coefficients fixed and
compare game aggregation on **new complete games** with blinded independent
assessments. Include short and long games, and cases where a single large
mistake is surrounded by easy replies. Keep the two colors together and
reserve new players. Do not select another penalty on these 600 games.

## Evidence and replay

Plan 4bad3c81, amendment and panel 59651aa9, supplementary protocol
be936c2b, paired observations 7abac537, second observation inventory
and final assessment freeze d52d9fcb. The historical research checkout
and branch were unavailable. Study commits are local on main. The active
checkout's D001 preflight refused the changed chess parser. The original
8be6edde snapshot passed all 185 artifacts with the pinned parser.
No new downloads, model edits, extra test looks or task automation.

The 12-game training pilot took 116.46 s during a slow startup. The
paired run took 610.37 s including admission and pilot, with 13,951
engine requests and 13,878 distinct queries, 37 reused from archives
and 111 exact recoveries. The four-training-game mirror pilot took
8.27 s. Full collection took 100.27 s, 14,105 requests, 13,892 distinct
queries, 32 prior hits and 247 exact recoveries. The four compressed
search files total 3,069,012 bytes. See the [paired inventory](../../datasets/D003-paired-prefix/observations.json)
and [complete-game inventory](whole.json) for exact identities and costs.
Preserve the distinction between configured budget and the nodes on
the selected exact iteration. One worker per search, 12 workers at most.

Assessment checked legal histories, choices, rank identity, raw scores,
code and config bindings. A separate implementation verified target
perspectives, fitting derivatives, held-out losses and quality arithmetic.
The [main run](run.json) took 70.14 s. A [replay](replay.json) in a
fresh export of the committed study and dependencies took 77.46 s.
It used the same immutable data snapshot and read Git objects from the
shared repository. The unrounded result JSON was byte-identical, SHA-256
`005c8c3ab3620d3e147d60a301dc06b1434e7b910a4ab5ff9498230ce8d638c2`.
Replay checks reproducibility, not independent scientific confirmation.

To reproduce from the repository root with Node 26.13.0, use the data
snapshot described in [D003](../../datasets/D003-paired-prefix/README.md).
The following PowerShell sequence assumes a new empty output location.
Use a checkout containing the retained evidence. No new searches are needed.

~~~powershell
$env:E281_SOURCE = (Resolve-Path scratch/verify-d001-qJi4j5).Path
Push-Location $env:E281_SOURCE
npm run research:preflight -- D001 D002 --purpose test
Pop-Location
node --test research/experiments/E281-paired-accuracy/model.test.mjs
node research/experiments/E281-paired-accuracy/assess.mjs replay
~~~

Compare the printed hash to the one above. Run directories are exclusive.
Use the retained files for replay. The collection scripts intentionally refuse
to overwrite registered evidence. Their commands and source revisions are
recorded in the respective inventories. Recollection uses the pre-evidence
source for each stage and the same parent snapshot, with new run directories.
Engine timing fields may vary. Do not reopen these labels for model selection.
