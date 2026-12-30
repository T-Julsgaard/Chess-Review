# E293 · One game, two questions

2026-12-30 · Reproduced · **Keep performance and strength separate**

[Try the offline preview](preview.html) · [Plan](plan.md) · [Full results](results.json) · [Finding](../../findings/F037-strength-performance.md)

A performance rank asks how the moves in this game compare with a
reference sample. A rating estimates how a player generally fares
against others. A profile rating is a known input. Do not present
it as a fresh inference. On average, the player's recorded ratings
spanned **49 points** over three games. The E284 research
strength estimates spanned **334–338 points**. Greater variation alone cannot establish better accuracy.

[Lichess explains its rating scale](https://lichess.org/page/rating-systems)
and [why accuracy depends on the positions faced](https://lichess.org/page/accuracy).
Our proxy for ability is recorded Lichess blitz rating. These data
cannot establish a Chess.com equivalent or verify an individual bot
game. See the
[separate perfect-move stress test](../E285-engine-performance/RESULT.md).

## What to show

- **This game.** For Moves only, compare two-curve quality to all
  eligible reference sides below 2500. With rating, use the same
  quality measure against similarly rated games, with the frozen
  E292 context weights. Say who the comparison is against. Keep
  exceptional labels experimental. For a perfect match, show the
  count of nonforced first choices and the reviewing engine. Never
  translate that count into a precise strength or an upper cap.
- **Playing strength.** With rating, label the supplied number as
  recorded. Without a rating, keep prediction secondary and make
  the amount of history visible. A one-game number can be hundreds
  of points off. The experimental uncertainty ranges failed their
  usability check. Do not label them as personal confidence limits.
- **Preview.** The top panel uses invented examples, including a
  strong loss, a weak win, a bot game and too few decisions. The
  separate results section uses measured aggregate data. The
  history switch illustrates a possible experience only. No
  account access, game retrieval or production integration.
  Headless Chrome passed 45 checks at 320, 390 and 1200 px.

## Population and evidence

243 focal players × three games, same month and time control,
different opponents. First eligible games in timestamp order,
without filtering results or requiring stable ratings. All 972 accounts
were absent from the earlier samples through D012. June–August 2026
Lichess blitz, normal termination, no BOT titles, rating gaps ≤200,
both sides below 2500, ≥10 nonforced decisions per side. These are
players with repeated games inside the existing source fragments.
The mix is targeted by starting rating and cannot estimate user
prevalence. Only three of the 60 planned players below 800 qualified.
No relaxation or replacement. Do not draw conclusions for that band.
The other four groups filled. See [selection and costs](../../datasets/D013-repeat-players/README.md).

Six primary comparisons. Each bootstrap resamples whole players
20,000 times, seed 293. Intervals use a two-sided Bonferroni
adjustment (99.17% per contrast). Engines share games. Only the two
strength comparisons passed. Subgroups, example counts and secondary
comparisons are descriptive.

## How uncertain is strength from one game?

Use E284 with bounded clock evidence. Compare all estimates against
the rating **before game one**. Single means mean absolute error
(MAE) of the three separate estimates, equivalent to picking a game
uniformly. First means game one alone. Two and three average those
predictions first and then take absolute error. Bias is the signed
three-game error. All units are Lichess blitz points.

| SF | Starting band | Players | Single | First | Two | Three | Bias |
|---|---|---:|---:|---:|---:|---:|---:|
| 19 | All | 243 | 271.6 | 251.7 | 236.0 | 234.8 | +55.8 |
| 18 | All | 243 | 268.4 | 248.4 | 234.1 | 232.7 | +53.6 |
| 19 | 800–999 | 50 | 350.4 | 312.3 | 315.2 | 329.0 | 325.5 |
| 19 | 1000–1399 | 65 | 260.3 | 234.7 | 225.0 | 227.9 | 185.3 |
| 19 | 1400–1799 | 65 | 222.7 | 204.3 | 180.8 | 166.8 | -47.4 |
| 19 | 1800–2499 | 60 | 263.5 | 269.9 | 231.0 | 228.2 | -215.6 |
| 18 | 800–999 | 50 | 351.3 | 319.4 | 315.7 | 323.8 | 320.8 |
| 18 | 1000–1399 | 65 | 251.4 | 226.8 | 220.3 | 223.7 | 183.1 |
| 18 | 1400–1799 | 65 | 218.2 | 190.8 | 180.4 | 171.3 | -52.8 |
| 18 | 1800–2499 | 60 | 264.9 | 274.2 | 229.9 | 224.2 | -212.1 |

The primary paired reductions were **36.8 [27.5, 46.9]** on SF19
and **35.6 [26.3, 45.6]** on SF18. Both met ≥20 with a positive
lower bound and ≥150 players. The absolute error of an average
cannot exceed the average absolute error against one fixed target.
Thus part of this advantage is mathematical. The more demanding
comparison against just the first game gave 16.9 [−7.0, 40.7] and
15.7 [−9.3, 41.0] with the same bootstrap cutoff, outside the primary
family. Three estimates beat the first for only 56.4% and 53.5%
of players. Two to three added about one point on this sample.

- Single-game absolute error exceeded 300 for 39.8% and 37.4% of
  games. The three-game estimate still missed by over 300 for 32.9%
  and 30.5% of players. Eighty percent of individual errors were
  within about 431 points. The 90th percentiles were 534 and 545.
- Within-player fluctuation explains 24.1% and 25.4% of single-game
  squared error by the exact variance decomposition. The rest is the
  squared error of the three-game mean, including bias, sampling
  noise and target drift. This does not bound what future models
  could do. Recorded ratings spanned at least 50 points for 42.4%.
- Single MAE was 334.5 and 327.4 for shipped Moves only, 273.6 and
  271.2 for E284 without clocks. E284 against each game's own
  pregame rating gave 267.1 and 263.4. The first estimate compared
  with the next two recorded ratings gave 247.8 and 244.1.
- With rating, the shipped SF19 context path had support on all
  729 games. Rounded to 50 points, 62 outputs (8.5%) equaled the
  rounded profile input. No player matched that input in all three
  games. One player received a constant rounded output. Mean displayed
  range was 519 points. Neither a guarantee of responsiveness for bots
  nor a validation of the conversion from percentile to rating. The
  shipped SF18 path requires depth evidence and was not tested.

### Exploratory one-game error envelopes

The pooled 80th percentile of development errors suggested symmetric
half-widths of 362 and 365 points. Full widths of 725 and 730 covered
74.1% and 76.1% of first-game targets in D013. At 800–999 coverage
was only 58% and 64%. Using predicted-rating bins yielded median
widths of 737 and 768, covering 73.7% and 77.0% overall and 66% in
both builds at 800–999. The [screen](supplement.md) required ≤500
points full width, 75–85% coverage, subgroup protection and adequate
sample size. Neither method qualified.

## Did performance distinguish good and bad games?

Use the widest tactical contrast per player. E289's rule-only
[material audit](../E289-beginner-validation/tactics.mjs) flags
missed clean captures or avoidable exposure of at least a minor
piece per nonforced decision. It does not use Stockfish scores.
135 players had a gap of at least five percentage points. The
audit is a proxy. Sacrifices, long combinations and difficulty can
confound it. E284 itself uses related board heuristics. Neither
this proxy nor a game result supplies independent human labels.

Order credits any lead for the game with fewer tactical issues
(ties half). Clear lead and reverse require ≥20 percentile points
in the indicated direction. Both extremes means the cleaner game
was in the top fifth and the other in the bottom fifth. Last column
uses the 64 contrasts where both games had the same result.

| SF | Method | Order | Clear lead | Reverse | Both extremes | Same result, clear lead |
|---|---|---:|---:|---:|---:|---:|
| 19 | Strength rank | 71.9% | 31.1% | 7.4% | 1.5% | 29.7% |
| 19 | Moves only performance | 63.7% | 45.2% | 19.3% | 10.4% | 43.8% |
| 19 | Previous peers | 62.2% | 47.4% | 20.7% | 8.1% | 45.3% |
| 19 | With rating | 62.2% | 47.4% | 20.7% | 8.1% | 45.3% |
| 19 | With rating held fixed | 63.7% | 46.7% | 22.2% | 8.1% | 45.3% |
| 19 | Shipped Moves only rank | 71.1% | 45.2% | 9.6% | 3.7% | 35.9% |
| 19 | Shipped peer rank | 59.3% | 45.2% | 25.9% | 5.9% | 42.2% |
| 18 | Strength rank | 74.8% | 31.1% | 8.9% | 0.0% | 31.3% |
| 18 | Moves only performance | 65.9% | 44.4% | 21.5% | 8.9% | 37.5% |
| 18 | Previous peers | 65.2% | 46.7% | 23.0% | 5.9% | 42.2% |
| 18 | With rating | 65.2% | 46.7% | 23.0% | 5.9% | 42.2% |
| 18 | With rating held fixed | 65.2% | 46.7% | 22.2% | 6.7% | 42.2% |
| 18 | Shipped Moves only rank | 65.9% | 45.2% | 10.4% | 3.0% | 32.8% |

- Moves only performance versus E284 strength rank gained **14.1
  [0.0, 28.1]** and **13.3 [−0.7, 27.4]** percentage points in
  clear leads. The lower bounds failed the strictly positive rule.
  Reverse leads rose 11.9 and 12.6 points, exceeding the 3-point
  limit. A wider spread helped in both directions. The clear-lead threshold
  was ≥5 points and ≥75 eligible players. Comparison to the shipped
  Moves only rank is descriptive, with little change in clear leads.
- With rating, E292 versus E290 expanded gained **0 [0, 0]** on
  both engines. No qualifying pair changed clear-lead status.
  The weights already coincide at 1000+. This outcome cannot
  establish equivalence for beginners. Keeping the supplied rating
  fixed at the first game changed the peer percentile by 1.66 and
  1.61 points on average, changing upper/middle/lower class in
  3.6% and 2.1% of games. No peer support fell below 30.
- A ≥40-point percentile span occurred for 150 and 151 players in
  Moves only, 151 and 161 with rating. Of those, 53 and 44 in
  Moves only, 49 and 50 with rating, had profile spans ≤25 points.
  This directly demonstrates why game performance can change even
  when a rating hardly moves. It does not establish which individual
  changes are correct.

### Are extremes meaningful?

Across 729 games, define the bottom and top fifths against each
method's reference. Rates below are mean tactical issue rates over
games. Mate offers count games where the player allowed a preventable
mate in one. The final column shows exceptions to outcome ordering.

| SF | Method | Low / high games | Low rate | Middle rate | High rate | Mate offers low / high | Low wins / high losses |
|---|---|---:|---:|---:|---:|---:|---:|
| 19 | Moves only | 188 / 137 | 5.24% | 3.27% | 1.73% | 48 / 6 | 42 / 25 |
| 19 | With rating | 154 / 157 | 4.95% | 3.51% | 1.99% | 37 / 7 | 31 / 32 |
| 18 | Moves only | 186 / 140 | 5.23% | 3.33% | 1.64% | 50 / 6 | 42 / 26 |
| 18 | With rating | 153 / 151 | 4.96% | 3.54% | 1.86% | 40 / 6 | 29 / 28 |

The low and high groups differ substantially in aggregate. A low
win or high loss is not automatically a mistake by the model.
The rule audit cannot judge every case. The [blind review protocol](../E289-beginner-validation/human.md)
remains pending. No human ratings were collected.

## Why were so few beginner games in the bottom fifth?

[Method](mix.mjs). Count the fraction assigned to the bottom fifth
by the With rating candidate in E292. Here, use each game's rating
at the time of play. Of 131 D013 games below 1000, only three were
below 800. The others were 800–999. Games from the same player are
correlated. This is a diagnostic of composition, with no causal claim.

Hold out whole games in five folds across 364 original and 560
added beginner reference sides. Separately score ordinary D004
validation against the full reference. Average the held-out
development frequencies using each target's mix of 100-point
rating bands, then rating bands crossed with nonforced decision
counts. All D013 beginner games matched a cell with ≥10 reference
sides. Percentages in each cell are SF19 / SF18.

| Sample | Sides | Reference | Rating mix | Rating and length mix | Observed |
|---|---:|---:|---:|---:|---:|
| Ordinary validation | 99 | 19.26 / 20.46 | — | 19.65 / 20.50 | 18.18 / 19.19 |
| D013 | 131 | 19.26 / 20.46 | 18.88 / 19.88 | 20.51 / 21.30 | 16.79 / 16.03 |

Just 22 and 21 games fell in the bottom fifth, **3.72 and 5.26
percentage points below** what the matched reference suggested.
Length matters in the reference, but adjusting for length and
rating together moved the expectation further from the observations.

| Decisions | Reference sides | Reference low % | D013 games | D013 low % |
|---|---:|---:|---:|---:|
| 10–19 | 248 | 27.82 / 29.84 | 45 | 17.78 / 17.78 |
| 20–39 | 481 | 19.54 / 19.96 | 62 | 22.58 / 20.97 |
| 40+ | 195 | 7.69 / 9.74 | 24 | 0 / 0 |

The long-game sample is too small to interpret. Below 800 the
reference itself varied by source. Among 85 original sides, 10.59%
fell in the bottom fifth on both engines. Among 263 added sides
the rates were 22.43% and 24.71%. Ordinary validation had only 21
sides below 800. The [earlier shortfall](../../findings/F036-peer-confirmation.md)
in that band remains unresolved. Do not force 20% in a selected sample.

## Decision and next study

Keep E284 as the research strength control. Do not promote either
performance candidate or the error ranges. Keep D013 closed. Before
further tuning, check eligibility for a separate sample of repeat
players from additional approved months, with enough players below
800 to report that band independently. Compare short and long games
at similar decision difficulty. Test whether early decisive mistakes
are diluted by many easy moves after the position becomes lopsided.
Keep 800–999 and 1000–1399 as explicit checks against collateral harm.
Use blind independent reviews for claims about exceptional games.

## Reproduce

[Plan](plan.md) `3577f448`. [D013](../../datasets/D013-repeat-players/README.md)
`191071b3`, methods `4b65f133`, [exploratory uncertainty check](supplement.md)
`b990e128` before scoring, [observations](../../datasets/D013-repeat-players/test-scores.json)
`c6c7cf5e`. [Test](test.json) and [clean replay](replay.json) agree
on the result hash. Guarded snapshot, D006 frames and committed
observations required. The offline concept uses invented examples.
Run from the repository root in PowerShell.

```powershell
$dir = 'research/experiments/E293-strength-performance'
node --test "$dir/*.test.mjs"
node "$dir/browser.mjs"
& "./$dir/replay.ps1" -Task study
```

Compare the printed SHA-256 with the test record. Retain the local
receipts and checkpoints under `research/runs/E293/`. No further
searches or ongoing tasks. Prior isolated branch and checkout absent.
Research-only changes on local main. No promotion or outreach.
