# E473 · Missing mate and throwing away a win are different events

2027-01-02 · [Plan](plan.md) · [Results and checks](train-results.json)
· D025 June development · Do not veto every mate event

**Of 138 additional high flags, 15 games had a mate event. In 14
the player missed mate in one, but the first alternative played in
each still looked winning.** Eleven had a positive mate score and
three had at least .95 expected points on both SF19 conversions.
Thirteen of these 14 games ended in a recorded win and one in a draw.
Nine ended with the player actually delivering mate. These are
engine assessments of the immediate continuation. They cannot prove
that all the missed opportunities were harmless.

## What the legal replay established

Every one of 38,286 games was replayed, covering 1,233,867 nonforced
decisions by the sampled players. The general sample comprised
36,951 games from 12,317 histories. An additional 1335 games from
445 beginner histories remain separate. The [E467 correction](../E467-mating-decision/RESULT.md)
removed 520 material penalties for a move delivering checkmate,
including 427 previously verified below 1800. No earlier mistake
was removed. Both [E471](../E471-prior-performance/RESULT.md) and
[E472](../E472-additional-highs/RESULT.md) reproduced before the audit.

In the general sample, 1780 games had a missed mate, 4384 an
avoidable offer of mate and 68 both. Eight games had a single
move doing both. This gave 6096 games with either event. The
first five nonforced decisions accounted for only four first
misses and five first offers. Across all 2750 missed opportunities
and 5011 offers in these games, the archived SF19 best score or
played score respectively identified the immediate mate every time.
No verified board checkmate contradicted the recorded result.
Games from one player are correlated. No new engine searches ran.

## Consequences at the first event of each kind

A missed immediate win has best value one by legal verification.
An avoidable immediate mating reply gives the played move value zero.
For the other endpoint use the archived SF19 scores, both WDL and
the E371 half-per-pawn curve. A large drop is at least .30 on both
conversions. Positive search mate scores are unverified beyond
the immediate position. A game can appear in both tables.

| First missed mate | Games | Won | Drew | Lost | Later delivered mate |
|---|---:|---:|---:|---:|---:|
| Played move scored another winning mate | 853 | 817 | 20 | 16 | 663 |
| Other continuation at least .95 on both | 504 | 474 | 12 | 18 | 282 |
| Large drop | 211 | 69 | 35 | 107 | 48 |
| Unclear | 212 | 164 | 14 | 34 | 93 |

The first miss looked winning in 1357 of 1780 games (76.2%).
Later errors can still matter. In 509 games the player missed
mate more than once. A later win alone does not establish that
the first move preserved the win.

| First avoidable offer | Games | Won | Drew | Lost | Mated via any avoidable offer |
|---|---:|---:|---:|---:|---:|
| Large drop | 798 | 50 | 14 | 734 | 682 |
| Best move already at most .05 on both | 2656 | 25 | 40 | 2591 | 1948 |
| Unclear | 930 | 36 | 18 | 876 | 743 |

Of 4384 first offers, 3089 ended in checkmate on the next move,
1228 had a nonmating reply and 67 had no reply recorded. In the
1228 games where play continued, 284 ended at a later avoidable
offer, 109 were won and 72 drawn by the sampled player. Never
infer a mating reply from the result alone.

## A clean material record is insufficient

Clean here means at least 20 nonforced decisions with zero corrected
adverse material events. Of 12,918 qualifying general games, 1779
(13.8%) still had a mate error. In 991 the opponent actually played
mate after an avoidable offer. A low rate of hanging or failing to
take material does not imply a safe king. Counts below combine
general fit and calibration by starting rating. Miss and offer overlap.

| Rating | Clean | Either | Miss | Offer | Mated via offer | Any large mate drop |
|---|---:|---:|---:|---:|---:|---:|
| Below 800 | 31 | 10 | 5 | 5 | 1 | 1 |
| 800–999 | 376 | 94 | 39 | 56 | 47 | 13 |
| 1000–1399 | 3110 | 518 | 189 | 333 | 274 | 104 |
| 1400–1799 | 5472 | 777 | 245 | 542 | 435 | 173 |
| 1800–1999 | 2221 | 247 | 77 | 170 | 136 | 44 |
| 2000–2499 | 1708 | 133 | 21 | 113 | 98 | 28 |
| Extra below 800 | 26 | 6 | 3 | 3 | 2 | 0 |
| Extra 800–999 | 232 | 51 | 22 | 30 | 26 | 9 |

## Third-game markers below 1800

| General markers | Games | Either | Miss | Offer | Mated via offer | Large drop | Only winning misses |
|---|---:|---:|---:|---:|---:|---:|---:|
| Original high | 653 | 49 | 46 | 5 | 3 | 0 | 43 |
| Additional high | 138 | 15 | 14 | 2 | 0 | 1 | 12 |
| Original low | 1239 | 398 | 53 | 358 | 277 | 91 | 14 |

Only winning misses requires every event to be a missed mate
with a winning continuation on the screen and no offers. At least
one game with an additional high had a serious later event despite
a favorable first miss. The two additional highs with offers had
best values already at most .05 at the first offer. Both opponents
declined the immediate mate. One of those games ended in a win for
the sampled player, the other in a later checkmate against them.
The single material-clean added game with a mate error in the
general sample had only winning misses. All three original highs
mated via an avoidable offer remain a caution even though none
met the large-drop screen. These findings do not clear E472's
failed conditions or establish that a high display was deserved.

## Verification and next action

Freeze `d4f49b435906709547abb4b419e3e9298e40d2eb`, ignored run
`f555ce5b4f3f476e82dba6789f741523`. [Main](train.json) and
[replay](train-replay.json) took 357.113 and 356.391 seconds on one
processor. The [receipt](train-receipt.json), normalized records,
aggregate and compressed diagnostic hashes matched. Four tracked
JSON files total 738,080 bytes. Both 423,337-byte diagnostics are
under `research/runs/E473/<run>/<stage>/research/runs/E473/<stage>/evidence.json.gz`
in D025 fit then calibration order. No deviations.

Next use bounded legal proofs on the missed winning moves. Distinguish
a verified alternative finish from a search prediction. Never treat
an unresolved position as evidence the win was lost.
