# E391 · The same 19 best moves and one different ending

2027-01-01 · [Plan](plan.md) · [Results](train-results.json) · [Search inventory](observations.json) · [Main](train.json) · [Replay](train-replay.json)

**E315 direct can reward a serious mistake.** On five of 19
otherwise perfect lines its displayed estimate rose. A strength
model trained on human moves cannot stand in for a verdict on this
game. Keep direct move evidence separate.

## Isolating the last choice

From 24 distinct prefixes, Stockfish 18 found 19 with a legal
alternative that lost at least 0.30 expected points on both the WDL
and fixed curves. SF19 agreed on all 19. At 160,000 nodes, both builds
still confirmed all 19 comparing restricted original and alternative
moves. Five positions lacked an eligible miss. Earlier choices and
the number of decisions were identical in both branches.

| SF19 method | Lower after the miss | Same | Higher | Median drop |
|---|---:|---:|---:|---:|
| Current Moves only | 19 | 0 | 0 | 400 |
| E315 direct | 4 | 10 | 5 | 0 |
| Current Peers | 19 | 0 | 0 | 950 |
| June arithmetic Peers | 19 | 0 | 0 | 450 |
| June RMS Peers | 19 | 0 | 0 | 650 |

Peers here used a synthetic rating of 1500. RMS fell from 2450 to
1800 in every severe comparison. That shows a response, with no
evidence that 650 is the right size. With a 3200 header the RMS
comparison was unsupported. The current Moves only fallback had a
median of 3000 across original lines and 2600 on the selected misses.
These are different denominators. A synthetic account number does
not supply a correct Elo for the line.

## Close alternatives remain unresolved

SF18 found ten close alternatives. Only three met the same criteria
under SF19, and just two also remained close under both deeper
restricted comparisons. Among eight prefixes with both kinds of
alternative selected by SF18, both lines had 19 of 20 first choices.
RMS distinguished all eight on the display. Direct put the near
alternative higher once, tied five times and reversed twice. Among the
three pairs with both alternatives confirmed at the initial budget,
RMS distinguished all three. The protocol required at least six.
The primary screen is unresolved. Do not select more favorable roots
or infer anything about the original user's bot game.

## Verification

At `49ec105b` the collector reused eight observations and ran 740 SF18
and 29 SF19 searches at 20,000 nodes, plus 50 per build at 160,000.
Two independent scoring exports verified all choices, the one-loss
identity, legal histories, receipt and binding, with identical
aggregate and evidence hashes. During local copying an extra check
used a label without the gzip suffix and stopped before writing.
Rechecking with the actual archive name verified both compressed and
decoded hashes. No changes to data, protocol or production.
