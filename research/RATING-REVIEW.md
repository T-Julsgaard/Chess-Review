# Rating research · Readiness checklist

2026-12-30. Scope covers both game performance methods, estimated
playing strength and the experience a player actually sees.
Research code and simulations stay separate from the release.
No deployment until user review. No invitations or external sharing.

| Question | Strongest evidence | Remaining work |
|---|---|---|
| Can either method recognize an unusually good or bad game? | [E299](experiments/E299-independent-ranks/RESULT.md) independently rejected both changes for both methods | Retain control. Check independent human judgments when authorized |
| Can beginners get a fair peer comparison? | [F043](findings/F043-independent-ranks.md) confirmed under-800 risk on 124 pairs | Develop a remedy on separate players and require intermediate safety |
| Can we estimate playing strength without lowering estimates already too low? | [E303](experiments/E303-beginner-evidence/RESULT.md) tested 564 beginners below 800 and clock-free estimates. No range or replacement passed | Preserve recorded strength and withhold precise single-game strength conclusions |
| What happens with perfect moves and deliberately poor play? | [E300](experiments/E300-browser-ratings/RESULT.md) reproduced 2600 across engines. [E301](experiments/E301-short-reviews/RESULT.md) traced 1600 for a poor loss. [E304](experiments/E304-under-800/RESULT.md) independently confirmed the SF19 effect below 800 | Test a disclosure using available evidence |
| Can players tell performance from strength? | [Local review materials](experiments/E296-protect-strength/review.md) | Independent judgments and comprehension work need separate authorization |
| Is the extension ready? | [F044](findings/F044-browser-ratings.md) checked browser timing, both builds and both fallbacks | Candidate timing and regression checks. User review before any implementation |

A positive result should have reproducible inputs, a fair comparison
on the same players, independent confirmation and explicit checks for
subgroup harm. A failed gate stays visible even when the average improves.
A research candidate cannot establish that the released extension
already behaves differently.
