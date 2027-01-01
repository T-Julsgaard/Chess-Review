# E384 · Pending reviewer comparison

2027-01-01 · [Plan](plan.md)

The E299 and E335 source records use strictly ordered starts at one clock. The study checks the actual registered games again at execution. No measured result yet. Seven synthetic tests passed, including sensitivity, disagreement at the same ply, support failures and replay mismatches. Static checks covered the script, imports and archive separation.

After the source freeze, run the command in the plan. Look under `research/runs/E384/<run-id>/transfer/{main,replay}/research/runs/E384/{main,replay}/` using the matching stage. Each export writes `run.json`, `receipt.json` and `results.json`. The stage named `legal` runs only after a reproduced transfer pass. On insufficient support or any failed transfer check, stop and document the D018 outcome. Neither stage assesses playing strength or validates a claim of exceptional performance.
