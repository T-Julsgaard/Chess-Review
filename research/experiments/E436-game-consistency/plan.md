# E436 · Can three individual games distinguish risky rank reductions?

2027-01-02 · Register before observation. Development diagnostic only.
[E435](../E435-veto-budget/RESULT.md) found that cancelling all final
switches leaves a large risk against B. Investigate the earlier rank
estimate R directly, primary timed and secondary plain.

## Population and definitions

Recreate E415 under its original hashes and verify the E325 direct
forecasts, ordering and exact mean B against the E415 training proof.
Use only the 10,000 general June D025 out-of-fold histories. Slice
the archive to fit before unpacking. No July, calibration observations,
new fits, downloads, engine work or production changes. The common
target y is the unrounded rating before game three. It is an imperfect
proxy for strength, never a feature of an executable rule. Use the
E415 six bands, raw points and nearest-50 displays D separately.
Below 800 remains short of the 100-player minimum.

## Agreement and possible vetoes

For each further reduction from B at or below y, count how many of
the three single-game forecasts are at or below that same target on
the given scale. These are repeated estimates against a common anchor,
not independent observations or errors against three separate ratings.

For each of three possible held-out games, average the other two raw
forecasts. Count pairs strictly above R, rounding each pair mean and R
once for display. Reverse a cut to B if that count reaches k, for
k = 0, 1, 2, 3, 4. Endpoints reverse every cut or none. Record losses
of beneficial cuts, net mean gains against B and R and residual unsafe
cuts (including displayed ties to D(y)). Different raw and display
decisions are scale-specific diagnostics. No rule advances unless both
beginner groups keep half the mean improvement of H over B, intermediate
groups lose nothing against either reference, individual safety and
support hold on both scales. No cutoff selection or deployment.

## Necessary limits for a different score

Allow a common real-valued predictor using the four raw scores B, H,
plain and timed rank. Compare adding the three individual forecasts
sorted or in chronological order. Protect both B and the corresponding
rank R at every history z. For each reference v require at least v
when v <= y, and at least D(v) - 25 when D(v) <= y or D(v) = D(y).
Take the largest of these floors and zero. This uses the half-up
display rule and honors the two triggers independently.

For each beginner x, maximize floor(z) minus L times distance over
all 10,000 witnesses z. For unrestricted direction use maximum absolute
coordinate difference. For coordinatewise nondecreasing scores use
maximum positive excess of z over x, including zero. The latter follows
by evaluating at the coordinatewise maximum of x and z. Test L of
1, 2, 4, 8 and unlimited (zero distance constraints only). Allow
1e-8 extra slack at positive distances. L limits the output change per
point of maximum input change. It is a sensitivity assumption, not a
claim that the learned models have this property.

Allow the closest score to y above each bound independently, then
round that score for the visible result. Report mean improvement over
B and compare to the E415 half-gain requirements on both scales.
A shortfall on either rules out that class on this panel under these
constraints. Passing this optimistic ceiling proves no achievable
performance. It ignores joint consistency of the individually optimal
answers, intermediate mean error, support and generalization. Check
nesting across slopes, directions and added inputs. If even sorted
forecasts are insufficient under monotonicity, favor new evidence
over new blends. If ordering helps, separate chronological stability
from overall level before a fit.

## Verification

Run `./research/experiments/E436-game-consistency/replay.ps1 -Revision <full freeze hash>`
from the repository root with the E281 verified source and E415 held
cache as in the runner (E281_SOURCE and E436_CACHE override locations).
Two independent frozen exports run tests and recreate the original
admission, records and aggregate results. One logical CPU, 6 GiB JS
heap, 900 s and under 4 MiB of JSON per analysis. Compare hashes and
normalized run records. Stop on mismatch. Keep per-history data local.

### Runner amendment · 2027-01-02

The first export at `363abc59` stopped before opening the E415 cache.
The code fingerprint list still named stages.mjs from E424. Correct
the name to limits.mjs, require a check of the named files and repeat
both exports. No change to endpoints, algorithms or population.
