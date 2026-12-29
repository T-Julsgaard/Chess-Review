# F032 · Recognizing a better game below 2500

2026-12-30 · [Paired study](../experiments/E288-performance-tails/RESULT.md)
and [interactive breakdown](../experiments/E288-performance-tails/report.html).

For the same player, the proposed Moves only rank separated a win and
a loss by at least 20 percentile points much more often when a second
engine also judged the win substantially better. SF19 rose from 44 to
77 of 85 and SF18 from 38 to 74 of 84. On the smaller reverse slice
the rank also gave more credit to good losses. The score uses no
result or header in this mode. Its reference is a specific below-2500
blitz sample. It cannot say how unusual a game was for that person.

With a rating, the SF19 peer percentile already separated 80 of 85.
The proposed change gained three and lost two. Keep the existing
comparison pending stronger evidence. SF18 has a distinct depth-based
peer path. Its [separate diagnostic](../experiments/E288-performance-tails/depth.md)
found gains in ordering alongside weaker separation.

Two cautions matter for release. First, the proposed rank shares a
loss measure with the second engine. A human assessment could disagree.
Test blinded pairs where result and quality point in different directions.
Second, predicting the account rating better can reduce the contrast
between two performances. Keep those claims and displays separate.
Do not convert this rank to an Elo bonus. Prioritize novice bias and
ordinary players. Reserve elite cases for regression checks.
