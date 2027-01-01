# E366 · A failed verification can leave later requests pending

2027-01-01 · [Protocol and launch commands](plan.md) · [Verified paired summary](results.json)

**Reproduced in Chrome with a scripted worker.** The unchanged classifier
asked for two secondary checks on legal rook offers from an invented
setup. When the first worker failed after two interim messages, the
current scheduler ended its loop. Neither check finished. Returning
to the same review context did not restart the job. The primary review
remained available, and an explicit reset restored healthy processing.

The isolated alternative discarded the dead worker and put a single
retry behind the other position, with a maximum of two retries per
job. Both positions completed after a transient fault. With a persistent
first failure the second position still received its verified award.
With repeated failures everywhere the alternative used four attempts
and left both checks pending. It gave no award on incomplete evidence.

| Fault script | Current order | Research order | Still pending in research version |
| --- | --- | --- | --- |
| Healthy | A B | A B | None |
| A fails once | A | A B A | None |
| A fails every time | A | A B A | A |
| All fail | A | A B A B | Both |
| B fails once | A B | A B B | None |
| Unequal line depths at A | A B | A B | A |
| Winning alternative at A | A B | A B | None, A rejected |
| Cancel at A | A | A | Both |

A and B refer to roots 0 and 2. First-job outcomes precede any reset.
No late result entered the cache. Primary evidence, accuracy, ratings
and verdicts were identical throughout the scripted paths. Ratings
use toy peers. These checks cover no real customer data or live engine
timings. They do not measure frequency or prove full UI recovery.

## Verification

At `5f0e3595`, three synthetic tests passed on one logical CPU. Two
sequential empty profiles ran Chrome 159.0.8154.113 for 26.9 and 26.6
seconds. Across 32 trials all 64 worker lifetimes closed. Independent
event and lifecycle validation reproduced the same normalized events
(`f2f6529b`). [Replay](check.mjs) uses the raw local run directories
listed in the summary. No user profile, website or production change.

Before considering promotion, test failures in a longer queue and
during worker startup. Verify that a fallback cannot silently switch
the engine supplying evidence. Timeouts without rejection are separate.
