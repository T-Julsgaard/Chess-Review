# E484 · A same-move warning keeps the beginner gains but misses a severe drop

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June

**Keep this as a research candidate only.** Requiring both an
avoidable exposure and a score drop preserved all 12 targeted
800–999 Peers flags. It caught four of five substantial drops in
Peers and one of two in Moves only. The shared miss was severe at
1400–1799. A numerical rating never changes in this experiment.

## One analysis, three possible policies

Start from the added highs after the [immediate mate warning](../E480-search-warnings/RESULT.md).
The original E377 decisions stay fixed. For each focal move, check
whether a legal alternative avoided a clean capture of at least
three net material units. Also check for a loss of at least 0.10
expected points on both the WDL and fixed curve from the original
20k-node search. Require both at the same move, or use either
criterion alone as a control. The warning sees no later move.
Only the audit uses the actual reply and [500k-node comparisons](../E483-deeper-material/RESULT.md).

| Rule on main samples | Added highs kept | Cleaner / worse flagged | Pairs improved / worsened vs start | Games with adverse event | Games with realized loss |
|---|---:|---:|---:|---:|---:|
| Peers start | 1,157 | 309 / 61 | — | 252 | 66 |
| Peers both | 1,150 | 309 / 58 | 3 / 0 | 245 | 60 |
| Peers exposure | 1,045 | 307 / 35 | 26 / 2 | 140 | 0 |
| Peers score | 397 | 103 / 23 | 36 / 204 | 71 | 18 |
| Moves only start | 868 | 219 / 44 | — | 184 | 35 |
| Moves only both | 865 | 219 / 43 | 1 / 0 | 181 | 33 |
| Moves only exposure | 793 | 219 / 29 | 15 / 0 | 109 | 0 |
| Moves only score | 350 | 88 / 19 | 23 / 129 | 60 | 11 |

All 5,118 main comparisons remain. Each pairs two games by the
same player. An improvement removes praise from the game ranked
worse by the tactical proxy, without removing it from the cleaner
game. The proxy itself penalizes exposures. This overlap favors
the exposure control and prevents interpreting its results as
independent validation. Losing a flag on a top engine choice is
a real concern even if the proxy rewards it.

## Where the warnings fired

Across the two main samples and the separate supplement, 7,114
eligible games contained 200,064 focal decisions. There were 1,987
avoidable exposures. Opponents realized 1,151 of them. Of 216
joint warnings, 209 were outside Peers additions and 213 outside
Moves only additions. The methods overlap. Do not sum their counts.

| Audit on flagged events, including supplement | Peers | Moves only |
|---|---:|---:|
| Realized losses checked at 500k nodes | 72 | 37 |
| Both engines confirm a substantial drop | 5 | 2 |
| Joint warning on that move | 4 | 1 |
| Of those, severe drops caught / present | 1 / 2 | 0 / 1 |
| Joint warnings on other realized losses | 0 / 67 | 0 / 35 |
| Joint warnings with no realized loss on that move | 3 | 2 |

Seven Peers games lost their flag. In two, the material loss was on
a different move. In one, there was no realized loss anywhere. In
Moves only, those counts were three, one and one respectively.
The outcomes of these unpunished exposures at 500k are unknown.
No zero false-positive claim is warranted. Exposure alone warned
on all 67 and 35 unconfirmed realized losses respectively. Score
alone found exactly the same confirmed events as the joint rule.

## Who was affected

Neither main beginner band lost a flag to the joint rule. The
targeted Peers cleaner flags stayed at 8 fit and 4 calibration
in the 800–999 disagreement subset. Exposure alone kept 11 and
score alone kept one. The joint rule also retained all five
corresponding Moves only flags. The supplement kept all 51 added
Peers highs and 17 Moves only highs.

All joint removals came from intermediate fit games. At 1000–1399
the change in the cleaner-minus-worse flag rate was +0.115 percentage
points for Peers and +0.058 for Moves only. At 1400–1799 it was
+0.050 and zero. All 5,000-draw stratified player bootstrap intervals
included zero. No calibration pair changed. On the 955 exceptional
main pairs, worse-game flags stayed at nine and seven respectively.
The E476 safety check still counts 17 and 11 games with unproved
misses under the original short proof, even though
[E482](../E482-longer-mates/RESULT.md) subsequently resolved many.
Both methods fail the direction, safety and full-detection criteria.
Moves only also misses the lower-band confidence requirement.
The earlier mate filter's separate intermediate cost remains.

## Replay and next step

Freeze `b2a4b0223a894fa759188ce911e44f9fac0120ca`, ignored run
`85d7a190ce0947dfacab6daf3b9a858a`. [Main](train.json) and
[replay](train-replay.json) took 113.776 and 123.709 seconds on one
processor. The [receipt](train-receipt.json), normalized records,
aggregates and compressed 10,547-byte masks matched. Both reproduced
E474, E480, E481 and E483 and bound deeper searches to the exact
history and restriction. Four tracked JSON files total 553,678
bytes. All 652 tests and source and engine checks passed. No new
searches, July data, production changes or protocol deviations.

Next examine unpunished exposures in added highs, including those
without a warning, with the same deeper comparison. Separately
check which errors persist on the exceptional pairs. Keep the
threshold fixed and distinguish a serious error on a particular
move from a judgment about the whole performance.
