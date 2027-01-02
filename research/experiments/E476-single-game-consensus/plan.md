# E476 · Can an additional rating formula safely vote on strong games?

2027-01-02 · D025 June development only

E472 needed three games. Here each prediction uses a single game and
already available SF19 observations. The two formulas can share searches.
The test concerns a strong-performance marker. No change to Elo, move
labels, displayed ratings, engine, user interface or accuracy.

## Frozen rules

Recover both unrounded E377 percentiles from E441 and E443 and reproduce
the original high, low, neutral or unsupported decision for each game.
Keep every existing high, low and abstention. Only neutral games without
a severe loss or lost engine mate qualify. Add a high when RMS quality
is in the top tenth and at least one original scale (engine WDL or
score curve) also reaches that threshold. Use the existing E371 tolerance.
Compare two versions separately.

* Moves only uses the E330 weighted RMS score against the general June
  fit pool. Give ties half credit and use a half-observation correction.
  Exclude the whole player's fold in general fit. Calibration and the
  supplement use all general fit references.
* Peers uses E453's original rating-conditioned RMS percentile with the
  same folds, without a fallback.

E377 uses its original frozen general reference even on fit players.
Only the new percentiles exclude the fit fold. Treat fit as exploratory.
Each version has a simpler control adding on RMS alone subject to the
same exclusions. Also compare against taking the same number of highest
RMS percentiles among eligible neutrals in each sample and band, giving
fractional credit across ties. This control uses the whole group to
choose the cut and cannot serve as a live predictor.

## Outcomes and gates

Reproduce the E475 aggregate. Keep the original widest corrected material
pair per player. Report added flags on cleaner and worse games, the net
difference per pair and the change in correctly ordered high indicators
(ties count half). Report baseline and added flags including cases where
both games get a marker. Examine incomplete, exceptional and symmetric
king-safe pairs separately. Never feed legal outcomes, other games in the
history, sampling weights or actual results into the predictors.

Use raw counts plus inverse-sampling-weighted net rates within sample,
stratified 5,000-draw player bootstrap for the primary net gain, seed
476 onwards. Report each first-game band below 1800, retain supplements
separately. Require positive lower 95% limits at 800–999 in both main
samples and no negative net in any other band or subset, treating an empty subset as unassessed and blocking advancement.
Require zero
new wrong-side exceptional flags, avoidable mate offers, unproved missed
mates or realized material losses among additions across all games.
Count forced alternative mates separately. Evaluate controls even if
the candidates fail. A passing result would still require an independent
test and blind human review. Pair membership and game outcomes are
proxies for quality, and the engine measures are correlated.

## Verification

Run ./research/experiments/E476-single-game-consensus/replay.ps1 -Revision
with the full frozen hash and paired E441, E443, E453, E473 and E474
local caches. Use E281_SOURCE, separate archived main and replay runs,
one core, 6 GiB heap, target under three minutes each, limit 1800 s.
Check cache pairs, records, hashes, game order, samples, side decision
counts, tactics and folds. Require identical aggregates and normalized
records, no raw data in reports, under 4 MiB each. Restart interrupted
passes in fresh exports. No July access or new engine work.
