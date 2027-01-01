# E392 · Own time allocation and predictability before a move

2027-01-01. Development diagnostic only. No rating changes, learner,
new engine searches, outreach, downloads or tests on new players.

[E349](../E349-time-evidence/RESULT.md) found some information in
overall pace. Alignment with realized mistakes added little. In
[E373](../E373-expected-choices/RESULT.md) the probability of choosing
the engine's recommendation helped distinguish decisions but had
little association with how different rating groups made mistakes.
Here ask a different question. When players could have a similar
visible reduction, do those already underestimated allocate relatively
more time to the moves that are harder to predict from the position?
The ranking is a behavioral hypothesis. It cannot establish intent,
the difficulty of a position, or that a clock caused an error.

## Guard, data and split

Use guarded D001 D002 training permission and the D025 June fit
cohort as in E388. Require pinned inputs, roster exclusion and
E383 baseline parity, E381 enrollment digests and E346 policy
training counts by half and stratum. Verify the ordered fit prefix
before dropping calibration rows by role. Include all 10,445 June
fit ordinals in the membership check. Study only the first game per
**general** player starting below 2000, with exact pregame rating y.
Keep targeted histories out of matching and effects. No later game
is a signal. Opponents and focal players cannot cross histories.

S is the published SF19 Moves only value, B is E315 direct, D rounds
and clips to the existing 50-point grid. Use y only to define groups
and evaluate the mechanism. Pair exactly on E346 half (low bit of
E346 order on the original June ordinal), base **and** increment, and
the two raw score bins floor(S / 100), floor(B / 100). Check that
both members would use only the opposite half's already fitted
1000–1799 choice policy. Never use a player's actual band to choose
a policy. E346's weights used both opponents and previous positions
only through each focal player's legal alternatives and choices in
training. No July or August evidence. E315 learned on D017 with prior
identity exclusions independently confirmed by E383.

## Support before extraction

1. **Risk**, primary. Among D(B) < D(S), the positive side is an
   already-low or tied raw or displayed S (S ≤ y or D(S) ≤ D(y)).
   The other side has strictly smaller absolute error on both scales
   with B, comparing both displayed estimates with the exact y.
   Give the first definition priority. Count ambiguous cases, harmful
   crossings, and errors worsened by at least 100 separately.
2. **Beginner contrasts**, required. Among all general games below
   2000, compare 1000–1399 separately with below 800 and 800–999.
   Give the intermediate player the positive side. Also report the
   corresponding two 1400–1799 comparisons and risk by positive
   player's starting band. These extra splits are descriptive.

Sum min(number positive, number other) within each exact matching
cell. This is the sharp maximum number of disjoint pairs, ignoring
timing and choice availability, since each cell is a complete
bipartite graph. Report single-constraint attrition in a fixed order
(half, time control, S bin, B bin). Require at least 100 risk pairs
and 50 in each required beginner contrast. **Stop immediately** with
the capacity report on any failure. Do not remove control variables,
pool targeted cases, change bins or inspect timing signals. No
registered model or score archive for the optional signal stage
is needed for this check. D025 game and E325 feature archives are
still verified, including their clock-containing game hashes.

If feasible, only players in cells with both sides represented in
at least one contrast need extraction. Apply the same gate again
after strict clock and decision availability and after recommendation
probabilities. No effect calculations without support. Do not reuse
a person within a contrast. Reuse across contrasts is descriptive.

## Timing, recommendation and negative control

Bind archived fixed 20,000-node SF19 Lite pairs to E325, the original
D025 inventory, signatures, full histories and legal decision masks.
Require E311 measures for every processed game to match exactly.
Verify E349 tag alignment from the same registered June frames,
including source, compressed, frame and record hashes. Use only a
simple positive integer base plus nonnegative integer increment and
complete clock tags in the actual main line. Accept E349's clock
conditions, always rejecting unsupported or malformed input. No
clock imputation. Each focal elapsed time is previous own post-move
clock plus the increment **once** minus current own post-move clock.
Omit the player's first turn, update the clock boundary on forced
turns, exclude forced turns from all calculations, and never read
opponent durations. Use unrestricted root evidence for eligibility,
never realized errors, response times from other players or game result.

Use focal nonforced decisions with pre-move reserve at least
max(10 seconds, base / 10) and best expected score strictly between
0.05 and 0.95. Split at zero-based ply 20. Require at least one pair
of decisions in the same phase. Compute overall pace for matching
as mean log(1 + elapsed) over all valid timed nonforced choices.
Compute E373's probability p of the unrestricted recommendation
among legal moves using E346's opposite-half middle policy alone.
Use no played move index, restricted score, future continuation or
clock to compute p. Exclude equal p (absolute difference ≤ 1e−12).
Within phase average +1 if the lower-p decision took longer, −1 if
shorter and 0 if times tie. Keep equal times in the denominator
even on coarse clocks. Average supported phases equally. A player
without a comparable pair is unsupported. Negative control rotates
elapsed times forward cyclically by one eligible choice within
each phase before forming the same comparisons. This preserves the
time and probability distributions. It cannot eliminate all trends.

Within a cell take pairs greedily by smallest absolute overall pace
difference, breaking ties by positive then other June ordinal.
With no caliper this attains the cell maximum. Verify exact split,
membership and unique players. Do not consult alignment scores for
pairing. Report mean pace gaps. Report positive-side wins, losses,
ties and concordance (half credit for ties), plus identical measures
for the rotation. Use 5,000 deterministic paired resamples of
disjoint player pairs within E346 half, seed 392. Report central
95% limits for concordance and for its paired difference from the
rotation. For each required contrast require ≥60% concordance,
lower limit >50% and lower limit of difference >0. Otherwise stop.
Support failure is unresolved. Even a pass is a mechanism screen
on exposed data, conditional on the fixed grouping, pairing and
overlapping fitted reference policies. It cannot prove a safe cut.

## Applicability and reproduction

[analysis.js](../../../analysis.js) parses optional mainline %clk
comments, preserves fractions in normal payload loading and supplies
PGN headers. [calibrated-review.js](../../../lib/calibrated-review.js)
can supply SF19 fixed-node evidence for Moves only and the automatic
Moves only fallback from an unsupported comparison. Only complete,
standard-start games on those SF19 routes, with at least ten choices
and supported tagged blitz time controls, could be studied this way.
The recorded-rating peer calculation is a different question. No
assumed control (including developer bot defaults), missing clocks,
untimed imports, isolated FEN, unsupported variants, estimates from
SF18 or saved summaries with no trusted original PGN qualify. Current
clock parsing alone does not establish exact tag alignment. Future
integration would have to verify it. Lichess rounding, latency
compensation, premoves, similar-rated opponents and residual skill
differences remain confounds. No extrapolation to other sites.

Freeze before the guarded study, then from the repository root run

```powershell
$study = 'research/experiments/E392-time-allocation'
node --test --test-concurrency=1 "$study/allocation.test.mjs"
& "$study/replay.ps1" -Revision (git rev-parse HEAD)
```

Two sequential independent exports, one logical CPU and 6 GiB Node
heap. Preflight and retain a training receipt for each export.
Allow 1–3 minutes for admission and support. If open, require the
original local E325 June frames. Load the E346 model and D025
fit-node archive only from the frozen Git revision after support
permits them. No acquisition fallback. Plan 5–15 more minutes per
pass. Pilot 36 games per expensive step, refuse scaling above a
45-minute projection, require elapsed time below 45 minutes and
aggregate evidence below 8 MiB per pass. Check identical scientific
records and receipt and result hashes. Retain no individual moves,
times, signal values or assignments.
