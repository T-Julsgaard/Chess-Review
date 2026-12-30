# E313 · Narrow opportunity weighting and performance recognition

2026-12-31. [E312](../E312-gradual-peers/RESULT.md) eliminated best-move
penalties but lost performance recognition vs [E311](../E311-sf19-peers/RESULT.md).
Test whether downweighting ordinary recoverable decisions was too broad.
Use the same guarded D004 and D017 development observations, roles, splits
and controls. No test files, new downloads, engine searches, human contact
or changes to the extension. No isolated research checkout or dedicated
branch is present. Use the existing main and clean export replay as in E312.
Freeze this plan and the complete code before evaluation.

## Fixed recipes

Refit on the same 5,700 training sides using the E311 peer transform, same
bandwidth and same Stockfish 19 Lite 20,000-node move quality. Use only
nonforced decisions. For b = best expected points, taper at t with weight
x²(3−2x) for x = min(b/t,1). Retain E312 broad t=.35 and 75% controls.

1. Narrow at .10 for all decisions.
2. Narrow at .05 for all decisions.
3. After-drop at .05 only in the consecutive run of b < .05 immediately
   following a drop from b ≥ .35 to played ≤ .10. Otherwise full weight.
   The first decision with b ≥ .05 ends the run. Always count the decisive
   error. Never revise previous weights, even if a comeback follows.
4. and 5. Repeat .05 universal and after-drop with only large deviations
   softened. Keep the first 50 rating points in either direction and half
   the excess, relative to the raw account, before rounding. This isolates
   scale from weighting and never uses the current display as a floor.

Keep an additional diagnostic that ignores only exact zeros globally, at
full scale. It has a sharp edge at the first positive WDL increment. It
is ineligible for selection. Track low total weight and effective choices.
Check the full prefix, strict endings and **other** long runs with ≥3
final zero decisions covering ≥25% of decisions and ≥10 earlier decisions,
regardless of the prior drop. Distinguish the effects of conditioning
weight on the previous move. No retrospective selection of the threshold.

## Predefined comparisons

Reproduce the 852, 757 and 525 further cuts, the 164 hard-cutoff penalties,
55,183 top additions, 506 strict endings and 1,179 legal-tactic pairs.
Repeat the E312 primary criteria against current SF19 Peers and same-pool
WDL refit (gain ≥3 percentage points over each and positive lower bounds
on both). For the five candidates use paired 20,000 player bootstrap draws
and Bonferroni for ten comparisons (99.5% two-sided, seed 311). Compare
to hard and broad directly with descriptive paired 95% intervals.
Ties count half. Seek at least the E311 point score of 66.24% (781/1179)
for full recovery, within one point for near recovery. Separately report
unstratified, five starting bands, same-result, recovery, E311 cut pairs,
cleaner and worse cases, unchanged three-game displays, unusual deviations,
and the two .05 controls' sensitivity to compression. Same-player tactic
rank is a proxy. Never infer Elo correctness from agreement with the input.

Keep every E312 screen including ≤2 points lost vs current and hard on
overall and each planned subset with ≥30 pairs, full peer coverage,
no top-move drops or strict prefix changes, ≤437 same-band displays in
4,500 unstratified games, ≤639 further cuts overall, ≤33 below 800,
≤666 further cuts of at least 100 and ≤1,968 shifts ≥300 either way.
An additional safety requirement for recommending a model is no increase
vs broad in the number of other long zero runs with ≥100-point rises.
Report all residual cuts and all gates even when ranking improves. Repeat
the E312 strength screen separately on 150 later outcomes (95% intervals).
None of these development data can authorize promotion.

## Lost-position annotation diagnostic

On 900 D004 validation games only, inspect nonforced non-top SF19 pairs.
Count finite CP pairs with both WDL exactly 0/0/1000, best ≤ −500 cp,
and a decline of ≥150 cp. Cross with the SF19 standard Excellent bucket
before book or contextual overrides, and count overlap with the separate
engine-free missed-capture or exposure flag. Compare with broader zero-WDL
counts. Flag noncapturing queen or rook moves where the moved piece
can immediately be taken. Include no game rows. This is potential reach,
not a reconstruction
of final labels or independent proof of a mistake.

## Reproduction

Run D001 D002 train preflight in the pinned source root before the guarded
loaders. Bind input and code hashes. Start with synthetic tests. One main
job and one committed export replay, two legal workers per job. Allow
5–12 minutes each based on E312, under 2 MiB per run excluding the export.
Keep fitted peers, aggregates, receipts and reproducible metadata.
