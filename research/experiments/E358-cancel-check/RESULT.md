# E358 · Cancelling an optional deeper check in Chrome

2027-01-01 · [Plan and reproduction](plan.md) · [Verified timing summary](results.json)

**The dedicated worker yielded to replacement reviews in both
synthetic profiles.** A stop request with 50 ms grace finished
early in 16 of 16 live checks, eight in each search leg. No
forced recovery was needed in that condition. All 16 deliberately
forced restarts also delivered the correct replacement. Dropping
a late completion kept the newer review intact in all eight trials.

Use generation checks at each continuation and at publication in
any later prototype. Invalidate the old job first, then request a
stop. Only reuse the worker after it settles. If it fails to settle,
terminate and replace the exclusive worker. Never publish a partial
return. Shared workers, other browsers, saved reviews and extension
lifecycle behavior remain unverified.

## Timings on one logical CPU

The completed 20k review was available before optional work.
A completed additional 200k pass took a median 242 ms for a top
move and 492 ms with a restricted second search. One of the latter
took 999 ms. Values below start at cancellation. The last two
columns include completing and publishing a new 20k position
review. Each row has eight observations in milliseconds.

| Condition | Leg | Median to settle | Median to replacement | Slowest replacement |
|---|---|---:|---:|---:|
| 50 ms grace | Best | 37.65 | 106.95 | 118.0 |
| 50 ms grace | Played | 30.35 | 99.00 | 180.5 |
| 1 s grace probe | Best | 39.35 | 108.85 | 113.4 |
| 1 s grace probe | Played | 32.30 | 101.75 | 119.4 |
| Immediate termination | Best | 0.10 | 289.10 | 639.7 |
| Immediate termination | Played | 0.15 | 276.30 | 287.9 |
| Completed result withheld | After both | 0 | 71.90 | 81.9 |

All 32 grace trials reported less than 90% of the requested nodes
at settlement. A stop acknowledgement alone cannot establish
the number of saved CPU cycles. Initial and replacement worker
handshakes took a median 142.5 ms. No timing flags fired. Other
one-CPU studies ran concurrently. These observations cannot establish
a latency guarantee or the cost on a typical user's PC.

## Verification

Two isolated headless Chrome 159 profiles at `d639702f` completed
36 trials each, including eight uninterrupted controls per profile.
All 18 worker lifecycles closed. Offline replay verified source,
schedule, synthetic position results, events and lifecycle digests.
Local traces remain in ignored `research/runs/E358/run-iW76e8` and
`research/runs/E358/run-IYz4JB`. No personal browser profile or
ordinary extension code changed.
