# E302 · How often does the estimate rise without a recovery?

2026-12-30. Follow [E301](../E301-short-reviews/RESULT.md) on real
games. No new searches or tuning. Local main after ec72aa69.
Reopen [D017 development](../../datasets/D017-longer-history/README.md)
through E298's guarded first-three panel. Reuse the exact paired
20,000-node observations and the published prediction functions.
No D018. Exclude all other games. Separate general and enriched
groups, show every starting band. 6,645 focal games from 2,215
players below 2500. Descriptive only. Repeated games within players
are dependent. Check outcomes only after computing the warning.

## Measurements

1. Count decisions where even the best move had exactly zero
   expected points per engine. Count games with at least one,
   and games ending in at least three consecutive such nonforced
   decisions. Count separately cases with an E294 drop (best at
   least .35 and played at most .10), and how often the focal
   side later had at least .25. Report won and drawn games.
2. A conservative candidate explanation applies only to a suffix
   of at least three zero-opportunity decisions immediately after
   a drop. Require this to cover at least a quarter of the player's
   nonforced decisions. Do not silently include recoveries or use
   outcome. Count cases where both builds agree. As a sensitivity
   analysis, allow up to .10 for the suffix rather than exactly
   zero. This weaker rule cannot claim no further loss was possible.
3. Decompose the suffix effect for every exact final run of at
   least three and for the conservative subset. Compare final
   displayed rating against the same formula applied up to the
   last nonzero decision. Count increases, changes of at least
   100 in either direction, crossing from at or below rounded
   account to above, final at or above account, and the number
   with fewer than ten decisions left. Do not compute a Moves
   only change without ten before and after. Report such games
   as missing evidence, not zero change. SF19 contextual and
   both Moves only models. SF18 context requires different
   primary searches and cannot be inferred. Prefix scores are
   diagnostic, never replacements. Show sensitivity to excluding
   short prefixes for contextual comparisons.
4. Verify the individual tail loss is zero for every exact row,
   prefix and final quality satisfy the arithmetic identity, and
   eligibility and predictions follow the public models. Verify
   artifacts and replay from a clean export. No player-facing
   warning is approved by frequency alone. Report any divergent
   engines and any games won or drawn despite a flagged ending.
   No production changes or new rating deductions.
