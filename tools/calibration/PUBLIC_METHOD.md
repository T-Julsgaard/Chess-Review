# Reproducible public calibration

The public calibration makes the numerical model, source evidence and fitting
procedure inspectable. All inputs needed to reconstruct the published SF18
accuracy/context, SF19 contextual peers and separate SF18/SF19 moves-only rating coefficients are included
under `public/`. Fitting and replay work offline. Node.js 24 or later is required.

```powershell
node tools/calibration/reproduce-public.mjs
```

For a filesystem-restricted replay:

```powershell
node --permission --allow-fs-read=tools/calibration --allow-fs-read=lib --allow-fs-read=data/calibration.json tools/calibration/reproduce-public.mjs
```

This reconstructs training coefficients before opening expected outputs, verifies
compressed and decoded SHA-256 hashes, and checks exact numerical equality of the
SF18 models and 250 player-side scores. It separately reconstructs both engines'
moves-only Huber models, the SF19 contextual model and its baseline assessment,
and verifies their search configurations. It launches no
engine, subprocess or network request and needs no research run directory.

## Public sources and roles

Inputs come from the [Lichess CC0 standard-game archives](https://database.lichess.org/),
June–August 2026. `public/sources.json` records URLs, exact byte ranges and local
frame hashes. Whole-archive checksums were not verified. `dataset.json.gz` contains
the versioned normalized public mainlines, outcomes, ratings and split IDs.
Both colors stay in one split, and player identities are disjoint across roles.
Only training observations fit coefficients. Development validation is consumed;
it does not provide untouched final-test confirmation.

Runtime admission requires current calibration metadata and a recognized engine;
SF19 observations must use the fixed 20,000-node protocol. Each player's displayed
whole-game accuracy requires valid observations for every played move. Missing,
malformed or stale observations do not become an average over an undisclosed
excerpt. Valid individual move scores remain available. Fixed-node WDL rating
evidence is admitted separately from display compatibility, so custom SF18
display settings may still support a moves-only estimate. Cached scoring roots
must be dense, use one engine, and contain finite CP or signed nonzero integer
mate observations; invalid caches are reanalyzed. These are correctness guards,
not new accuracy, rating or human-category validation claims.

The original 2,000-game dataset also has an exact archive-to-game reconstruction,
including every game's raw PGN locator and pinned sampling/parser dependencies.
From a repository checkout, run
`node research/datasets/D001-public-baseline/reconstruct.mjs --download`, then
the calibration replay above. The reconstruction checks all 60 recorded fragment
hashes and the complete normalization, selection and splits. Downloads total
about 282 MB and are cached for offline replay; no npm packages or historical
Git objects are needed. See [D001 reconstruction](../../research/datasets/D001-public-baseline/README.md).
This extra provenance check is in the Git research workspace, which is excluded
from release source snapshots. It does not regenerate the engine observations
or change data exposure or scientific-validity limits.

The depth model uses 100 training and 25 validation whole games, balanced across
five focal-rating bands. Both players have at least ten nonforced decisions.
Eighty training and twenty validation games contribute four fixed legal choices
each. Frozen histories, legal alternatives, roles and raw searches are included
in `sf18-evidence.json.gz`; a replay never resamples them or selects on validation.

## Accuracy and categorization

SF18 expected human game points are `E(cp) = sigmoid(alpha * cp / 100)`, with mate
signs at 1/0. Alpha is fitted by game-weighted fractional Bernoulli likelihood on
the training outcomes at predeclared plies 11/31/51/71. The published value is
**0.21367705872097242**. Ambiguous mate zero is never accepted as numerical evidence.

Every legal alternative is evaluated at its original root. Beta minimizes
multinomial choice log loss, giving each game unit weight across its sampled
decisions. The published beta is **21.42704255760559**. Move quality is
`100 * exp(-beta * max(0, E(best) - E(played)))`; game accuracy is its arithmetic
mean over nonforced decisions. Engine-top moves score 100. Forced moves are
excluded; opening moves remain in the numerical aggregation.

The bundled SF18 Lite NNUE network is `nn-9067e33176e8.nnue`. Searches use depth16,
Hash16, MultiPV1, maximum skill, one thread, full initial-position history, and
`ucinewgame + Clear Hash + isready` before every search. Non-top played moves are
searched with `searchmoves` at the same root. `data/calibration.json` records loader
and WASM hashes. Custom SF18 search settings do not produce calibrated numerical
scores; they still show accuracy and contextual-rating estimates using the same
public model. Phase accuracy and advanced statistics use those scored decisions
as well. These estimates have less validation than the default search protocol.
Setup-FEN positions remain available for annotation, outside the fitted
standard-start accuracy domain.

Move labels use expected-point loss bands and separately documented board/context
rules. Brilliant requires a legal material offer plus soundness and competitive
position evidence; Great requires adequate evidence about alternatives. These
are explicit annotation rules, not fitted human-label probabilities. Brilliant,
Book and other labels never change accuracy or rating inputs. See
[Brilliant move rules](BRILLIANT_MOVES.md) for detailed cases and limitations.

Ordinary annotations use one original-root best/played pair throughout loss,
mate and advantage decisions. SF19 separately rechecks selected Brilliant
candidates at 200,000 nodes per search. This second pair affects only the
award and its explanation. SF19 category loss uses its own public outcome curve;
SF18 uses its fitted curve. If the final best move differs from the retained exact
PV, a cold restricted search obtains its score at the same budget.

The ordinary cutoff settings in `data/calibration.json` are 2/5/10/20 percentage
points. These match [Chess.com's published expected-points table](https://support.chess.com/en/articles/8572705-how-are-moves-classified-what-is-a-blunder-or-brilliant-etc).
They are declared category policy, not coefficients fitted by the public numerical
calibration. The extension's expected-points calculation and additional category
gates differ; matching cutoff values does not establish matching labels or an
implementation of Chess.com's hidden algorithm. Current fitting evidence uses
no Chess.com review outputs.

## Following a rating through the extension

| Step | Where to look | What to check |
|---|---|---|
| Plan the search | [ratingSearchPlan](../../lib/calibrated-review.js) | Player color, selected mode, engine, recorded rating and peer support. SF18 may need an additional fixed-node search. |
| Evaluate moves | [Engine harness for research](engine.mjs) and [review runtime](../../analysis.js) | Build, network, budget, position history, side to move and the exact played move. Preserve separate depth and fixed-node scores. |
| Admit evidence | [calibratedReview](../../lib/calibrated-review.js) | Versions, completeness, legal alternatives and the per-side method actually used. Exclude forced moves from numerical decisions. |
| Compute the estimate | [Public scoring functions](../../lib/public-scoring.js) and [parameters](../../data/calibration.json) | Prepare the baseline and per-move evidence. SF19 uses [local estimators](../../lib/engine-comparison.js) for the displayed result. |
| Show the number | [Review details](../../lib/rating-comparison.js) and [ratingValue](../../analysis.js) | Clamp a finite estimate to 0–5000, round to 50, show the method used. A missing value stays unavailable. |

When investigating a report, distinguish **the same number as the
account**, **the same rounded number after changing moves** and **a
different method than the one requested**. Check the source of the game
and whether the import actually contained both ratings. Compare the raw
estimate, method, eligible decision count and displayed value per side.
For example, 1510 and 1520 both display 1500. A missing header and a
valid peer comparison near the median can therefore look similar on
screen. A Chess.com bot score sheet can lack rating headers altogether.

The engine supplies move evaluations. The models below convert them into
different statistics. Agreement with the search's first choice is directly
observable. The player's stable strength, the difficulty of finding a move
and an Elo value for a single performance require different evidence.
A high move-quality score alone cannot calibrate those claims.

## Two rating definitions

Accuracy shows Performance as Estimated rating. The previous mode preference
resets to Performance on upgrade. Advanced shows Strength under Decision
quality using a separate calculation that leaves the overview unchanged.
Ratings use the build recorded on the review positions,
including after engine fallback. The extension requires at least ten
nonforced decisions per player for a displayed estimate. Missing ratings
and sparse peers fall back to Strength where supported. The game review
keeps the existing accuracy formula on both engines.

**Stockfish 19 Lite** is the default for new installs. It uses 20,000 nodes
per search. Performance uses the [E335 peer comparison](../../lib/developer-peers.js)
on 30,000 observations. The quality statistic is 100 minus the square root
of the weighted mean squared deficit from 100 move quality. The weight
rises smoothly from zero to one as the best expected outcome rises from
zero to 0.05. Adjustments beyond 50 points are halved on the excess.
Require 20 effective observations, at least 20 within 200 rating points
and a rating inside the reference range.

For SF19 Performance, flag an ending when the last three or more nonforced
decisions have zero expected points even with best play, span at least a
quarter of that player's decisions, and immediately follow a drop from at
least 0.35 to at most 0.10 expected points. The existing peer score keeps
the mistake and gives zero weight to those final decisions. Count all
nonforced decisions with positive weight across the game, including the
mistake. With ten or more, show the peer estimate with an asterisk and
explain the reduced evidence in the details. Otherwise show **Limited**.
The marker is a caution about the evidence, not a statistical confidence
interval. It changes neither the score nor the Strength model.

Strength uses the [E315 tree model](../../lib/developer-direct.js).
Inputs include the earlier SF19 regression, position and error patterns,
and the time control, assuming 3+0 when unknown. No account ratings or
move clocks are inputs. It can overestimate beginners and underestimate
strong players. The packaged E283 and E284 models remain inputs to E315.
The earlier standalone developer comparison has been removed. Missing or
inconsistent evidence cannot substitute an old SF19 number for a new one.

**Stockfish 18 NNUE** retains the original contextual and moves-only
models described below. SF19's baseline calculations remain in the
evidence pipeline for compatibility and feature extraction. The SF19
baseline figures below describe those historical calculations.

### Baseline calculations

**Use recorded rating** (Performance) conditions on a player's recorded
rating. Gaussian peer weights use a bandwidth selected from 200/400/800 by five
game-disjoint training-fold CRPS. The observed full-game quality percentile adds
`400 / ln(10) * logit(percentile)` rating units to the recorded rating. This unit
conversion is a declared performance convention. With fewer than twenty
effective peer sides the published function returns the input with
`adjusted: false`. Reviews never display this as a performance estimate.
They use Moves only with complete evidence or show a dash. Zero nonforced
decisions yield no estimate. With supported peers, one to nine decisions
remain short-game extrapolations in the baseline and are withheld in the UI. Even a valid adjustment can round back
to the recorded rating.

SF18 retains its existing depth16 quality distribution. SF19 has its own model
under `context.sf19`, reconstructed by `sf19-context.mjs` from the published
`sf19-rating-evidence.json.gz`: 750 whole training games and 1,498 player-sides.
Its contextual quality is the arithmetic mean of
`100 * (1 - max(0, E_WDL(best) - E_WDL(played)))` over nonforced decisions, with
engine-top moves assigned zero loss. The reviewed game and peer games use exactly
the same fixed-node WDL statistic. This statistic is separate from SF19's
centipawn-based displayed accuracy; the SF18 quality distribution is never reused.
WDL saturation can hide centipawn deterioration in already winning or lost positions.
Standard-start history and complete, version-matched rating evidence are required
for the contextual comparison. Unsupported histories retain the moves-only fallback.

**Moves only** predicts recorded public blitz rating level without using the
reviewed player's rating as a predictor. It retains separately fitted SF18/SF19
models. Board/search predictors describe RMS WDL loss, engine-top frequency,
early and contested decisions, decision count and legal-choice complexity.
The declared frozen Huber/ridge recipes are SF18 delta100/lambda1 and SF19
delta250/lambda10. `sf18-rating-evidence.json.gz` and `sf19-rating-evidence.json.gz`
contain the training move evidence used to reconstruct these fixed recipes.
At least ten nonforced decisions are required. The archive target is public
blitz rating level; cross-platform transfer is unvalidated.

Rating searches use 20,000 nodes, Hash32, full skill, cold history and restricted
played-root evaluations. Selecting moves-only for SF18 adds these separate
observations only for sides needing them, including automatic fallback.
SF18 skips the extra search for sides with fewer than ten moves and never
feeds depth16 WDL into a fixed-node regression. SF19 uses
its own fixed-node WDL observations for rating; no SF18 coefficients
are assigned to SF19. Its displayed accuracy applies the SF18 move-quality model
(outcome curve and choice temperature above) to SF19's fixed-node centipawn
scores, with the same arithmetic mean over nonforced decisions. The model was not
refitted on SF19 searches. Until 2026-11-28 SF19 used Lichess's winning-chance
curve and move transform instead. Displayed accuracy is not an input to either moves-only rating model or to the
SF19 contextual comparison. Displayed ratings are rounded to
50, while model outputs retain full precision. Saved analyses include scoring evidence and versioned
settings. Reviews missing required fixed-node evidence are reanalyzed.

## Development results and limits

SF18 development validation includes 25 games and 50 player-sides. On the finite
centipawn outcome domain, log loss is **0.63850**, Brier loss **0.22441**. Eighty
heldout choices across twenty games have log loss **2.55249**, versus **3.45841**
for uniform legal-move choice. Full-game contextual quality CRPS is **3.56770**.
These are prediction/distribution checks, not proof of a uniquely correct display
percentage or true game rating. The small development cohort and short-game
extrapolation limit interpretation. `public/validation.json` records the frozen
assessment; `public/manifest.json` declares definitions and artifact hashes.

Repository tests also replay the actual review scorer against all published
player-side accuracy values and verify engine restriction, cold reset, WDL,
cache/settings migration, mate handling and annotation independence.

## Measuring the rating-mode change

The SF19 peer model uses the existing five game-disjoint training folds to select
rating bandwidth. Each game's two sides stay together and have unit total weight.
The baseline uses the same training-fold peers and weights, with no rating kernel.
The selected model's CRPS is **2.11243352**, versus **2.21289067** for that baseline:
**4.54% lower** distribution prediction error. CRPS measures how well the predicted
quality distribution matches the excluded games' observed quality; lower is better.
These values concern the WDL quality distribution, not rating prediction error,
and are not comparable to SF18's CRPS on a different quality scale. Bandwidth
selection consumes these folds, and the evidence was already used for moves-only
fitting. This is development evidence, not an untouched final test, a causal
before/after rating comparison, or validation of true playing strength.

`node tools/calibration/reproduce-public.mjs` reconstructs these metrics and the
SF19 model exactly from hash-verified evidence. The regression suite checks both
dropdown options for both engines, persistence and engine switching, per-player
fallback, short excerpts, forced moves, incomplete/stale evidence, standard-start
restrictions, and production scoring across five public rating bands. It also
replays all 250 original SF18 player-side accuracies and preserves both moves-only
models. Saved analyses from the previous scoring version are recomputed.
