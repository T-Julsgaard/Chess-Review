# E391 · Twentieth choice on synthetic lines

2027-01-01. [Frozen design](plan.md). Awaiting collection and independent scoring.

Eight synthetic tests passed for severity relative to the original move, near controls, deterministic choices, legal prefixes, query reuse, the one-loss identity, repeated cases, support gates and replay attribution. Static checks covered the two entry points, PowerShell syntax, imports and the synthetic archive filter. No real search, input inspection or measured inference yet.

After source freeze, follow the command in the plan with the full revision. Use the same revision for recovery. The collector saves every completed query under `research/runs/E391/<revision>/search/`, shared only across attempts of this collection. Preserve `observations.json` and `searches.json.gz` in the revision directory and the two verified records from the successful attempt. The verification command can also read that exact pair placed next to the study code if the original run cache is absent.

Check the distinct-prefix screen before interpreting the scenario counts. The paired score difference is original minus alternative for the two branch comparisons, and near minus miss for separation. In the gap tables a and b are SF18 and SF19 at 20,000 nodes, u and v the corresponding restricted comparisons at 160,000. Missing alternatives, disagreements between reviewers and absent peer support remain explicit. No synthetic header supplies a true strength label.
