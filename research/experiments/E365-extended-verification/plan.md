# E365 · A bounded extension to E351 application verification

2027-01-01. Development only. [E351](../E351-july-awards/RESULT.md)
stopped twice during the 15-second depth-16 MultiPV 2 operation
before either aggregate was available. This amendment tests if the
same verified application decisions can be completed with a longer
research deadline. No changes to the extension, engine commands,
judgment logic, threshold, sample, clustering, costs or selection.
[E363](../E363-verification-timeout/RESULT.md) is a simulated failure
study and does not establish the reason for the observed stop.

## Provenance and reuse

Freeze the amendment first. Require D001 D002 test preflight and the
E351 guarded source, original registrations from both clean exports
of `c4c1b959b6c408bb34618f09d3e18a791677d013`, code, engine, receipt,
jsdom, exact prior proofs and original cases. Both registrations must
match SHA-256 `d343cc3b4b1549757ea0f787dfc7d70fe8180e304a751a94a4eb9da31ea3d062`.
No source downloads. Replay exports independently, rebuilding the
original dependency tree from its Git objects plus this committed
amendment. Set GIT_DIR to the repository's absolute Git directory
only during exported verification to resolve E343 from tree root.
Keep the original E351 registration and checkpoint signature format.
Copy only that stage's prior verified material to that stage. Ensure
the original main deeper compressed file matches reconstruction. A
failed attempt has no checkpoint for its interrupted query. Continue
to reuse exact prior proofs and distinct root searches within a stage.
Preserve the original exports.

## Verification rule

Follow the [E351 protocol](../E351-july-awards/plan.md) in full except
for the per-verification timer. Keep the 15-second limits on worker
setup and primary recovery. Give each fresh secondary verification
60 seconds including checks on elapsed search time. Never use a stopped
partial result, a fallback line, or an inferred rejection. Terminate
the worker on timeout. Stop the study on any failure. Collect only
aggregate per-pass counts above 15 seconds, longest search and worker
shutdown times, with coarse depth, nodes and progress age on a failed
search. No changes to UCI lines. Require equal decisions, proofs, costs,
aggregate and inputs, checking both extension and historical digests.
This retry cannot establish the fraction that would finish in 15 seconds
on another computer.

Keep all 906 decisions from 8,015 games, including zero-change decisions
for the paired intervals. The inherited 40-minute application pilot and
phase limit apply per export. Keep the original deeper-search pilot and
two-hour limit per export, four single-thread engine workers maximum,
then one worker in the application step. With the main deeper pass
cached, expect about 15–45 minutes combined after export. Keep E351's
64 MiB retained compressed limit per pass. Failed attempts and registration
time remain separate from timings of the amended runs. The 1M comparisons
remain correlated tactical proxies.

## Reproduction

Use a matched pair from the original E351 Register command at the exact
revision above. For this run use `fd1909f1dc8144b2`. A fresh registration
must reproduce the same signature before use. From the repository root
with the same pinned source and environment, use PowerShell.

~~~powershell
$runner = './research/experiments/E365-extended-verification/run.ps1'
$revision = git rev-parse HEAD
& $runner -Revision $revision -Pair $pair
~~~

Use the printed identifier for `-RunId $runId` and add `-Mode Pause`
to signal an orderly stop. After exit, pass that identifier and
`-Mode Continue` to recheck the inputs and resume at completed roots.
Do not start a second controller while a run is active.
