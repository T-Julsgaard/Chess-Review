# E381 · Peers tail comparison

**Pending paired verification.** The [frozen protocol](plan.md) applies only to Peers. The global E377 diagnostic remains unchanged.

Run `powershell -NoProfile -File research/experiments/E381-peer-tails/replay.ps1 -Revision <full committed hash> -ReferenceRun 317c7ab5f12b416587772f75628d82d1`. The ID refers to the verified local E371 train exports. Both June runs must reproduce the existing E377 observations and reports and match the new reference, receipt, records and results. The command stops before July if June is infeasible. Restart unchanged in a fresh directory after interruption. Never commit either local reference.

Read `peerProof.support` for reference accounts, `screen` for the decision, and `primary.groups` for the frozen E377-style directional rates and safety checks. In `paired.<group>.metrics`, `peer` is the candidate, `broad` uses identical D025 games without rating groups and `legacy` is E377. `vs.legacy` and `vs.broad` are candidate minus baseline differences. `kept` uses only previous flags in its denominator. `new`, `withdrawn` and `missing` use all corresponding pairs. Inspect the 999/1000, 1399/1400 and 1799/1800 one-point boundary changes before interpreting any apparent gains.
