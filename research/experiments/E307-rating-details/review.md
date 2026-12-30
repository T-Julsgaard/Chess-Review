# Local product review · E307

2026-12-30. Owner review only. No participants or independent
judgments. The [interactive comparison](review.html) contains
answers. Keep this page, the results and the repository away from
anyone who might later provide an independent first impression.

## What needs a decision?

| Decision | Recommendation | Cost or limitation |
|---|---|---|
| What to ship numerically | Retain existing scores on both engines pending stronger validation | One-game predictions still regress toward common ratings |
| What belongs on the overview | Show the approximate estimate and actual method per side. Put search agreement inside details | “Peers” is short and needs the explanation to be discoverable |
| How to handle little evidence | Show Too short below ten nonforced decisions and Limited on the strict SF19 peer ending | Some players lose a number they currently expect, including 17.7% in one selected beginner sample for the ending rule alone |
| How to handle 3200 or missing peers | Show Moves only and explain why. Keep the recorded rating separate | A perfect first-choice line can still produce less than 3200 |
| Whether to add more analysis | Use available evidence only | SF18 primary context lacks the SF19 screen. Switching to Moves only can still trigger a separate search |

The [first prototype](../E305-rating-preview/review.html) led with
the match count. [E306](../E306-match-rate/RESULT.md) identified
the tradeoff. This version lets the owner inspect actual published
values against the proposal. The before column reproduces the rounded
number from saved state. It is not a screenshot of the current UI.

## If a separate comprehension study is authorized

Extend the [initial procedure](../E287-decision-evidence/comprehension.md)
after freezing both views in the same shell. Change only the rating
display and explanation. Keep the real current tooltip available.
Remove surrounding research copy, example names, method explanation
panel and before/after comparison. Preserve the same player order,
reviewer, positions and initial settings in both arms. Use authored
hypothetical games, with the same game on both engines. No live accounts.
Randomize one arm per participant and counterbalance the order of
tasks independently of experience. Pilot usability first. Recompute
power and preregister endpoints before a separate main study.

| Neutral task | Evidence of understanding |
|---|---|
| Describe White’s two numbers in the 3200 example | Distinguishes the supplied rating from a prediction for these moves |
| Explain the selected method with the rating setting enabled | Identifies the lack of comparable peers and actual fallback |
| Change reviewers on the same game and describe what changed | Recognizes that the analysis can change with identical play |
| Explain the queen-loss comparison | Identifies the final turns as weak evidence without claiming a forced loss |
| Explain the short game | Recognizes a lack of decisions without inferring beginner strength |
| Explain disagreement with the search | Allows equally good alternatives and makes no inference about assistance |

Use unprompted answers before hints. Compare the fraction answering
all items correctly in each arm, retaining missing answers as incorrect.
Score independent of presentation with two blinded judges. Count
unsupported accusations separately and report uncertainty by arm.
Prespecify safety margins and sample size before invitations. Do not
substitute clicks, speed or a pilot for understanding. Independent
game-quality judgments need the separate [blind kit](../E296-protect-strength/review.md).
Do not distribute files, recruit, record answers or collect personal
information without authorization.

## If implementation is later approved

Write a promotion record. Keep the UI separate from the model and
recorded rating. Ensure every layout, translation, contrast, keyboard,
focus return, screen reader label, short review, unsupported mode,
loading state, archive, mode switch and fallback is checked in the
maintained extension on the supported browsers. Repeat the fixed
games, verify the production package and check lower-powered hardware.
A release decision must account for added user confusion or missing
estimates even if all numerical and timing regressions pass.
