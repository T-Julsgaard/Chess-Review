# E439 · Can gradual beginner protection preserve useful low flags?

2027-01-02. Freeze before measurement. June development only. Return
to the recorded-rating performance comparison after [E438](../E438-opening-evidence/RESULT.md).
[E381](../E381-peer-tails/RESULT.md) grouped results by rating.
Its June calibration retained 76.06% of the earlier useful low flags.
We want to protect beginners without losing useful feedback for
intermediate players. No threshold fitting, rating changes or UI work.

## Data and comparisons

Require E281 D001 D002 training permission, D017 and D025 registration,
artifact hashes and games and accounts disjoint across the reference
and calibration roles. Verify both E371 reference copies against the
locked record and both E381 June peer caches against their registered
compressed and uncompressed hashes. Recheck all June fit memberships,
including the general 10,000-player reference, without rerunning the
fit searches. Replay D025 June calibration, 2,317 players and 6,951
games. Check every move, sparse score pair and repeated search key
and reproduce E377 and E381 June controls and observation digests.
No D026, new downloads or engine work. This is a previously examined
panel. Do not select or tune a July rule from its test results.

Use E377's independent tactical contrast within each player. On the
pair with largest adverse-decision rate gap of at least .05, call a
low on the cleaner game a disagreement and a low on the other game
useful. Also report the E377 exceptional subset. Missing evidence
does not remove a pair. This reference cannot establish human
judgment, quality of every move or long-term strength.

## Proposed low-only rule

Start with E377 (D017 general reference). Preserve every high,
neutral and unsupported outcome. For existing lows only, compute
the E381 June beginner percentile for the same nonnegative mean
loss on each of the two E371 scales. Weight it by one through a
pregame rating of 1000, linearly falling to zero at 1400. Give
the remaining weight to the original E377 percentile. Use the same
beginner distribution throughout the transition to avoid a jump at
1000. Require both resulting percentiles at or below .10 to keep
the low, else return neutral. Use the original raw percentiles and
1e-12 tolerance. Repeat integer-percentile calculations only for
inherited consistency checks. No change in support. A player's
observed rating can vary across the games. Group for reporting by
first pregame rating, as in E381.

Report every low-flag overlap in bit order E377, broad June reference,
rating-group June reference, proposed transition. Verify all marginals.
Keep individual and design-weighted counts separate. A control
selects exactly the same number of lows as the proposal among all
three games within each initial rating band. Rank original lows by
their larger E377 percentile ascending, sharing boundary ties within
1e-12 equally. This retrospective comparison has no tactical labels
in selection and is not a deployable cutoff. Check whether reducing
volume alone explains the change on the same pairs.

## Decision and uncertainty

Require E381 June feasibility with unchanged E377 highs. Also require
at least 40 original useful lows below 2000 and ≥90% retained by
design weight. In both beginner bands require fewer cleaner lows
than E377 and no more than E381. Against the equal-volume control
require no more cleaner lows and no fewer useful lows in each.
In each intermediate band allow no reduction in net or increase
in repeated lows vs E377. Net is half the sum of cleaner-high minus
other-high and other-low minus cleaner-low, per selected pair. Use
E377 and E381's 5,000 paired whole-player draws and June strata
for net, retention and repeated flag differences. Suppress limits
for insufficient or degenerate draws as before. A screen pass allows
further research only. Below 40 pairs withhold a safety conclusion.
No decision on player strength, no approval for production.

## Verification

Run `./research/experiments/E439-peer-transition/replay.ps1 -Revision <full freeze hash>`
from the root with E281_SOURCE pointing to the verified preflight
checkout. E371 reference run `317c7ab5f12b416587772f75628d82d1`
and E381 June run `286385869b9c4a0ca0286abb93e8039d` must be available.
Two clean sequential exports, one logical CPU and 6 GiB heap each.
Require synthetic checks, exact inherited evidence and matching
receipts, result hashes, deidentified local cache and normalized
records. Stop on mismatch or over 900 seconds or 8 MiB for cache
and results per run. Retain player-level evidence in ignored
storage only. The cache allows further comparisons without replaying
the chess calculations.

### Export correction · 2027-01-02

The first run at `f7cbe8da` stopped during inherited source checks.
Its blanket file-name exclusion omitted the D011 test-scores.json
inventory required by a historical fingerprint. Restore E381's
historical metadata scope while still excluding E377 and E381 test
records, E335 and D026 entirely, and every compressed file outside
the five-item allowlist. No test games or candidate results added.
Repeat both exports without changing the model or comparisons.
