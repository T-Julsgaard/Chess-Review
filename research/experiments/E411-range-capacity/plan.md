# E411 · How much coverage can the lower endpoint recover?

2027-01-02. Register before measurement. June development only.
[E410](../E410-pace-ranges/RESULT.md) improved intermediate interval
scores and missed beginners entirely on the low side. [E376](../E376-grid-coverage/RESULT.md)
measured feasibility on different players and allowed both endpoints
to move. Test the specific limit when no upper endpoint may be cut.
No new model or changes to point estimates.

## Frozen comparison

Use D001 D002 training permission through the verified E281 source.
Require E410 June inputs, all checks on membership, E400, E404 and
the E410 timing cache, feature and model digests, held forecasts and
results. Reuse 10,000 general D025 training histories. Use E410 bands,
the third pregame rating y and the 50-point grid. Let P be the
unchanged displayed average of the three E315 values and L,U the
E410 timed range. Preserve the clock fallback. Never use July,
calibration or supplements to estimate coverage.

## Exact capacity

For every group, measure current and maximum coverage at width
800 when keeping U and expanding L down to max(0,U−800). A rating
above U is unreachable. The least width needed to include y without
changing U is U−floor50(y) for y ≤ U, allowing L to move up to P
when computing that minimum, hence at least U−P. To keep the
entire current range also take max with U−L. Sort those widths
with unreachable rows last to find the smallest cap of at least
800 allowing 85% coverage. Report null if impossible.

For low misses allow U to move left as far as P without losing any
currently covered rating. Classify them as recoverable by widening,
requiring an upper shift, or impossible with the point and width.
For y below L the shortest valid upper shift is max(0,U−floor50(y)−800)
if P−floor50(y) ≤ 800. For high misses also count the unrestricted
hindsight capacity using ceil50(y)−P ≤ 800. Verify each claim by
exhaustive enumeration on synthetic cases. For the two beginner
bands report minimum count and total points of upper cuts to cover
85%, allowing free widening first. All limits use hindsight. None
of these choices is a decision rule for new people.

## Cost of simple widening

Consider all 17 shared expansions of 0 through 800 by 50 points,
clipped at zero and the remaining room under U. Keep U, P and the
800 cap. Measure coverage, width, new suggestions below 1000,
and score (width plus 20 times distance outside). Compare scores to
both E410 arms. Count how many policies achieve both beginner 85%
targets, how many preserve or improve both intermediate scores versus
clock-free ranges, and how many do both. Also require no intermediate
coverage loss and no net rise in suggestions versus clock-free.
Report the best simultaneous fraction of the two beginner shortfalls
closed with intermediate scores protected. Exclude a band from the
fraction if already at target. These are exhaustive descriptive
bounds for that family. No tuning or claim of feasibility on new data.
Below 100 players in a band still precludes confirmation.

## Reproduction

~~~powershell
$d = 'research/experiments/E411-range-capacity'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

Run sequentially in two clean exports on one logical CPU and 6 GiB
Node heap. Estimate two minutes each, limit 15 minutes each. Stop by
interrupting, restart from the pinned revision. E411_CACHE may point
to an identical E410 pace.json.gz. Require exact agreement on receipt,
hashes, predictions and outputs. Budget 8 MiB aggregate evidence.
