# E347 · Safe correction capacity

**June computation pending registration and freeze.** The checks below
used synthetic player histories only. No fitted inputs or game records
were opened. E344's original selection and the production extension
are unchanged.

## 2027-01-01 synthetic verification

Ten one-CPU tests cover exact safety boundaries, the next representable
coefficient, E344 interpolation, protection against shipped scores,
raw and displayed disagreements, feasible witnesses, conflicts between
bands, honest unresolved cases, held-out fold isolation, corrupted
control rejection and the launcher guard. One test initially treated 25
and 24 as a display tie. The corrected test checks the actual 50-point
boundary and a separate true rounding tie.

## Next decision

Run both [planned stages](plan.md) under the same frozen revision.
Each export prints its nested `research/runs/E347/<stage>-<time>`
directory. Match each `results.json` digest to its `run.json`, then
compare the two deterministic digests and input bindings. Keep the
receipts and source hashes. Use the capacity and effects sections
separately.

- `capacity.P` and `capacity.R` cover different fixed families.
  `gates` records witnesses, direct bound failures, joint interval
  eliminations and remaining uncertainty. In each gate, the lower and
  upper gain figures refer to the worst beginner-band gain under the
  indicated protection constraints. A null lower bound means the
  selected witness search did not demonstrate protection.
- `effects.B` and `effects.shipped` report paired held-out effects.
  Read `P_cap` and `R_cap` alongside the matching mixed and veto
  variants. These use fold-specific decisions, so they cannot establish
  feasibility of one shared vector. Displayed and raw harm both matter.

A finite-sample certificate does not settle performance on future
players. No use of confirmation outcomes for model selection is planned.
