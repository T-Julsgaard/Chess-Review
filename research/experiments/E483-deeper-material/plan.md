# E483 · Deeper evaluations of realized material losses

2027-01-02 · D025 June development only

[E481](../E481-cost-of-material/RESULT.md) found four Peers games
and one Moves only game with realized material losses that both
original expected-point scales put at 0.10 or more. Check every
realized loss in every surviving extra midpoint high across both
methods, including top choices, retained wins and the supplement.
This is a fixed selection, not training data for a new threshold.

## Freeze

Require E474, E480 and E481 replay from archived observations and
paired certificates. Bind the D025 June data and saved SF19 20k
scores. Recover each selected decision from the full ordered game
prefix, verify all legal UCI moves and original scores, decision
indices and actual clean capture. Deduplicate identical engine queries
per build and pass. Identify shared cases once per game and ply.
No other registered 500,000-node evidence on this June selection.
E449's 250,000-node early severe cases answer a different question.

Use both maintained packaged builds, SF19 Lite then SF18, in
separate sequential groups of four single-thread workers. Each
query receives 500,000 nodes (25 times original), 32 MiB cleared
hash, one PV, no tablebases, full startpos history, exact score
recovery and validation as in E449. Query best and force the played
move when different. Also search the opponent's position after that
move, and restrict to the actual material capture when different
from the engine's first reply. Keep the two perspectives separate.

On the original substantial drops and any realized loss in the 12
targeted 800–999 cleaner Peers disagreement games, compare the actual
capture with every legal noncapture, searching each at the same
budget when not already known. Include quiet promotions and castling
but exclude en passant. Treat no legal noncapture as unavailable.
No conclusions about other captures from this negative control.

## Measures before collection

For each build, require root loss of at least 0.10 on both WDL and
the E371 score curve to confirm a substantial decline. Distinguish
best move, retained win (played values both at least 0.95), already
lost, severe decline at 0.30 and other outcomes. Report the two
builds separately and in agreement. Also report when a confirmed
decline occurs despite an initial top choice or retained win.

For capture attribution require both builds to confirm the original
decline and, from the opponent's perspective, rate the actual capture
at least 0.10 better on both scales than every noncapture. Count
separately where the actual capture was the top reply. This concerns
the likely mechanism, not a proof of causation. The opponent's
choice must never drive a prospective warning. The two builds are
related, and this targeted comparison cannot measure overall playing
strength, infer a player's Elo or establish safety on fresh games.

## Reproduction and restart

Run ./research/experiments/E483-deeper-material/replay.ps1 -Revision
with frozen hash, E281_SOURCE and ignored E473, E474, E480 and E481
inputs. Use -RunId <id> -Pause to drain active searches and -RunId
<id> -Resume after interruption. Checkpoints bind the exact build,
history, revision, selection, budget, receipt, stage and requested
move. Each attempt uses new exports. Independent main and replay
caches must produce identical proofs, records, hashes and reports.
Pilot eight cases before full work. Estimate under ten minutes per
pass on four CPUs, with a two-hour limit per pass, 6 GiB Node heap,
16 MiB per compressed proof and 4 MiB per tracked JSON. No production
or July changes.
