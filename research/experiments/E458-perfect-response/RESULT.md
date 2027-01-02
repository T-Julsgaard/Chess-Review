# E458 · A one-point change can switch the entire rating method

2027-01-02 · [Plan](plan.md) · [Results and controls](train-results.json)
· Synthetic E391 lines with June references · Close comparison unresolved

**The current SF19 Peers path switches to Moves only between 3021
and 3022.** On the same 24 first-choice lines the display went from
3650 to a median 3000 (2650–3050). Each fell by 600–1000 points.
This is the supported-to-unsupported transition in the current SF19
reference with complete move evidence. It does not show that the
reported bot game took this path. No extension changes.

## Same moves, different account

Each synthetic prefix has 20 nonforced player decisions, all first
choices by SF19 Lite at 20,000 nodes. The next columns compare the
display against a version with just the final decision changed. All
19 selected serious mistakes were confirmed by both engines on both
scales at 20,000 and 160,000 nodes. Five prefixes lacked this arm.
Each paired drop uses only its own original. Positive means the
display fell. Account numbers are simulated. No rating is ground truth.

| Recorded | Current perfect | RMS and learned perfect | Current median drop | RMS drop | Learned drop |
|---|---:|---:|---:|---:|---:|
| 600 | 1700 | 1350 | 800 | 400 | 600 |
| 900 | 2100 | 1750 | 900 | 500 | 700 |
| 1200 | 2450 | 2100 | 950 | 550 | 750 |
| 1500 | 2700 | 2450 | 950 | 650 | 850 |
| 1800 | 3050 | 2750 | 1050 | 650 | 850 |
| 1950 | 3200 | 2850 | 1050 | 650 | 800 |
| 2200 | 3400 | 3050 | 1000 | 650 | 800 |
| 2500 | 3600 | 3250 | 950 | 550 | 750 |
| 3200 | 3000 median, Moves only | 3700 extrapolated | 400 | 350 | 550 |
| Missing | 3000 median, Moves only | Unsupported | 400 | — | — |

At 3200, the current Peers pool has only 7.56 effective game sides,
below the required 20. The routed median with a severe miss is 2600
(2250–2700). No perfect line displayed 2600 or exactly matched its
recorded rating on these headers. Neither claim generalizes to every
game. The fallback is also used without an account.

The June reference alone has 157.38 effective sides at 3200. E340
and E391 required support from other pools as well. This study
separates them and therefore obtains a number for June. The number
does not establish validity. The [reference](../E340-peer-perfect/RESULT.md)
samples players starting below 2500. A large effective count can
come from many distant comparisons. The June check passed even at
4000 on this grid. **Do not present the extrapolated 3700 as a
validated performance estimate.**

## Separate evidence of performance and strength

| Account-free output | Original median | Severe median | Fell / tied / rose after miss |
|---|---:|---:|---:|
| Current SF19 Moves only | 3000 | 2600 | 19 / 0 / 0 |
| Direct strength | 2000 | 2000 | 4 / 10 / 5 |
| RMS percentile | 100 | 95 | 19 / 0 / 0 |
| Learned percentile | 100 | 73 | 19 / 0 / 0 |

Original medians use all 24 prefixes. The severe medians and paired
directions use 19. RMS and learned quality reach 100 on every perfect
line. A rounded 100th percentile is different. In each curve, 150
of 30,000 June reference games displayed that percentile despite
quality below 100. Show move agreement separately if ever promoted.
The same game can move 2350 displayed points between the lowest and
highest research headers. Perfect play does not identify a human Elo.

## Close controls and verification

All severe response checks pass on both performance paths at the six
sub-2000 headers. Ten SF18-selected alternatives were initially
close. Only three met the same criteria in SF19 and two stayed close
at the deeper settings. In the three common near-versus-severe
comparisons the performance percentiles and both research Peers at
1500 preferred the near alternative every time. Neither percentile
separated those three near choices from perfect. The required six
common comparisons are missing. No claim about fine discrimination.

Freeze `a650f701c9e56ef87f8b2c90549ff128b98fd4a0`, ignored run
`d9b7a40f27b14207931ad908b4163615`. [Main](train.json) and
[replay](train-replay.json) took 86.703 and 87.551 seconds on one
logical processor. [Receipt](train-receipt.json), normalized records,
results and inherited E391 and E452–454 hashes matched. Four tracked
JSON files total 411,435 bytes. No new searches or protocol changes.

Next check local reference coverage at both ends of the rating range,
including how far the weighted comparison group drifts from beginners'
own ratings. Preserve the separate need for additional close controls.
