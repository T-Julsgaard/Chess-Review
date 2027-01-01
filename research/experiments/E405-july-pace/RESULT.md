# E405 · July transfer of clock-aware risk

2027-01-01. **June fits frozen. July confirmation pending.**
[Plan](plan.md) · [June record](train.json) · [Replay](train-replay.json)
· [Aggregate](train-results.json) · [Admission](train-receipt.json)
· [Frozen risk models](models.json.gz)

Two sequential clean exports of `e848bfeb` reproduced E404's 4,207
supported general histories, feature and fold proofs and complete
aggregate. The matched control and timing fits use 190 and 202
features respectively. Each serialized model exactly reproduced
the E404 solver's coefficient digest and predictions for every
training history. The runs took 52.6 and 52.3 seconds in the study
stages. Receipt, model and result hashes matched. The compressed
pair of June models is 8,736 bytes. No production use.

Run the [test command](plan.md#reproduction) from the committed fit
after verifying the lock. Never refit on July.
