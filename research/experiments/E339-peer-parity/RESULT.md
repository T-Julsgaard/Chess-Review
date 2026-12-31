# E339 · Compact Peers matched the full frozen calculation

2026-12-31 · [Plan](plan.md) · [Results](results.json) · [Main](main.json) · [Replay](replay.json) · [Timing](cost.json) · [Repeat](cost-replay.json)

**Pass for an isolated browser test.** Both exports reproduced the
same availability and numerical results. This establishes that the
[E337 reader](../E337-peer-runtime/RESULT.md) can reproduce the
June RMS calculation with a compact binary reference. It does not
establish whether users will prefer the score or how quickly a
browser will open the file. No reference was added to the extension.

## Numerical behavior

The reference retains all 30,000 ratings and exact Float64 quality
values in order. All 5,000 earlier-model support bits agreed.
Testing one controlled input at every integer rating from 1 to 5,000
produced 2,849 available and 2,151 unsupported comparisons, with
no mismatch. These counts describe the input grid, not the share of
people who would receive an estimate. Support requires 20 effective
sides in each contributing pool. Passing a numeric threshold cannot
validate extrapolation to ratings beyond the training population.

The replay also covered 216 edge queries, of which 180 were supported,
including 45 fitted ties. The code used 57 full public parity checks,
72 controls with 42 abstentions, and four projected sides from composed
reviews. Reference digest, available results and abstentions matched.
No game panels or test results were used to build the compact file.

## Storage and CPU

The encoded file needs 300,649 bytes, including a 24-byte header and
625 bytes of earlier-pool support. With raw DEFLATE at level nine it
took 267,965 bytes. The two-column JSON comparison needs 751,082
bytes, or 334,414 using the same compressor. Neither measurement is
an installed extension size. Packing is offline work (1.21 and 1.27
seconds here).

| Two-player operation | Median ms main / replay | 95th percentile ms main / replay | Target p95 ms |
|---|---:|---:|---:|
| First use, including in-memory stream and verification | 1.56 / 1.55 | 2.60 / 2.78 | <100 |
| Alternate completed games on a loaded reference | 0.82 / 0.82 | 0.92 / 0.94 | <16 |
| Redisplay the same view | 0.12 / 0.12 | 0.13 / 0.13 | <8 |

One logical CPU, three warmups excluded, 25 retained samples per
operation per run. Both passed. Timings exclude storage reads,
browser rendering, search and real review construction. The host
also had independent research running. No conclusion about timing
on users' computers follows.

## Reproduction

Use the [PowerShell commands](plan.md#commands-after-registration)
with full revision `f8b450575c1e4ec493186935bbc8bbc3c02d74f6`.
Each stage passed D001 D002 training preflight, 19 synthetic checks,
the role and source guards, and the 40-rating pilot. The deterministic
artifacts and input bindings matched byte for byte. Calculation times
were 22.4 and 23.2 seconds. Keep the projections opt-in and separate
from ordinary calibration in any later browser prototype.
