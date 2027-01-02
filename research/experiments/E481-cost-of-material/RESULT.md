# E481 · A captured piece alone cannot establish a bad move

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June

**Keep the legal loss count visible, but do not use it as an automatic
veto.** In 35 of 66 affected Peers games, every realized loss followed
the top engine move or kept both scales at or above 0.95. Four games
contained a drop of at least 0.10 on both scales. Several cases remain
unresolved. No scoring or extension change.

## The remaining high flags

Study the extra [E479 midpoint](../E479-supported-switch/RESULT.md)
flags after [E480's immediate-mate veto](../E480-search-warnings/RESULT.md).
The two main samples include 28,050 games with 10,735 realized losses.
A loss means that an avoidable clean capture of at least three units
of material actually happened on the reply. The definition allows
sound sacrifices. For each game use the entire set of realized losses.
The categories below are mutually exclusive.

| Game-level classification | Peers | Moves only |
|---|---:|---:|
| Extra highs after immediate warning | 1,157 | 868 |
| With at least one realized loss | 66 | 35 |
| Only engine top moves or retained wins | 35 | 17 |
| Only positions already at or below 0.05 on both scales | 4 | 0 |
| Any decline of at least 0.30 on both scales | 0 | 0 |
| Any other decline of at least 0.10 on both scales | 4 | 1 |
| Remaining cases | 23 | 17 |

Eligibility already excludes joint severe declines, so the zero row
does not validate the scores. One game per method contained multiple
events. The 67 Peers events comprised 27 top moves, nine other retained
wins, four already-lost positions, four substantial drops and 23 other
events. Three games had a severe drop on at least one scale and one
a newly predicted forced loss. Those checks overlap. The original
E377 highs had 90 affected games, 62 with only top moves or retained
wins. These scores reuse the same engine and cannot establish intent.

In the 12 cleaner 800–999 Peers additions from the E477 disagreement
subset, one calibration game had a realized loss but kept a winning
position. None of the 12 had an unresolved missed mate. In the
separate supplemental 14 cleaner games, none had a realized loss and
one had an unresolved missed mate.

## How often does a loss occur?

Use the same neutral games eligible for the switch and exclude the
immediate warning on both sides. Unflagged means eligible but not
selected. In the two main samples, raw Peers rates were 67 / 30,227
versus 1,033 / 164,535 decisions, or 2.22 versus 6.28 per thousand.
Moves only had 36 / 22,648 versus 1,064 / 172,114, or 1.59 versus
6.18. These groups differ by construction.

| Starting band and sample | Peers flagged / unflagged per 1,000 | Weighted difference, 95% interval | Moves only flagged / unflagged per 1,000 |
|---|---:|---:|---:|
| 800–999 calibration | 5.09 / 5.86 | −0.77 [−6.31, 5.71] | 0 / 6.09 |
| 800–999 fit | 1.06 / 7.17 | −6.11 [−9.43, −2.68] | 0 / 6.23 |
| 800–999 supplement | 4.11 / 10.96 | −6.86 [−11.93, −1.63] | 2.91 / 9.73 |
| 1000–1399 calibration | 2.63 / 7.69 | −5.07 [−7.90, −2.08] | 2.45 / 7.24 |
| 1000–1399 fit | 2.88 / 7.09 | −4.22 [−5.48, −2.86] | 1.97 / 6.89 |
| 1400–1799 calibration | 1.09 / 6.55 | −5.46 [−7.21, −3.66] | 1.21 / 6.43 |
| 1400–1799 fit | 1.88 / 5.62 | −3.74 [−4.57, −2.86] | 1.51 / 5.61 |

The calibration interval at 800–999 includes zero. Below 800,
between 72 and 1,790 of 5,000 player bootstrap draws per method
and sample lacked a denominator. The estimates there are too sparse
for a reliable comparison. No independent performance claim follows.

## Unresolved finishes and next action

All 19 unproved Peers missed finishes across 17 games and all 12
Moves only cases across 11 games still had a positive mate score
on the played line. All came from whole-game fallback. The two
methods overlap. A positive score cannot replace a legal proof.
Check the unique positions against every legal defense at a longer
horizon with bounded work and independent certificate replay. Keep
timeouts separate from exhausted searches and report what remains
unknown. Do not waive material or mate checks.

## Reproduction

Freeze `559872fc1663c1486614d136d7fa8b64d0bca47d`, ignored run
`75161bdd035f4b8daf52787bf1ebcb51`. [Main](train.json) and
[replay](train-replay.json) took 96.269 and 93.291 seconds on one
processor. The [receipt](train-receipt.json), normalized records,
aggregate and compressed mask hashes matched. Both reproduced E480
and E474. Every game and previously indexed loss matched, including
the supplement's 868 realized events. Four tracked JSON files total
296,453 bytes. Each ignored mask is 20,315 bytes. All 634 tests and
source and engine checks passed. No searches or deviations.
