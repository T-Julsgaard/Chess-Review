# E342 · Browser cost of loading RMS Peers

2027-01-01 · [Plan and commands](plan.md) · [Chrome controls](chrome-results.json) · [Firefox controls](firefox-results.json)

**Both browsers met the provisional targets.** Each reproduced
the four expected displayed sides and the same deterministic
results on repeat. Ordinary selections requested zero developer
modules and zero reference files. The isolated developer adapter
can load the reference on demand. No changes were made to the
extension or any personal browser profile.

## Timing on this PC

Each cold value is a single first use of the developer path in a
fresh profile. It includes the dynamic module imports, reference
fetch, verification, decode and both scores after review setup.
The remaining columns show median / 95th percentile / maximum in
milliseconds, with 25 observations per case after three warmups.

| Browser | First use | Fresh instance, warm profile | Switch games | Same game |
|---|---:|---:|---:|---:|
| [Chrome main](chrome-main-cost.json) | 29.7 | 3.4 / 6.5 / 14.4 | 0.8 / 1.0 / 1.1 | 0.2 / 0.2 / 0.2 |
| [Chrome replay](chrome-replay-cost.json) | 17.1 | 3.4 / 8.0 / 9.1 | 0.9 / 1.2 / 2.2 | 0.2 / 0.4 / 1.6 |
| [Firefox main](firefox-main-cost.json) | 32 | 10 / 33 / 61 | 1 / 2 / 2 | 0 / 1 / 1 |
| [Firefox replay](firefox-replay-cost.json) | 44 | 9 / 33 / 36 | 1 / 5 / 5 | 0 / 1 / 1 |

A zero means the timer could not resolve the interval. The thresholds
were 100, 16 and 8 ms at the 95th percentile for the three warm cases.
Both browsers added 274,668 bytes compressed and 312,646 unpacked
to the minimal harness. This excludes future extension wiring.
There was no Stockfish worker in the benchmark. A fresh profile
does not flush the physical disk cache. Other research processes
were active on this PC. Timings exclude browser startup, paint,
game evaluation and any search. They do not predict review time
across the user population.

## Correctness and recovery

Eight inactive switches per ordinary page remained unloaded.
The separate developer document made 35 reference requests across
the full control sequence. Four ineligible states did not request
the file. The held-response case cancelled a request and rejected
its late completion. The corrupted response failed cleanly and the
explicit retry recovered. Raw and softened scores agreed exactly
with Node. The largest Chrome peer support difference was below
4 × 10⁻¹². Firefox matched all recorded numeric fields.

Run the four [serial exports](replay.ps1) at `e9b44b40`, one
logical CPU each. D001 D002 training preflight, E339 payload and
selection proofs, package content, receipts and deterministic
browser results matched. For each browser the retained stage files
are prefixed by browser and stage. See [Chrome main](chrome-main.json),
[Chrome replay](chrome-replay.json), [Firefox main](firefox-main.json)
and [Firefox replay](firefox-replay.json). The paired package,
observation and cost files have the corresponding suffixes.
Keep temporary profiles, archives and assets out of source control.

Next verify the same lazy boundary in a complete isolated review
flow, including interrupted loads during game changes. No claim
about rating accuracy follows from the cost comparison.
