# E379 · An automatic verification save can undo a newer review

**No storage error or click was necessary.** In both Chrome profiles, an older document's final background save replaced a newer SF19 Lite review after the other document had successfully saved it. The same issue occurred between two SF19 reviews. Protecting only the Retry saving button or comparing only the engine version would miss these cases.

Two fresh Chrome 159.0.8154.113 profiles completed all six [paired controls](plan.md) on 2027-01-01 UTC. All 24 trials matched the [expected outcomes](oracle.mjs), including the deliberately reproduced failures. The [paired record](results.json) contains run times and raw hashes. Study revision `8d078eb12dc798e7bda7364b9acf5f5246e2b3c5`, E375 baseline `4abb197218b25d4acd208cd4269ff9f036ecf54f`, normalized SHA-256 `94a8de0d791994f097a10722cb1b7b3e4626ff59775012f69fde24c893f62270`.

## What happened

A and B opened the same saved game. A's first reply earned an award and [triggered a save](../../../analysis.js#L6452). The second resolved negatively. The scheduler [saved the dirty review on exit](../../../analysis.js#L6544). Each save [clones the whole analysis](../../../analysis.js#L8975). The [library lock](../../../analysis.js#L8875) serializes writes, but the [commit](../../../analysis.js#L8915) does not compare the underlying scores.

| Controlled sequence | Existing path in both profiles |
| --- | --- |
| First write rejected | Retry appeared, then cleared automatically after the final save. |
| Both writes rejected, primary unchanged | Clicking Retry saved both replies and preserved the two older verifications. |
| Both rejected, B replaced SF18 with SF19 before retry | Retry restored SF18. Reopening with SF19 selected declined the saved analysis. |
| Only the final write rejected, B replaced SF19 with newer SF19 before retry | Retry restored the older score. Reopen accepted it. |
| B replaced SF18 with SF19 between successful writes | The automatic final save restored SF18 without warning. Reopen declined it. |
| B replaced SF19 with newer SF19 before either write | Both automatic writes used the older primary. Reopen accepted it without warning. |

The old score was a synthetic +650 centipawns and B's replacement was +810. In every replacement case the [isolated guard](source.mjs#L44) kept B's exact analysis and library projection, excluding the row timestamp. No old annotations carried over. The guard marked both automatic save sites, compared full primary evidence under the lock and merged compatible replies only. A superseded save cleared its retry and unload warning, displayed a change notice and left A's working view unchanged. Both ordinary recovery controls passed in both arms.

## Scope and next decision

The [protocol](protocol.js) used separate same-origin extension frames, real Chrome storage, Web Locks, the application scheduler and [DOM button clicks](driver.js#L58). Scripted engine replies imposed the order of writes. Rejections occurred before storage submission. No engines ran. These tests establish reachability only. They do not measure frequency, physical interaction, production styling or full upgrade behavior. A fresh document checked admission with SF19 selected. The harness stopped before [automatic reanalysis](../../../analysis.js#L9904) on rejection. SF18 retained its own label.

The prototype needs an explicit refresh path. [Opening the current game's library row](../../../analysis.js#L9009) returns before reading storage, so the change notice alone cannot guide a player through that action. A full application check should also cover [settings-only saves](../../../analysis.js#L8253) outside the scheduler guard. Verify that a stale tab can load the newer review without replacing it, and that only a deliberate new analysis can replace historical scores. No production changes were made.
