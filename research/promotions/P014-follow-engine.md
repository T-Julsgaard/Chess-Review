# P014 · Follow engine in Developer tools

2027-01-02. The owner requested an engine-linked scoring comparison.
Implemented for local, opt-in evaluation against `5040dc14` and
[P013](P013-developer-rating-comparison.md). Keep the default, normal
library scores, calibration files, engine binaries and public claims
unchanged. No release, external sharing or new data collection authorized.

## What changes

[How to compare](../RATING-REVIEW.md#compare-your-own-games).
`analysis.js`, `lib/rating-comparison.{js,css}` and
`lib/engine-comparison.js` select the display from completed, consistent
engine evidence. Selecting a different build invokes normal reanalysis,
including the existing warning. Follow engine starts no supplemental
search. The independent E284 Model test still has its own SF18 path.
Settings persist. The pair of summaries stays in memory for the open
game. Choose Current to roll back the display. Restore the desired
engine and rating preference independently. No cache migration.

* Both builds score accuracy with the published formula on their own
  searches. The [E281 refit](../experiments/E281-paired-accuracy/RESULT.md)
  failed. The mean absolute gap grew from 2.64 to 3.13 percentage points
  on 125 development games. No new move classifications or quality scale.
* SF18 uses the existing estimates with Preview evidence checks.
  SF19 requires versioned 20,000-node scores. Both experimental paths
  require standard starts and at least ten nonforced decisions per side.
* [E335 Peers](../experiments/E335-peer-confirmation/RESULT.md) uses
  the RMS of move-quality deficits with a gradual opportunity weight
  below 0.05 expected points. It halves the portion of a rating change
  above 50 points. On [E469](../experiments/E469-july-mate-audit/RESULT.md)
  the cleaner game ranked higher in 65.74% versus 58.22% of 3,803 July
  pairs below 2000, counting ties half. The paired 95% interval for
  improvement was 5.90–9.12 percentage points. This tactical proxy does
  not validate individual rating levels or replace blind human review.
  The UI additionally requires at least 20 effective observations, at
  least 20 observations within 200 points and an in-range rating
  (400–2497). These display safeguards are outside that benchmark.
  Missing or unsupported peers use Moves only when possible. The
  existing lost-ending warning can withhold an unreliable estimate.
* [E315 Moves only](../experiments/E315-moves-recognition/RESULT.md)
  predicts recorded Lichess blitz strength from one game. The direct
  240-tree model used 10,632 D017 training player-games in folds 0–3.
  No upper adjustment, individual move clocks or account ratings enter
  the prediction. Missing time controls use a disclosed 180+0 scenario.
  The model still placed 1,215 of 1,217 sub-800 players above 800.
  Avoid inferring long-term strength or exceptional play from this number.
  Three-game models and rejected beginner corrections remain offline.

## Local reproduction

Use the verified E281 source checkout and the D001/D002 train preflight
before working with the archived fit artifacts. From the repository root
with the standard checkout path, run

```powershell
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose train
node tools/developer-direct.mjs
node tools/developer-peers.mjs --check
node --test tests/developer-direct.test.mjs tests/developer-peers.test.mjs tests/rating-comparison.test.mjs tests/settings-calibration.test.mjs
```

The direct generator verifies the frozen [E315 run](../experiments/E315-moves-recognition/train.json)
and replay plus E283/E284 ancestors. Pass `--write` to regenerate
`data/developer/e315.json.gz`. The Peers generator verifies the
[E330 reference](../experiments/E330-peer-quality/RESULT.md) and
groups 30,000 June observations by rating, sorting within bins to remove
history linkage. Omit `--check` to regenerate `data/developer/e335.json.gz`.
Reordering can affect floating-point sums. The 56 comparison cases
matched at display precision. Tests pin both file digests. Both assets
together add 316,735 bytes before packaging. The new inference modules
`lib/developer-direct.js` and `lib/developer-peers.js` use local assets
and shared helpers from `lib/developer-strength.js` and public scoring.
No new permissions or external requests.

## Browser check

Unpacked Chrome 159, temporary profile, one worker, SF19 Lite then
SF18 NNUE depth 16, hash 16 MB, maximum strength. Use Peers and the
following synthetic opening with no clock headers.

```pgn
[White "Alice"]
[Black "Bob"]
[WhiteElo "1280"]
[BlackElo "1650"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Nb8 10. d4 Nbd7 11. c4 c6 12. Nc3 Qc7 *
```

| Observed | White | Black |
| --- | ---: | ---: |
| SF18 accuracy | 97.7% | 99.4% |
| SF19 accuracy | 95.1% | 96.4% |
| SF18 Peers | 2150 | 2400 |
| SF19 current Peers | 1850 | 2200 |
| SF19 RMS Peers | 1850 | 2250 |
| SF19 current Moves only | 2200 | 2050 |
| SF19 E315 Moves only | 1950 | 1850 |

Cancel the return switch once. Confirm on the second attempt, then
toggle Moves only and Peers. Check the assumption in the Moves only
dialog. Return to Current and compare the original estimates and
analysis key. These are integration checks on one short opening.

| Viewport | Before | After |
| --- | --- | --- |
| 1680 × 1000 | [Current](../../docs/benchmarks/2026-12-30-engine-retirement/follow-engine/before-wide.png) | [Follow engine](../../docs/benchmarks/2026-12-30-engine-retirement/follow-engine/after-wide.png) |
| 900 × 1050 | [Current](../../docs/benchmarks/2026-12-30-engine-retirement/follow-engine/before-narrow.png) | [Follow engine](../../docs/benchmarks/2026-12-30-engine-retirement/follow-engine/after-narrow.png) |

All 33 focused tests and all 2,418 extension tests passed. Engine and
source checks passed. Lint reported zero errors and ten warnings.
Both Chrome layouts passed. An isolated package build verified the new
files in Chrome, Edge and Firefox staging. No Firefox or Edge interactive test.
