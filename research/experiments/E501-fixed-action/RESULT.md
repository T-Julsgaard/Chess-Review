# E501 · Extra move details made the first step harder to predict

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June fit

**Reject the full combination.** On the same 3,519 eligible players,
adding move and clock details increased squared prediction error by
0.0261 [0.0156, 0.0367] against summary alone. Picking 1,247 recipients
of the same 50-point displayed cut cost 0.72 [0.02, 1.41] displayed
points per eligible player against summary and 0.76 [0.06, 1.47]
against the [E499](../E499-band-cost/RESULT.md) selection. This is
evidence against reusing all the details in this second decision.
They already contribute to the underlying rank estimate.

## Same available action, same volume

Use 10,000 general June histories and exact blitz rating before game
three. Compare a single displayed step from E414 rank R toward E321
history H when H displays below R and the E315 three-game mean B.
Test upward moves toward B where B displays higher in a separate
experiment. Model the signed fraction of 50 points saved in absolute
error. Predict held players with nested training forecasts. Keep
the E499 count in each held fold and clock availability group. Count
E499's recipients once at the first step regardless of the size it
originally chose. Raw steps use interpolated values. Intervals use
5,000 paired player draws within bands, conditional on the fits and
assignments. These are exploratory comparisons.

| Timed decrease | Squared error ↓ | Display / raw gain vs R | Helped | Hurt | Further cuts / rounded ties |
|---|---:|---:|---:|---:|---:|
| E499 recipients | — | 2.64 / 2.76 | 712 | 532 | 466 / 128 |
| Summary | 0.90142 | 2.60 / 2.76 | 711 | 533 | 467 / 127 |
| Summary + moves | 0.93473 | 1.74 / 1.84 | 681 | 564 | 501 / 120 |
| Summary + clocks | 0.89819 | 2.96 / 3.01 | 721 | 524 | 460 / 128 |
| All | 0.92748 | 1.89 / 2.01 | 685 | 560 | 498 / 122 |

Gains are points per eligible player, including the holds. Counts
exclude unchanged errors from helped and hurt. Further cuts begin
at or below the exact rating. The rounded tie column overlaps.

| Eligible timed decreases | Players | E499 | Summary | + clocks | All |
|---|---:|---:|---:|---:|---:|
| Below 800 | 58 | 50.00 | 50.00 | 49.14 | 42.24 |
| 800–999 | 316 | 40.39 | 39.60 | 38.34 | 33.46 |
| 1000–1399 | 1,750 | 0.31 | 0.74 | 2.08 | 3.40 |
| 1400–1799 | 1,194 | −5.70 | −6.16 | −6.43 | −9.45 |
| 1800–1999 | 148 | −0.68 | −1.35 | −3.38 | −7.09 |
| 2000 and up | 53 | 0 | 0 | 0 | 0 |

Clock details alone looked best overall for decreases but selected
154 players at 1400–1799, 153 already low or equal. E499 selected
136 there and every one was already low or equal. Clock details
improved the 1000–1399 mean while giving up beginner benefit and
worsening both scales at 1400–1799. The 58 eligible below 800 do
not support precise estimates. The reported gains against R on
eligible players cannot be used as full-population gains against B.

## Other directions

| Separate test | Eligible / selected | E499 gain | Summary gain | Richest gain | Richest minus summary [95%] |
|---|---:|---:|---:|---:|---:|
| Plain decrease | 3,566 / 1,289 | 1.98 | 2.43 | 1.92 | −0.51 [−1.23, 0.22] |
| Timed increase | 3,789 / 984 | 6.14 | 6.05 | 5.13 | −0.91 [−1.46, −0.38] |
| Plain increase | 3,670 / 956 | 5.79 | 5.88 | 4.92 | −0.96 [−1.52, −0.41] |

Plain adds move details only. Timed increases with clock details
alone saved 5.56 displayed points, losing 1.96 and 2.40 points in
the two intermediate groups. Do not combine these experiments into
an allocator. A player may be eligible in both directions.

## Next and reproduction

Isolate the clock contribution by preserving the number of cuts
at each displayed rank and time control. Compare actual choices
with the best possible reassignment within those groups. Determine
whether the remaining losses demand moving volume across groups.

[Main](train.json) and [replay](train-replay.json) reproduced
the fit proofs and forecasts from E493, E497 and E499. Frozen revision
`a773ec9f961fdfbe497894b6cda1b18d9c2ad23e`, run
`e29bbfb19c40451eb4ee99e350b3da28`, one logical CPU for
159.785 and 160.932 seconds. [Receipts](train-receipt.json), results,
normalized records and compressed feature hashes matched. The four
retained JSON files total 249,009 bytes. Recreate each ignored
10,007,989-byte held.json.gz via replay.ps1 with the registered
revision and verified caches. All 754 tests and source and engine
checks passed. No deviations, evaluation access, new searches or
production changes.
