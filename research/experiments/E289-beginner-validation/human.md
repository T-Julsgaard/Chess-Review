# Independent assessment of exceptional performances

2026-12-30 · Proposed protocol. No invitations, responses or participant
data. The local demo uses authored moves. E289 does not count automatic
flag agreement as human validation. Obtain approval for recruitment
and data handling, register the final protocol before any participant
work and keep reviewers blind to the aggregate findings.

## Task

The same player played twice at the same time control and had the
same result. Which performance was stronger? Examine how often the
player chose convincing moves, found difficult resources and avoided
avoidable losses. Ignore the opponent's mistakes when assigning credit.
Mark both exceptionally good and exceptionally poor performances
individually, using the rubric below. This tests relative play and
visible decision quality. A separate study with independent player
history would be needed to say "exceptional for you".

| Choice | Rubric |
|---|---|
| Exceptional | Sustained accurate decisions under real pressure with a difficult resource or conversion. An easy or short game alone is insufficient. |
| Ordinary | Mixed evidence or a performance between the two extremes. |
| Poor | Repeated avoidable losses or a decisive avoidable error in a competitive position. |
| Unclear | Insufficient evidence to assess this side. |

## Assignment and blinding

Freeze the eligible matches and all methods before judgments. Use
every matched D009 pair, including draws. For three independent view
orders, randomize pair order and swap left/right separately. Keep the
key file with the coordinator. One reviewer sees a pair only once.
Assign distinct reviewers per pair, with at least three qualified
reviewers per pair. Require documented competitive chess and coaching
experience, a conflict check and a separate practice calibration.
Keep an assignment log outside response files. Never show engines,
ratings, player identifiers, comparison thresholds, explicit results
or the pairing key. The final position can reveal the result. Both
games in each comparison share it. A public move sequence could be
identified by searching, so require reviewers to use only the supplied
board, without external analysis. Do not promise anonymity of games.

The offline tool creates three sets of 17 blocks of ten pairs, 510
pair reviews total. Use different reviewers across orders. Randomize
block assignment within order. Pilot on separate, unscored examples
to measure fatigue and feasibility before fixing a recruitment target.
Use anonymous block codes. Export one JSON file per completed block
to the local device, without names, free text, contact details or
timestamps. The tool has no telemetry. Do not email files or upload
anything without authorization. For actual review use an isolated
copy of just one block, never the study folder or keys.

## Predeclare before collecting labels

Proposed primary comparison is paired concordance with a majority
preference among the three reviewers. A majority requires at least
two votes for the same game. Treat model ties as half credit. Report
all abstentions, reviewer ties, missing judgments, exclusions, raw
agreement and chance-corrected agreement before comparisons. Require
at least 100 majority pairs and report coverage by rating and result.
Do not score no-majority cases as correct. Include a sensitivity
analysis treating missing or unresolved cases as no improvement.

Compare E288 Moves only against current ranked estimates on both
engines and E288 context against shipped SF19 peers. Use identical
supported pairs, preserve both sides, account for shared reviewers
and blocks in uncertainty estimates and correct for three comparisons.
Plan a simulation with the actual assignment structure before fixing
sample size. Even 100 independent pairs at 25% discordance imply a
standard error near five percentage points. A small uplift will likely
need more pairs. Suggested minimum gain is five points with a positive
adjusted lower bound and no material harm below 1000. Require a second
independent sample if these data motivate a revision.

Secondary checks compare top and bottom fifth flags separately to
majority exceptional and poor labels. Report precision, recall and
false positive rates for each, including losses judged exceptional
and wins judged poor. Report both counts and uncertainty. Require
enough positive examples of each class before any claim. A successful
ordering test alone cannot validate either extreme or an Elo value.
Keep the separate [comprehension protocol](../E287-decision-evidence/comprehension.md)
for players who see the explanations.
