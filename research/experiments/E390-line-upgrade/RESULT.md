# E390 · The guard can reject a legitimate third line

2027-01-01 · [Plan](plan.md) · [Results and hashes](results.json)

**Do not adopt the E382 guard as written.** With only one tab, an
ordinary change from two lines to three triggered a conflict. After
reopening, the queue requested the same eight decisions again.
The later rating-mode change also failed to persist. This was an
in-memory simulation with the application's actual settings, queue,
save, retry and restore logic. All move replies were scripted.

| After two lines were stored | Current | E382 guard | Allow an exact extension |
|---|---|---|---|
| Third line preserves both tagged lines | Saved | Blocked | Saved |
| Missing engine tags | Saved | Blocked | Blocked |
| One score shifts by 1 centipawn | Saved | Blocked | Blocked |
| One response identifies another engine | Saved | Blocked | Blocked |
| Competing review on the same build | Overwritten | Protected | Protected |
| First three-line write fails | Retry saved | Blocked before write | Retry saved |

On the compatible fixture and after a successful retry, the new rule
preserved all eight pairs and avoided eight repeated searches. A
terminal queue request still ran. Every unresolved conflict outside
the competing-review case left two lines saved and blocked the later
mode save. The competing-review case ended before reopening.

Today's replies lack the simulated tags. Even with tags the exception
requires identical old evidence. Real searches may change moves,
evaluations and principal variations with width. Separate a legitimate
change of analysis from a different writer and verify the identity of
the engine. The test did not measure latency, real search drift or how
often users encounter competing saves.

Two single-CPU runs at `454deb0d` agreed on all 18 cases, input hashes
and the trace digest. Recomputing the digest from the first trace
matched the second output. Four synthetic prechecks passed.
No production edits or browser profiles.
