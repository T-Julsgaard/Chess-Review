# Rating research · Readiness checklist

2026-12-30. Scope covers both game performance methods, estimated
playing strength and the experience a player actually sees.
Research code and simulations stay separate from the release.
No deployment until user review. No invitations or external sharing.

| Question | Strongest evidence | Remaining work |
|---|---|---|
| Can either method recognize an unusually good or bad game? | [E298 development](experiments/E298-performance-loss/RESULT.md) | [E299 independent comparison](experiments/E299-independent-ranks/plan.md), stability and independent human review |
| Can beginners get a fair peer comparison? | [F042](findings/F042-performance-loss.md) identified lower-tail failures | Check independently, develop a remedy on separate players and require intermediate safety |
| Can we estimate playing strength without lowering estimates already too low? | [E296](experiments/E296-protect-strength/RESULT.md) and [E297](experiments/E297-longer-history/RESULT.md) | No blanket deductions. Evaluate additional beginner data and uncertainty, including missing clocks |
| What happens with perfect moves and deliberately poor play? | [E285](experiments/E285-engine-performance/RESULT.md) | Trace controlled full games to visible results, including a strong bot profile |
| Can players tell performance from strength? | [Local review materials](experiments/E296-protect-strength/review.md) | Independent judgments and comprehension work need separate authorization |
| Is the extension ready? | [Current behavior](../tools/calibration/PUBLIC_METHOD.md#following-a-rating-through-the-extension) | Browser timing, both builds, unsupported ratings, fallbacks and regression checks. User review before any implementation |

A positive result should have reproducible inputs, a fair comparison
on the same players, independent confirmation and explicit checks for
subgroup harm. A failed gate stays visible even when the average improves.
A research candidate cannot establish that the released extension
already behaves differently.
