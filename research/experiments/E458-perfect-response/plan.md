# E458 · Identical lines across recorded ratings

2027-01-02 · [E391](../E391-terminal-choice/RESULT.md) synthetic
stress test with frozen [E454](../E454-paired-loss/RESULT.md)
June coefficients. No real account, human strength target, new
searches, runtime changes or inference about the reported bot game.

## Question and evidence

Can both performance paths distinguish the same perfect first 19
decisions followed by a first choice, a close alternative or a
severe miss? Does the answer change with the recorded rating? Check
whether lack of peer support, fallback or saturation at a percentile
boundary explains any equal displays. Reproduce the earlier search
inventory, complete E391 paired evidence and results and E452–454
aggregate hashes. Reuse 20,000-node SF19 evidence, the independent
SF18 choice procedure and E391's matched 160,000-node sensitivity
checks. Use all 24 distinct synthetic prefixes. Report all available
arms, common initial classifications and those also confirmed deeper.
Never replace an omitted case or choose branches using E454.
Twenty player decisions are not necessarily twenty full moves.

Use E454's full general fit curve, all 30,000 June reference games and
the E391 account-free Moves only and E315 Direct benchmarks. Derive
the new score from the actual last move quality and opportunity,
verifying the one-deficit identity. Compare RMS and learned quality
and unconditional reference percentiles, before and after rounding
to whole points. Use E340's nine simulated account ratings, including
600, 900, 1200, 1500, 1800, 1950, 2200, 2500 and 3200. Reconstruct
the current SF19 Peers route and its fallback to shipped Moves only
separately. Compute RMS and learned Peers with their own reference
support, even where an unrelated E391 comparator is absent. Require
agreement wherever E391 returned a value. Include a missing account
control. Never substitute an account number for lack of support.

## Tests

Report original minus miss, original minus near and near minus miss
on identical prefixes for both displayed paths. Keep raw and rounded
differences, direction and missing counts. Count perfect lines at
their displayed account rating and show the range of scores across
headers. Measure saturation of the account-free percentile, including
how many June reference games at each curve's top displayed value
have imperfect move quality. Identify changes in support on the
simulated integer rating grid from 100 to 4000 in steps of 25.
Resolve each observed transition to adjacent integer ratings. Show
the change across that boundary in the current perfect-play route.
Do not assume the June support boundary equals the current one.

For a response check require full support for all six sub-2000 headers,
at least 18 confirmed severe pairs, no reversed common severe scores
and a visible decline on at least 75% of all selected misses per
display. For a meaningful near-versus-severe distinction require six
paired roots passing both initial classifications and a strict
display preference for the near choice on at least 75%. Retain missing
support as missing, and report any failure or unresolved test.
These are response diagnostics. No best-play Elo, promotion or
selection of a new formula follows.

## Verification

Run `./research/experiments/E458-perfect-response/replay.ps1 -Revision <full freeze hash>`
from the root with E281_SOURCE and ignored E453 run
`b1f95b5282274b1f90f5eb205f6b0f7c`. Restart from scratch on
interruption. One logical processor, 6 GiB heap, sequential exports,
expected two to four minutes each. Keep E454's first-fold guard and
1,800-second cap per pass. Require passing synthetic tests, equal
results, receipts and normalized records from two clean exports.
Budget 4 MiB per tracked JSON, excluding existing source archives.
