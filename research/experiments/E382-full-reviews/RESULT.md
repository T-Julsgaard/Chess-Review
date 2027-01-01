# E382 · Rating settings can restore an older review from another tab

2027-01-01 · [Plan and amendment](plan.md) · [Verified comparison](results.json)

**Protect all saves before switching engines.** Two tabs opened the
same saved Stockfish 18 game. In tab B, switching to Stockfish 19 Lite
and confirming the change finished and saved a real new analysis.
In tab A, changing just the rating mode put the old Stockfish 18
analysis back in storage. There was no new primary search in A at
that step. The same thing happened with a delayed retry and a change
to the number of analysis lines.

The current path can look fine after a reload. The preference still
said 19, so the app started another review with 19 and saved it again.
Checking only the final screen would miss all three overwrites.

## What was stored before reload

| Action in the older tab | Current save logic | Guarded prototype | Additional primary runs on reload, current / guarded |
| --- | --- | --- | ---: |
| Switch from Moves only to Use recorded rating | 18 replaced 19 | 19 preserved | 1 / 0 |
| Retry a failed mode save after B finishes | 18 replaced 19 | 19 preserved | 1 / 0 |
| Change lines, let the panel finish and return to one | 18 replaced 19 | 19 preserved | 1 / 0 |

Clicking the same game row made zero new review reads in each
collision. In all three guarded cases **Load saved review** restored
B's analysis without another primary search. A subsequent native
reload also preserved the exact replacement. Neither pressing the
same row nor retrying a stale snapshot is a reliable refresh.

The [prototype](policy.js) checks the opened analysis under the
library lock. A genuine failure remains retryable. An outdated
snapshot cannot overwrite a newer value, even when the change
concerns only settings or a panel flush. An explicit, confirmed
switch to 19 can replace the matching baseline. This experiment
does not define policy for all intentional reanalysis or merge
concurrent annotations.

## Other trials

* With no competing write, both arms recovered the failed rating
  mode save, retained the scores, saved 20 annotations from panel
  searches and restored them without a new primary run.
* Opening a saved 18 review with 19 preferred started a new review
  in the current path. In the prototype, 18 remained readable
  with its original label, no worker and no write. This held with
  and without 18 in the document's engine registry. The 18 binary
  remained packaged. Removal from the installation is untested.
* A stale library list followed by a matching cached import reused
  the stored review. This checks an uncontended import. It does
  not establish safety for racing imports.
* Both profiles exercised primary, mode, lines, final annotation
  flush and cached import saves. Neither exercise triggered an
  immediate per-move annotation save. That path remains open.

## Verification and limits

At `42175aab`, two fresh local headless Chrome profiles each ran
eight trials with the same original 20-ply fixture. The current
profile took 56.4 s and the guarded profile 65.4 s in the recorded
sessions. These include different analysis work and are unsuitable
for timing comparisons. The [offline verifier](check.mjs) checked
both traces, isolated package fingerprints, worker lifecycle and
saved score evidence. Both profiles passed the expected observations.
The first, interrupted run at `1efaef0d` is excluded. Its wait bug
and diagnostic trace are documented in the plan. Five synthetic
checks passed before the successful rerun.

This demonstrates a failure mechanism in instrumented review pages
using both actual engines. The actions were scripted and one write
fault was injected for retry trials. There was no injected write
failure for the direct mode or lines collisions. No estimate of how
often users encounter this, no customer data and no installed
extension changes. Keep the migration on hold.
