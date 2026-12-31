# Exceptional decisions and symmetric rating compression

2026-12-31 · Exploratory, synthetic controls only · No production changes

## Protocol recorded before engine measurement

Use [the standalone runner](../../../scripts/bench/engine-exceptional.mjs) from the repository root.

```sh
node scripts/bench/engine-exceptional.mjs --prove-only
node scripts/bench/engine-exceptional.mjs
```

Append `--detail` to the second command to print each search score and WDL. The proof-only path checks the exercises and reports an artificial percentile grid. The script reads no game records, fitted parameters or tablebases.

Each set contains 16 independently scored decisions with a fixed two-ply legal history from a composed start position. The diagrams were composed using edge-king geometry and filtered using legal chess moves before either engine was run. Variations of the same motif are deliberately related. The proof code uses chess.js legal moves independently of Stockfish. It verifies every response required by each proof. The first FEN starts the exercise, with no assumed earlier repetition or castling rights. We do not claim these starts were reached in actual games.

| Set | Selected solution | Selected error |
| --- | --- | --- |
| fork | Knight check guarantees a queen capture leaving insufficient material after every legal reply | Another knight move allows mate in one |
| minor | Unique quiet first move forcing mate in two against king and knight | Knight can take the queen and draw |
| mate2 | Unique quiet first move forcing mate in two against a bare king | King can take the queen and draw |
| mate3 | Unique quiet first move forcing mate in three against a bare king | King can take the queen and draw |

The mate2 set includes 16 slower alternatives independently proved to force mate in three. A different winning move deserves full outcome credit. The fork proof establishes at least a draw, with no requirement that it be the only saving move.

Compare the repository-pinned single-thread Lite builds at SF19 20,000 nodes with 32 MiB hash and SF18 depth 16 with 16 MiB hash. Use full skill, WDL, one process per build, fresh hash for every search and a 10-second search timeout. Replay both lead-in plies before each root. Re-search a mismatched exact principal variation restricted to the returned move. Score each non-top tested choice using its own root-restricted search. Fail the run on protocol errors. Count exact move matches separately from penalties on sound moves and the absence of a penalty on proven errors.

Use the maintained `engineExpectedPoints` and `ratingGameQuality` definitions. Top moves incur zero loss. Other losses are the nonnegative difference in expected points. Use integer half-per-mille units for ties. Count roots below .05 expected points to check whether the low-chance taper would be active. This does not evaluate an E313 fit or displayed accuracy.

For each set, enumerate all 65,536 answer patterns across its 16 binary choices. Give each pattern equal weight. Rank quality by midrank with the public contextual formula's half-observation smoothing. This is an artificial coin-flip comparison, unrelated to how often people find the answers. Compare all 524,288 changes of one error to its solution per set. Count ties and reversals in raw quality and in both displays at account 1500. For a profile with k correct, the first k exercises use their solutions. Profiles are examples, not disjoint samples.

