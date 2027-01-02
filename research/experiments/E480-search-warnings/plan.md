# E480 · Did the analysis already warn about games we praised?

2027-01-02 · D025 June development only

[E479](../E479-supported-switch/RESULT.md) recovered beginner
performance flags but still praised games that ended in avoidable
mate. Test whether a warning available in one saved analysis could
suppress unsafe additions. Leave the extension and strength unchanged.

## Before measurement

Replay E479 completely. Authenticate the D025 fit and calibration
archives against E453, D025 manifests, source receipt, protocol hashes,
score digests, membership order and the matching E473 audit. At every
nonforced decision of every focal player starting below 1800, read
the first and last *raw* packed observations in mover perspective.
Verify legal best and played moves, chronological indices, counts,
player folds, game ratings, WDL and move quality against E453.
Recheck every immediate warning against the legal best and played
continuations. Never use outcome-substituted expected points to predict.

* Primary warning is played mate −1 and best not mate −1 on the
  same decision. Report when best still predicts a longer forced loss.
* Second warning is E302's WDL change from best at least 0.35 to
  played at most 0.10 on one decision. Test it together with the
  immediate warning and report its additional cost.
* For diagnosis also count a newly predicted forced loss of any
  length and a missed mate in one with the played line no longer
  predicting mate. These diagnostics cannot change either rule.

Use only a game's search scores for the two vetoes. Do not feed
actual replies, board audit, outcomes, tactical pair or other games
into the warning calculation. Separately compare the exact decisions
to E473 avoidable offers and actual mates, and use E294 to locate
realized losses in flagged games with such losses. Report same-move
warnings separately from unrelated warnings elsewhere. A material
sacrifice can be sound. Do not drop a whole game merely for missing
a finish that may still force mate.

## Decision criteria

Preserve E377 markers including abstentions. Evaluate the original
E477 whole-game additions and the E479 midpoint and balanced switches
for both rating methods. Count all additions and separately those in
the E477 severity disagreement subset. Preserve the 12 cleaner Peers
games at 800–999, and track the separate supplement. Split routed,
fallback and newly gained flags in the midpoint audit. Check original
E377 highs descriptively only. On the full corrected pairs, count
cleaner and worse games, all lost flags and paired changes. Keep
incomplete, exceptional and symmetric views and use E476 gates with
5,000 stratified player resamples and seed 480 onwards. Require no
remaining avoidable offers, unresolved missed mates, realized losses
or wrong exceptional flags. Also require no net decline vs the
unfiltered counterpart in each main intermediate band and no lost
cleaner flag in either main 800–999 disagreement sample. Require
agreement of the legal event and warning on the same move before
attributing a catch. All results are development proxies, without
an independent test or human verdict.

## Reproduction

Run ./research/experiments/E480-search-warnings/replay.ps1 -Revision
with frozen hash, E281_SOURCE, E479 ignored inputs and D025 June
fit and calibration games and SF19 scores. Require E479 replay,
matching receipts, records and output hashes in two independent
archives on one processor. Store the audited decisions and per-game
diagnostics without identifiers, moves or positions in a hash-bound
ignored cache for subsequent analysis. Limit 64 MiB compressed and
4 MiB per tracked JSON. One 6 GiB heap, pilot after 60 games, target
under 12 minutes per pass with a 3600 second limit. Restart interrupted
passes in fresh exports. No new searches or July access.
