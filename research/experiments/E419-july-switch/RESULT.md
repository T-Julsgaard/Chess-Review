# E419 · Independent players for the June history decision

2027-01-02 · [Plan](plan.md) · [June result](train-results.json) · [Run](train.json) · [Replay](train-replay.json) · [Permission](train-receipt.json)

## June lock

Two clean exports of `1aaf5a0b` reproduced the complete
[E418 June comparison](../E418-switch-benefit/RESULT.md), including
its intermediate losses relative to rank and its failure on individual
protection. The timed arm met the registered mean targets on both
scales. This qualified it for replication only.

Of 10,000 general June histories, 9,923 had usable timing data. Both
arms trained on that support, including 62 players below 800 and 359
at 800–999. The plain decision fit used 3,537 eligible cases and the
timed one used 3,490. Every input rank estimate came from an outer
fold excluded throughout its fit and conversion. The original E414
models stay fixed for July scoring. Missing clocks trigger the plain
fallback.

The four [decision models](models.json.gz) together occupy 23,095
compressed bytes. Result, receipt, forecasts and serialized models
matched on replay. The full training record set occupies 129,514 bytes.
Training took 117.1 and 115.6 seconds on one logical CPU. No July
data entered either export. Use the commit containing this lock for
the test command in the plan.
