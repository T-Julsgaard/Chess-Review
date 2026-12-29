# D004 · E282 rating panel

2026-12-29. Derived view of D002's three already admitted CC0 standard
[Lichess](https://database.lichess.org/) archive frames and D003. No new
downloads. D004 is not a new input to the original registry. See
[the D003 snapshot instructions](../D003-paired-prefix/README.md) to
restore the guarded reader. With its D001 D002 collect preflight passed,
run `node research/experiments/E282-rating-models/panel.mjs` from the root.
The original one-time registration used the additional argument register.
The admission receipt binds original artifacts. The manifest binds the
full derived view including original offsets, clock vectors, selected
roles, later outcomes and depth flags. No new copy of the PGNs.

[Protocol](../../experiments/E282-rating-models/plan.md). Of 5,100 games,
1,800 reuse exposed D002/D003 development data, 3,300 use fresh players.
All 900 follow-ups are fresh, require strictly later UTC start times
and a third distinct account, and are metadata-only. They can include
short games. The index game must pass the legal and decision checks.
Selection excludes BOT titles on new records. Clock vectors require one
clock annotation per ply. Development is called validation in code.
Every fourth single starts at zero within role, giving 1,951 depth games.
No independent external validation, ratings outside this pool, or license
to substitute other sources is implied.

## E282 score inputs

The committed observations.json binds nine compressed files of ordered
records [game digest, plies] by protocol and split. Each ply holds the
unrestricted best search and, only if different, the restricted played
search. Tuples hold best move, CP or null, mate or null, then optional
W/D/L. The digest covers the whole normalized game, roles and clock vector.
The history is the exact prefix up to that ply. All downstream scores
are lossless. The registration pass verified legality, exact raw PV/score,
node/depth records, counts, source hashes and every checkpoint against
the inventory, including all 847,362 plies. Local timing and raw UCI logs
stay under research/runs/E282/collection-v1. These 10,409,895 bytes of
compact inputs allow exact numerical replay without local logs. Recollect
only in an empty run location using the collector and parents in the
inventory session, with D001 D002 collect admission. Then register.mjs
at the recorded revision builds this derivative. Search wall times,
session identifiers and their hashes will vary. Never replace frozen inputs.