Independently sweep integer percentiles 1 through 99 at accounts 900, 1500 and 2250. Convert p to a deviation of 400 log10(p / (1 − p)). Compare that deviation to [E313's smaller swing](../../../research/experiments/E313-narrow-peers/RESULT.md) retaining the first 50 points and half of any excess in either direction. Clamp to 0–5000 and round to 50. Only this last display transformation changes. The script checks the uncompressed formula against the maintained contextual function on artificial equal-weight peers.

## Follow-up chosen after the first run

The equal-weight patterns produced no ties after compression when fixing one error. Check how much that depends on the artificial comparison group. Keep exactly the same choices and engine signals. In one additional scenario assign equal total weight to each possible count correct, distributing that weight equally within each count. In a second give each exercise an independent 7/8 chance of success. Recompute the weighted midrank and the effective support, 1 divided by the sum of squared normalized weights. Count corrections unchanged after rounding, including corrections ending at or above the 90th percentile. These are counts of distinct comparisons, not probability-weighted rates. No scenario estimates the actual distribution of human performance.

## Findings

**A proven improvement can disappear from the compressed display.** In the SF19 knight exercises, correcting the fifteenth decision changed a line allowing immediate mate to a forced saving exchange. With equal weight per possible answer count, the first 14 correct answers gave quality 93.672 and the first 15 gave 96.831. Their artificial ranks rose from 85.01% to 90.33%. At account 1500 the ordinary rounded display rose from 1800 to 1900. Both compressed values were **1700**.

That example depends on the artificial reference distribution. It shows a mechanism and gives a reproducible test case. It cannot say how often the extension would encounter it or which rating a person deserves.

### Engine checks

| Set | SF19 chose the selected move | SF18 chose the selected move |
| --- | ---: | ---: |
| Knight saves | 16/16 | 16/16 |
| Mate in two against a knight | 16/16 | 13/16 |
| Mate in two against a bare king | 16/16 | 16/16 |
| Mate in three against a bare king | 15/16 | 13/16 |
| Total | 63/64 | 58/64 |

All disagreements occurred where a slower win may exist. The proofs establish the shortest forcing move and do not resolve every different engine suggestion. A different first choice is insufficient evidence of an outcome error.

* Both builds gave zero penalty on 64/64 designated solutions and on 16/16 additional slower forced wins. Both penalized all 64 errors. SF19 losses on errors ranged from .500 to .513 expected points, SF18 from .4995 to .5045. No best move fell below .05 expected points. This exercise isolates the display transformation from low-chance weighting.
* Repeated paired runs reproduced all recorded moves, scores and WDL values exactly. There were no protocol failures or principal variation recoveries. These small, deliberately selected endings do not measure general engine strength.
* Raw quality increased on every correction. No display reversed a correction. The rounded display sometimes stayed unchanged. The unrounded compression is strictly increasing, so the ties depend on rounding or clipping.

### How much the reference distribution matters

Each row counts the same 2,097,152 one-error corrections across four sets. Each comparison appears once regardless of the weight of the answer pattern. The last two columns count corrections whose **ending** percentile is at least 90%, including those starting above that threshold. Pairs give ordinary and compressed display counts respectively.

| Build | Reference | Effective support | Display ties, ordinary / smaller | Ending ≥90th | Ties there, ordinary / smaller |
| --- | --- | ---: | ---: | ---: | ---: |
| SF19 | Equal patterns | 65,536 | 45 / 0 | 301,874 | 0 / 0 |
| SF19 | Equal counts | 134.59 | 311,820 / 810,112 | 679 | 0 / 69 |
| SF19 | 7/8 success | 51.92 | 1,463,236 / 1,308,130 | 64 | 0 / 0 |
| SF18 | Equal patterns | 65,536 | 52 / 0 | 304,943 | 0 / 0 |
| SF18 | Equal counts | 134.59 | 309,912 / 813,812 | 694 | 0 / 65 |
| SF18 | 7/8 success | 51.92 | 1,462,606 / 1,305,796 | 64 | 0 / 0 |

Compression can reduce ties if it moves extreme values off a display boundary or changes which rounding threshold an improvement crosses. The large counts come from recombinations of just 64 decisions. They are dependent and do not establish population rates or statistical significance.

Even a perfect 16/16 scored at the 99.998th, 96.712th or 93.263rd percentile depending on the artificial comparison group. At account 1500 the corresponding ordinary displays were 3450, 2100 and 1950. Smaller gave 2500, 1800 and 1750. None of those figures estimates a person's playing strength.

### Display-only check

All three account levels produced 29 distinct ordinary and 17 distinct smaller values over 99 integer percentiles. At 1500 the 92nd and 94th percentiles showed 1900 and 2000 ordinarily. Both gave 1750 after compression. At the 95th percentile the change was 2000 to 1800, and at the 99th it was 2300 to 1900.

### Recommendation

Test **game performance** separately from an account-based estimate. Show observable evidence such as a saving tactic found or a missed forced win, with a verified alternative line. Preserve full outcome credit for slower wins. Consider a peer band only with calibrated support and uncertainty. A high rank on a handful of exercises does not establish stable strength. A percentile by itself is also fragile when the peer mix changes.

Before rollout, compare both gains and losses on independent games and blind judgments. Count improvements that cross into the top performance band but leave the rounded number unchanged. Also count exceptionally poor performances hidden at the bottom, and break results down by starting rating, support, decision count and opportunity difficulty. These controls supply a regression test for recognition and rounding. They cannot resolve production calibration, performance against a human-population baseline or the full strength of either build.
