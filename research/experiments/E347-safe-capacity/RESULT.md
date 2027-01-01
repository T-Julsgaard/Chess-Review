# E347 · A single weight per group cannot preserve the beginner gains

2027-01-01 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Infeasible for both E344 families on these June players.** Stop
tuning the eight shared coefficients. This finding applies only to
these fixed player predictions, groups and safety requirements.
It does not rule out more individualized evidence or a different
estimator.

## Why this fails

Each of the four downward groups contains people whose E315
three-game average B was already at or below their first rating.
Even a very small common weight toward a lower estimate would
further lower at least one of those estimates. Protecting both raw
and rounded ties leaves no visible downward change in any group.
Counts show already-low people divided by everyone in that group.

| Proposed score | Below 1100 | 1100–1399 | 1400–1699 | 1700+ |
|---|---:|---:|---:|---:|
| E325 residual R | 45 / 272 | 184 / 605 | 67 / 183 | 1 / 3 |
| E344 repeated mistakes P | 39 / 260 | 175 / 592 | 81 / 214 | 3 / 5 |

The largest safe floating-point weights across the downward groups
were below 1.5 × 10⁻¹³. Small nonzero values survive when rounding
inside floating-point arithmetic erases the change. Including all
upward groups, even an optimistic bound on mean gains for either
beginner band was less than 10⁻¹² points raw and zero on the
display. The required raw gains were 98.71 below 800 and 67.79 at
800–999. Both families fail on each beginner constraint alone,
before adding intermediate protections or the shipped comparison.
There was no need for a trade between conflicting objectives to
show infeasibility.

## Does estimating caps on other players help?

Fit caps on four of the original calibration folds and apply to
the fifth. Rotate through all 2,317 players. A positive entry is
a reduction in weighted error against B. Show raw / displayed.

| Band | R capped | P capped |
|---|---:|---:|
| Below 800 | 0.00 / 0.00 | −0.26 / 0.00 |
| 800–999 | −1.55 / −1.55 | −1.90 / −1.86 |
| 1000–1399 | −13.08 / −13.36 | −13.30 / −13.30 |
| 1400–1799 | −4.65 / −5.25 | −3.13 / −3.29 |
| Below 2000 | +4.20 / +3.86 | +4.88 / +4.87 |

Both had two further raw cuts, zero displayed further cuts.
The middle bands lost ground even while the below-2000 average
improved. Against current SF19 Moves only, P capped still saved
82.08 and 22.83 raw points in those middle bands. That comparison
does not account for the stronger B baseline. The pooled held-out
policies can differ by fold. They do not prove a single vector
could meet all conditions.

Two independent single-CPU [exports](replay.ps1) at `7f72e823`
took 21.2 and 20.3 seconds. D001 D002 training preflight and source,
input, receipt, E344 calibration reproduction and aggregate checks
passed. No July players or additional engine searches. No changes to
the extension or E344 selection. Next test individualized changes
in [E345](../E345-action-values/plan.md) and new evidence in
[E346](../E346-choice-habits/plan.md).

## 2027-01-01 synthetic verification

Ten one-CPU tests cover exact safety boundaries, the next representable
coefficient, E344 interpolation, protection against shipped scores,
raw and displayed disagreements, feasible witnesses, conflicts between
bands, honest unresolved cases, held-out fold isolation, corrupted
control rejection and the launcher guard. One test initially treated 25
and 24 as a display tie. The corrected test checks the actual 50-point
boundary and a separate true rounding tie.
