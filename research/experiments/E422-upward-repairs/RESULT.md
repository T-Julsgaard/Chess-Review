# E422 · Restoring only the last adjustment leaves earlier cuts

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Permission](train-receipt.json)

**Do not train a repair limited to the last switch.** Even perfect
selection on these 10,000 June histories would leave 1,654 further
display cuts relative to the three-game mean. To protect both
references a repair needs access to both and must reach people
outside the last switch.

B is the mean of three E315 forecasts. R is E414 rank. S is the
[E418 weighted decision](../E418-switch-benefit/RESULT.md) that
uses H, the lower E321 history estimate, on selected players and
R otherwise. Timed S changed 637 people from R, worsening 220
estimates at 1000–1399 and all 57 changes at 1400–1799.

## Who can be helped in principle?

The following are **best cases with the true rating revealed**.
Project the exact rating before game three into the allowed upward
interval from S. That single value minimizes raw and displayed error
and avoids all preventable cuts from low or tied displays. Checks
against each upper endpoint confirmed the unavoidable counts. Gains
below are savings in display mean absolute error relative to R.
Full recovery means the original player's error returns to R's error
or better. Further cuts are from references at or below true rating,
counted across all bands.

| Timed action | Gain 1000–1399 | Recovered / 220 | Gain 1400–1799 | Recovered / 57 | Further cuts vs R / B |
|---|---:|---:|---:|---:|---:|
| Restore toward R by up to 50 | −2.04 | 42 | −1.32 | 15 | 169 / 1,748 |
| Restore toward R by up to 100 | +1.24 | 91 | −0.81 | 30 | 124 / 1,724 |
| Restore toward R fully | +5.48 | 220 | +0.00 | 57 | 0 / 1,654 |
| Only lift unchanged players toward B | −3.99 | 0 | +13.12 | 0 | 200 / 179 |
| Allow both references, up to 50 | −0.26 | 42 | +9.96 | 15 | 169 / 617 |
| Allow both references, up to 100 | +3.69 | 91 | +13.76 | 30 | 124 / 203 |
| Allow both references fully | +9.33 | 220 | +15.56 | 57 | 0 / 0 |

Raising only other players leaves the original excess errors of
30,076 and 8,286 total points unchanged. At 1400–1799 the resulting
15.13 points gained elsewhere per person cover up the 2.01 lost.
For restoration to R alone, the best possible selection would need
at least 87 actions at 1000–1399 and 57 at 1400–1799 to break even
on the displayed band means. Even full restoration would leave
2,443 further raw reductions relative to B.

Only unrestricted access to the higher of B and R, including people
outside the switch, allowed a common answer vector meeting all the
numerical targets on both scales. The ideal timed gains over B
below 800 and at 800–999 were 146.83 and 84.09. Plain gains were
157.14 and 77.81. The plain restoration to R alone would still leave
1,672 further displays and 2,518 raw cuts against B. Eliminating
these cuts does not eliminate every source of error. Even with both
references, only 305 of 992 timed players originally worse than B at
1000–1399 could fully recover through upward changes.

## What the actual risk scores can do

Apply a common threshold on [E421 risk](../E421-underestimate-risk/RESULT.md)
to restore switched players toward R. Of 638 possible timed cutoffs
per score and cap, none retained both beginner gains and all mean
requirements versus B and intermediate R. The table shows the
fewest further cuts left versus R among prefixes retaining the B
mean targets on both scales. These are exploratory limits on the
same data, not recommended thresholds.

| Risk | Cap | Reversed in part or full | Further cuts left vs R | Fully recovered 1000–1399 / 1400–1799 | Gain vs R in those bands |
|---|---:|---:|---:|---:|---:|
| Score-only | 50 | 222 | 179 | 19 / 14 | −6.44 / −1.54 |
| Score-only | 100 | 155 | 167 | 21 / 24 | −7.14 / −1.36 |
| Score-only | Full | 120 | 160 | 18 / 32 | −7.64 / −1.17 |
| Full | 50 | 176 | 186 | 15 / 8 | −5.89 / −1.75 |
| Full | 100 | 100 | 179 | 15 / 12 | −6.19 / −1.75 |
| Full | Full | 87 | 173 | 27 / 11 | −6.24 / −1.78 |

None of the 671 plain prefixes per score and cap cleared the B
means. No result clears the 100-player support requirement, with
only 63 below 800. No change to production is justified.

## Verification and next action

Two clean exports of `44803036` matched E415, E418 and E421
predictions, records, receipts and reports. The four JSON files
total 341,837 bytes. Times were 61.70 and 61.81 seconds on one
logical CPU. All 221 related tests, source verification and packaged
engine checks passed. [Rerun](plan.md#reproduction) with the verified
E415, E418 and E421 caches. No fitting, July use or new engine work.

Next measure what can be learned about the earlier R versus B cuts
and the later S versus R cuts together. Compare a joint choice with
a rule that restores everyone, explicitly measuring the beginner
benefit sacrificed. Require per-player recovery as well as mean gains.
