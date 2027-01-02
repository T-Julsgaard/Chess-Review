# E478 · Is strong play sustained across the game?

2027-01-02 · D025 June development only

[E477](../E477-high-eligibility/RESULT.md) found a small improvement
at 800–999 for Peers on games where the two severity tests disagreed.
It also produced unsafe additional highs on intermediate games.
Test sustained play against a whole-game score at equal support
and flag volume, without a new engine search or extension change.

## Predictions fixed before measurement

Use the original E453 chronological nonforced decisions and E330
weighted RMS. Split after floor(n/2) decisions. Require at least ten
decisions and five with engine best expected points in [0.10, 0.95)
in **each** half. This support measure uses only the saved engine
WDL scale. It differs from E441's two-scale loss test. Score all
decisions in each qualifying half. Check the original full score on
every query and against all 30,000 verified reference rows.

Apply identical support criteria to reference games. Exclude the
query player's full fold before building the general fit pool. Use
all general fit references in calibration and the supplement. Rank
Moves only with E476 midranks and Peers with the actual game rating,
200-point Gaussian bandwidth and 20 effective sides minimum. Preserve
reference order, half ties and half-observation correction. Require
agreement with the public percentile calculation on a parity sample.
No inference from outcomes, later games, sampling weights or audit flags.

Keep every E377 high, low and abstention. Use only supported neutrals
without a lost mate or joint severe error. Report this full group and
separately the E477 incremental subset with a severe error but no joint
error. Primary comparison uses the full group. Preserve E477's whole
game RMS alone as unrestricted baseline in each group.

* Primary signal ranks the lower of the two half RMS scores against
  the corresponding lower scores of the same reference games.
* Strict diagnostic requires each half in the top tenth relative to
  the same chronological half in the reference.
* Full-game RMS among the same supported references controls for
  length and opportunity. Every rule uses the 90th percentile and
  E476 tolerance. Also isolate original flags retained by support alone.

For each half-based signal compare the same number of full-game flags
within each sample, starting band, held fold and eligibility group.
Take the highest supported whole-game ranks, with fractional weights
across a boundary tie. This is diagnostic only. Both scoring methods
and both halves have the same support within each comparison.

## What to check

Reproduce E477, including its whole-game counts. Keep all original
corrected pair denominators, including excluded games as zero added
flags. Retain the E476 all, incomplete, exceptional and symmetric
safety views. Report cleaner, worse, lost and gained flags, including
the safety outcomes of displaced and newly selected games. Show the
support funnel for all games, previous additions and both pair sides.
Use E476 stratified player bootstrap with 5,000 draws and seed 478
onwards for primary net rates and paired differences. Matched-volume
intervals condition on the realized cutoffs.

Require the E476 gates on all additions and on the incremental subset.
Require no net decline vs unrestricted or volume-matched whole scores
on all pairs in either intermediate band or either 800–999 main
sample. Inspect the supplement and below 800 separately. Record the
limits of these tactical proxies. Do not select or refit from July,
infer strength or advance a model on this evidence alone.

## Verification

Run ./research/experiments/E478-sustained-play/replay.ps1 -Revision
with frozen hash, E281_SOURCE and E477 inputs. Add the paired E330
training records and archived model. Check hashes, paired evidence,
normalized records and replay aggregates in two clean exports on one
core. Allow 6 GiB heap, target under four minutes per pass with
1800-second limit, each tracked JSON under 4 MiB. Restart interrupted
passes in fresh exports. No raw records in reports.
