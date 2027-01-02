# E486 · Whole games behind exceptional disagreements

2027-01-02 · D025 June fit and calibration only

[E485](../E485-exposure-audit/RESULT.md) found seven Peers and
five Moves only worse-only highs plus two ties in each method.
Audit both games at every focal nonforced move. Determine whether
the material proxy's preference also appears in a broader assessment
of expected-point loss, including moves unrelated to material.
The sample is selected, the engines related and the tests diagnostic.
No threshold fitting, promotion, July access or production changes.

## Locked membership

Use the original 5,118 main pairs. The cleaner side is the side with
fewer adverse events per decision under the E467 correction. The
exceptional subset also requires zero adverse events and at least
20 decisions on that side, at least two adverse events on the other
side and a rate gap of at least 0.10. Freeze before deeper measurement.

* Include all nine and seven exceptional worse-game additions after
  both E485 filters. Separate ties from worse-only additions counting
  earlier E377 highs. Match one exceptional cleaner-only addition
  per case without replacement within method, requiring the same
  band. In original order prefer same sample, then smallest sum of
  absolute differences in the two game decision counts, then source
  order. Report missing and cross-sample matches.
* Include the 12 Peers cleaner additions in the two 800–999 main
  disagreement subsets and every main pair with changed ordering of
  additions between E479 and E485 in either method. Count each pair
  once in search and in the disputed union. Separate overlapping
  groups in reporting. Reproduce earlier policy counts before
  interpreting results.

## Deep assessment

For each decision use the original history, both packaged engines
at 500,000 nodes, best and restricted played search as in E483.
On each of the two E483 expected-point scales measure nonnegative
best minus played. The primary comparison is the unweighted mean
over decisions within each game on each of the four measurements.
Require all four to agree strictly on direction, reporting all-tied
and mixed separately with 1e-12 tolerance. Repeat excluding the
adverse decisions, reporting missing when no moves remain.

Also compare the proportion of decisions losing at least 0.10
on all four measurements, the corresponding severe rate at 0.30,
and the worst single drop using the minimum across measurements.
Report how often mean, substantial rate and worst drop all agree.
Count build disagreements, adverse and other substantial events.
Use the same comparisons on controls, beginner targets and changes.
A preference for the praised game despite the material order is
evidence of disagreement. Neither metric establishes human judgment.
Retain all prior safety and intermediate gates.

## Replay

Run ./research/experiments/E486-whole-pair-audit/replay.ps1 -Revision
with frozen hash and E281_SOURCE. Requires E485's ignored sources
and E485 itself. Use -RunId <id> -Pause and -RunId <id> -Resume.
Reconstruct E474, E480, E481, E483, E484 and E485. Reuse matching
verified E483 and E485 search records. Compare paired clean exports
including receipts, normalized records, compressed searches and
aggregate hashes. Eight-request pilot before each full build,
four workers on one build at a time. At approximately 2,500
decisions and up to 5,000 distinct requests per build, expect
about 20 minutes per pass from E485. Retain two-hour pass limit,
one hour per build, 6 GiB Node heap, 16 MiB per compressed proof,
4 MiB per tracked JSON. Checkpoint each completed search.
