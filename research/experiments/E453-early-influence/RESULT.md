# E453 · A single early mistake explains few lost rankings

2027-01-02 · [Plan](plan.md) · [Results by stratum](train-results.json)
· D025 June development · Do not change ratings for a recovery

The calibration and general fit screens for players rated 800–999
both missed the positive change requirement. The limited rule
increased just 15 of 29,385 displays and restored no strict win.
It passed the intermediate protection checks with almost no exposure.
The same-player check for strong continuations was **unavailable**.
No one had both kinds of complete window.

## Where the losses arise

Descriptive totals pool separate samples including extra beginners.
E324 selects one contrast per eligible player independently of the
models. A strict win gives the cleaner game the higher display.
A loss of a strict win includes ties and reversals. These are tactical
proxies, not an absolute judgment of each game.

| Early loss on | Pairs | Peers wins gained / lost | Moves only wins gained / lost | Both lost | RMS agreement | Full early credit |
|---|---:|---:|---:|---:|---:|---:|
| Neither | 3,634 | 555 / 425 | 534 / 556 | 79 | 63.99% | 63.99% |
| Cleaner only | 506 | 57 / 82 | 137 / 35 | 6 | 40.61% | 60.08% |
| Worse only | 1,110 | 238 / 97 | 50 / 171 | 24 | 80.50% | 51.31% |
| Both | 248 | 39 / 40 | 43 / 39 | 7 | 59.68% | 54.64% |
| All | 5,498 | 889 / 644 | 764 / 801 | 116 | 64.98% | 60.65% |

Each candidate is compared with its shipped SF19 formula. Peers uses
RMS and Moves only uses Direct. Only 116 lost rankings overlap.
425 of 644 Peers losses (66%) occur without either early selection.
Giving perfect credit to the first severe decision in each game
restored 46 of the 644 lost Peers wins but erased 175 of the 889
gains. Relative to RMS itself it gained 110 strict wins and lost
348, including 256 outright reversals. This fixed-position diagnostic
does not simulate a different continuation.

## How much subsequent evidence exists?

Of 4,602 early losses on both scales, 1,318 were in the earlier
unsupported set, 2,254 were isolated and 531 had immediate legal
corroboration. Of 1,779 positions left at ≤0.10 on both scales,
1,106 later offered ≥0.25 again, and 721 retained that opportunity
at the first such decision. Opponent moves were not searched.

Only 652 had ten later contested decisions, including 196 of the
1,779 lost positions. The 55 steady windows contained seven adverse
events over 550 decisions. The other 597 complete windows contained
122 over 5,970. Selection and opportunity differ, so the descriptive
rates do not validate recovery. Just 15 steady cases were isolated.

| Early losses | Selected | Isolated | Complete window | Steady | Eligible for credit |
|---|---:|---:|---:|---:|---:|
| Calibration below 800 | 58 | 21 | 3 | 0 | 0 |
| General fit below 800 | 71 | 34 | 1 | 0 | 0 |
| Calibration 800–999 | 257 | 114 | 18 | 3 | 1 |
| General fit 800–999 | 305 | 140 | 19 | 1 | 0 |
| Calibration 1000–1399 | 444 | 212 | 65 | 6 | 4 |
| General fit 1000–1399 | 1,490 | 717 | 203 | 17 | 3 |
| Calibration 1400–1799 | 256 | 127 | 60 | 3 | 0 |
| General fit 1400–1799 | 1,299 | 705 | 247 | 23 | 7 |
| Extra below 800 | 88 | 35 | 3 | 0 | 0 |
| Extra 800–999 | 334 | 149 | 33 | 2 | 0 |

All comparisons using isolated steady credit were unchanged in net
agreement except calibration at 1000–1399, +0.11 points (95% interval
0 to +0.33) from a reversal becoming a tie. No new strict losses.
No production, rating, accuracy or strength changes.

## Reproduction and follow-up

Freeze `23567013d7f5449f1a763a19eb5a4e56091c77aa`, ignored run
`b1f95b5282274b1f90f5eb205f6b0f7c`. [Main](train.json) and
[replay](train-replay.json) took 174.707 and 170.727 seconds on a
single logical processor. Matching [receipt](train-receipt.json),
results, normalized records and 17,390,255-byte observations per stage.
Four tracked JSON files total 331,436 bytes. Retrieve ignored caches
at `research/runs/E453/<run>/<stage>/research/runs/E453/<stage>/observations.json.gz`
or rerun as planned. A separate post-run verification initially used
a name without the gzip suffix and correctly refused the decoded
hash. Both files passed with the full filename. No protocol changes.

Next test a continuously increasing loss curve fitted to same-player
order across all decisions. Check Peers separately from an account-free
performance percentile and keep strength predictions untouched.
