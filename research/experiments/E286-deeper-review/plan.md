# E286 · Do large disagreements survive deeper analysis?

2026-12-29. Development follow-up to E285. Reuse its exposed 48
synthetic scenarios and all 560 D006 human games. No new players,
no independent confirmation, no production changes. The historical
isolated checkout remains unavailable. Keep commits scoped to local
main. The E285 observations showed a frequent single-move veto.
This is a new compute policy, with unchanged quality thresholds.

## Policy and controls

For both builds apply the same E285 rule to every measured side,
including the same-engine controls. Trigger a second search if there
are ≥10 decisions, ≥5 contested, ≥80% within .02 on both scales, and
one to three losses strictly above .10 on either scale. No rating,
source label or game result enters the rule. For each of these losses
use the reviewing engine with the same full history, cold single-thread
settings and 160,000 nodes, including a restricted played search as
needed. Replace those pairs only. Recalculate both scales and support,
with all E285 gates intact. Retain both first-choice counts and disclose
changes. Never change the published rating, display accuracy, engine
evidence or strength estimates. Preserve every negative result.

As a severity control, take the earliest largest loss above .10 on
the first 40 ordinary nontriggering sides per build in D006 order
whose near share is below 80%. These are diagnostic searches only.
Count how often severe losses persist, become small (≤.02), or
fall between thresholds. The two sets differ by construction.
Reassessment is evidence of sensitivity to budget. It does not
establish an external truth about quality or explain a particular user.

## Decision and compute

Require ≥18/24 cross-build descriptions in each direction and ≥3
additional versus E285 in each, all 24 same-engine controls preserved,
at most 5% high descriptions on the 500 ordinary sides per engine
and at most 5% of ordinary sides triggering. Report both engine
directions, controls, 2200+, 2500+, all cases, original/new counts,
rates and cost. The fixed legal suite has no independent sampling
distribution. Descriptive 95% ordinary intervals use paired games
and E285's seed 285 with 10,000 resamples. No tuning. Failure on
either engine means hold. A pass permits fresh validation only.

12 workers maximum. Deduplicate identical ordered root queries within
protocol. Previous E285 and D006 scores used 20,000 nodes. No such
score can stand in for the new budget. Pilot four distinct roots
per build. Stop if total projected search >45 minutes, compressed
evidence >256 MiB or storage below 4 GiB. Checkpoint each root.
Require exact observation validation and a clean replay before
describing findings as reproducible.
