# E354 · Can we extend the June histories to six games?

2027-01-01. Development feasibility only. Count opportunities to compare the same player's first three versus four, five and six games on SF19 in a future experiment. No engine work, estimates, new downloads, fitting, human judgments or performance comparisons. This study neither enrolls new players nor grants permission to use their games later.

## Scope and admission

[E325](../E325-population-histories/plan.md) produced [D025](../../datasets/D025-population-histories/README.md). Its June draw has 10,445 fit histories (10,000 general plus 445 supplements) and 2,317 general calibration histories. These three-game baselines have observations, unlike unsampled general histories. There were only 45 calibration players below 800 at entry. [D017](../../datasets/D017-longer-history/README.md) already studied six-game histories elsewhere. Here the question is how much additional evidence could be obtained in place without selecting a new population.

Use the historical E281 source. Preflight D001 D002 for train (original June partitions) and collect (screen existing approved frames). Use E284 guards and retain both receipts and the approved June source receipt. Lock the E325 and E335 manifests, replays and inputs. Admit June only with E325 panel('train'), including game order, replay from verified bytes, membership, sampling and disjointness. Use the E335 exclusion chain through D025 and the verified D026 roster. These include previous opponents, unsearched registrations and reserved accounts. Check that the original focal IDs are D025 members absent from D026. Only those focal players in their original June roles may recur. No D025 August or D026 game files, engine observations, models, training labels or other candidate source frames. Historical baseline data enter through maintained exclusion readers for membership only.

## Screen

Use only the 383 approved June D025 frames after the registered skip. Match the registration count of complete records. Use the pinned recordsIn, metadata, tagsFor and normalize checks. Standard rated June blitz, supported control, allowed origins, ratings and result syntax as in D025. For either focal color require a strictly later UTC **start** than the third enrolled game, identical time control, both ratings below 2500 and within 200, no BOT title, Normal termination and D025 UTC time syntax. Exclude every prior game and opponent through D026. Check duplicate candidate IDs. The only post-metadata step for a surviving opportunity is the original D025 legal eligibility check (strict legal mainline, header consistency, 20–400 plies, at least ten nonforced decisions each). No ranking on any move, result, color, skill, length, rating or score. Use number of focal decisions only to count potential work after allocation. No clocks needed. Release raw records immediately.

Per focal player, sort eligible candidates by UTC start then game ID. Use the lexicographically earliest sequence with increasing times and distinct opponents, taking the longest feasible length up to three. Search past timestamp ties to avoid undercounting. Independent counts ignore new opponent collisions **between** players and are upper bounds. For a feasible joint allocation, visit focal players in ascending SHA-256 order of `E354:` plus normalized account ID. First assign feasible six-game histories (three additions), then five, then four for still-unassigned players. Choose earliest feasible additions excluding globally reserved opponents. Allocate across fit and calibration together with no preference for a role or band. Shorter horizons include prefixes of longer assignments. This yields an achievable lower bound. Global optimality is not assumed.

Report starting bands below 800, 800–999, 1000–1399, 1400–1799, 1800–1999 and 2000–2499 plus pooled groups. Keep fit supplements distinct from general samples. Counts are actual histories. Design-weighted rates use the original D025 weights within general samples. Neither these rates nor the enriched fit count estimate extension-wide demand. Show candidate opportunities and player attrition to each horizon, including losses at calendar, control, eligibility, roster, legal, distinct and allocation stages. An opportunity can count twice before exclusions if both players are focal. The interim stages require only enough records until the distinct check. Count games and focal decisions needed for each nested horizon. Publish an allocation digest, never individual identifiers, moves, clocks, ratings or labels.

Six games are primary. Four and five are descriptive alternatives, not selected from performance. Flag whether each horizon has at least 25 sampled calibration histories in **each** band below 2000, the existing development guard, and give the corresponding upper-bound screen. This is a minimum sample diagnostic, not power or promotion evidence. Later starts do not guarantee consecutive games or a cross-month population. Later-game availability itself selects active players. A separate frozen study would need to re-establish identity and disjointness, reserve selected histories before searches, compare on matched cohorts and keep confirmation disjoint.

## Run and limits

Freeze plan, code and tests first. One CPU per pass, 6 GiB Node heap, stop at 7 GiB process RSS or 60 minutes. Project after 12 and 96 verified frames including admission and a minute for allocation. Stop if projected over 60 minutes. Stream verified frames, keeping only minimal candidate metadata and checksums in memory. Report cost in run records. Keep compact results, provenance and receipts under 4 MiB per pass. Compare main and clean export at the same revision including the exact result digest, allocation, receipts and code. Execution times, memory, pilot estimates, command and stage can vary. No auto-retry or substitution of another source.

```powershell
$study = 'research/experiments/E354-history-capacity'
$env:E281_SOURCE = (Resolve-Path 'scratch/verify-d001-qJi4j5').Path
foreach ($purpose in 'train','collect') {
  npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose $purpose
  if ($LASTEXITCODE) { throw 'Preflight failed' }
}
node --test --test-concurrency=1 "$study/*.test.mjs"
if ($LASTEXITCODE) { throw 'Tests failed' }
node --max-old-space-size=6144 "$study/study.mjs" main
if ($LASTEXITCODE) { throw 'Main failed' }
& "$study/replay.ps1"
```
