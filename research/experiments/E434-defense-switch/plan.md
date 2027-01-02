# E434 · Can the defense rate improve individual decisions?

2027-01-02. D025 June fit only. [E433](../E433-july-defense/RESULT.md)
replicated an ordering signal. Now test whether it improves a
specific decision to lower an estimate without harming intermediate
players. Use the existing E432 definitions. Never use July game
data or predictions here.

## Data

Require verified E281 D001 D002 training permission. Reproduce the
E432 June controls and checksums, including E418's nested predictions,
E431 tactical counters and E432 response ordering. Keep all 10,000
general histories, the same folds, timing fallback, E414 rank R,
three-game E315 baseline B, E321 history H and exact pregame rating
for game three. Reuse E410 timing and E432 legal evidence if available
by verified hashes. No new searches or acquisition.

E432 counted opportunities only for players for whom H displays
below both B and at least one held rank. R can differ for inner
training. Generate E432 observations for the rest of the 4,241
general players with H displaying below B, regardless of outer R.
Use the same frozen E432 extractor on existing 20,000-node SF19
Lite observations. Require complete evidence on every inner and
outer switching opportunity. Never use outer rank to determine
whether an inner training example has a defense measure.

## Training and evaluation

Keep the E418 nested general-only training, held conversion, rank
forecasts, opportunities, objectives, scaling, penalty and threshold.
Verify every inner rank fit and prediction against the control.
Add inputs only to decision training and inference. Do not feed
any rating label, identity, future response, result or sample flag.
Verify that prediction requires neither target nor fold identity.
Compare three designs, scoring the existing protected objective.

* Original. Reproduce the existing E418 result.
* Exposure control. Append log(1 + opportunities), count of games
  with opportunities and an indicator for at least three opportunities
  in two or more games.
* Material, primary. Append the same three controls and the fraction
  of opportunities with no immediate mate or profitable capture
  after the played move. Supply zero for this fraction outside the
  supported group, identified by the preceding indicator. Never
  include engine loss in the response fraction.

Assess timed as primary and plain as descriptive. Keep both clocks
and nonclock features otherwise unchanged. Report raw and displayed
mean absolute error changes by E418 group versus B, R and original.
For the primary comparison also report changes versus exposure alone.
Use 5,000 fixed-mix paired player draws for displayed differences.
Reconcile every added and removed switch from the original, every
new and avoided further reduction of already low or equal R and
losses of at least 100. Do not pick a variant based on the results.

Call the primary useful for continued investigation only if it
retains half of H's positive gains in both beginner bands vs B on
both scales, preserves the original switch means in both intermediate
bands, reduces further cuts vs R and has a positive overall display
gain with positive lower limit vs both original and exposure control.
Report the stronger release checks separately. Preserve both
intermediate means vs R and B, preserve 1800–1999, under 2000 and all
players vs B, forbid further and rounded-tie cuts from B and R,
and require at least 100 players per band as in E428. No production
change. A failed gate does not authorize threshold tuning.

## Reproduction

~~~powershell
$d = 'research/experiments/E434-defense-switch'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision <registration-commit>
~~~

E434_CACHE and E434_EVENTS can supply relocated exact E410 and
E432 caches. Rerun from the frozen revision after interruption.
Two clean exports, one logical CPU and 6 GiB Node heap, estimated
3–8 minutes each. Pilot after 36 additional histories. Limit 45
minutes and 12 MiB output per export. Keep the derived caches
under ignored run storage.
