# D021 · Fresh players starting at 800–999

Independent test for [E314](../../experiments/E314-fresh-800/plan.md).
The 720 histories include 2,160 rated standard blitz games and 2,880
distinct accounts. Each focal player plays three games against three different
opponents in one month and time control. The first eligible rating
determines inclusion. Later ratings can leave the band. Includes only
accounts and games outside the earlier registered samples through D020.

* Source is the same public Lichess CC0 archive windows registered for
  D014–D018. E314 reuses 367 complete frames, checking the same byte
  locators, eligibility, time order, exclusion lists and game digests.
  No new download. These are fresh players in previously studied months.
* Use the pinned D001 and D002 preflight and guarded loader. The
  manifest binds the selection code, permission receipt, counts and
  compressed and uncompressed bytes of `test.json.gz`. The independent
  `registration-replay.json` records the clean export. Never train on
  these games. Keep the test sample fixed when reproducing the results.
* From the repository root, `node research/experiments/E314-fresh-800/collect.mjs status`
  reports the progress of a local collection. Substitute `pause` to
  request a stop and wait for paused status before shutdown. Use
  `resume` after the collect preflight. This rechecks the registered inputs
  and completed games. Once the inventory exists, reuse it.
* The only search budget is 20,000 nodes with single-thread SF19 Lite.
  Score focal nonforced decisions only. Nulls in the aligned score
  arrays denote intentionally skipped plies. Cache hits require exact
  move history and restriction. E282 and E285 supply search and cache
  mechanics. D007–D020 dense score pairs end in the played move,
  so earlier prefixes can be recovered from verified inventories.
  See E314 for cost, output files, reproduction and limits.
