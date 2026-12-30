# E292 · Fresh confirmation of a single peer model

2026-12-30. Development closed at 78af1564. Research only. The
previous isolated branch and checkout are absent. Stay on local main
with path-scoped research commits. No promotion or human review.
Use only the guarded D001/D002 snapshot. No new acquisition.

## Locked question

Does the single common E291 survivor improve prediction of game
quality among Lichess blitz players below 1000? Compare E290 expanded
with the fixed E291 context estimator (`length=.65, legal=.5, amount=.5`).
Use E291's full development reference for both engines. No search
over settings. No moves-only changes. This tests a peer distribution,
not performance Elo, the shipped percentile, or an exceptional label.

## D012

Exclude all prior games and accounts through D011. Same 60 guarded
frames. Same ordinary eligibility as E290, including no BOT title,
normal termination, rating difference ≤200, and at least ten decisions
per side. Choose a focal side using the parity of the first byte of
SHA-256 of E292:side: plus ID, before checking its individual rating.
In order of SHA-256 of E292:game: plus ID, take up to 250 games below
800 and 250 at 800–999 by focal rating without player reuse. No
substitution. Both sides are searched, one focal outcome per game.
Use other sides at 1000+ as supplementary exact-identity checks.

Freeze membership before collection. Up to 12 workers. E290 20,000
nodes, both builds, exact history and restriction cache through D011.
Pilot 12 games per build. Estimate 12–25 minutes with admission, ≤20
MiB of checkpoints. Stop for pilot projection >1 hour, >256 MiB or
<4 GiB free. Retain per-game restart checkpoints and raw observations.
Freeze the analysis code and inventories before unblinding. Reproduce
from clean committed sources without rerunning engines.

## Decision

E291 variance projected 242 and 192 games for a 1% CRPS effect,
80% power, two-sided family-wise 5%. The projected input used mixed
side counts, so increase to 500 and require at least 200 per band.
Use the same negative mean of WDL and CP losses, on a 100-point scale
for CRPS. Lower is better. Pair within game and bootstrap 20,000
times with seed 292 separately resampling games within the two
bands. Require ≥1% relative pooled reduction with positive lower
bound on absolute gain in a two-sided 97.5% interval per build.
Both builds must pass. Report each band separately. No increase
in mean CRPS or summed absolute top/bottom fifth frequency error
in either band, full coverage, effective peer count ≥30 on every
focal side, exact identity for any side at 1000+. Check old ranks
against E290. Report tail and sample limitations even if pooled
scores pass. No tuning on D012. Record the outcome regardless.
