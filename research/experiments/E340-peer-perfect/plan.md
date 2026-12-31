# E340 · When every move is a first choice

2026-12-31. A regression test of the original complaint, using only
the existing synthetic [E285 challenge](../E285-engine-performance/RESULT.md)
and frozen scoring models. No engine work, human samples or production
changes. These are top moves from a particular search. They have no
known human rating.

## Design

Validate all 96 E285 source and review combinations, then keep the
48 SF19 Lite reviews at 20,000 nodes. The focal player follows either
that search or SF18 for 24 standard-start scenarios each. Preserve
all scenarios and also count distinct histories. Three-minute clock,
no times spent. Reconstruct the E315 move features and E330 Peers
decisions for the correct side. Use simulated recorded ratings 600,
900, 1200, 1500, 1800, 1950, 2200, 2500 and 3200. These labels are
controlled inputs to Peers, never performance targets.

Report medians and ranges on the 50-point grid for current SF19
Moves only, E284 style, E315 direct, current SF19 contextual,
E313 smaller swings, arithmetic June and RMS. Require E285 checksum
controls for current Moves only on both sets. Use the actual public
contextual scorer for current SF19 independently of the E330
intersection. Where E330 lacks common support, report the missing
results and which peer pools fell below 20 effective sides. Never
fill a missing score with the account. Check every supported E330
method against its public contextual calculation. Include the number
of exact account matches, negative changes and gains of 300 or more.

## Decision and limits

Require every SF19 self-review to match every focal first choice
and attain RMS quality 100. Require support for all six below-2000
headers and positive displayed movement in every supported self
review there. Describe cross-build agreement and changes at higher
ratings separately. Report how many SF18 lines receive a lower RMS
estimate than E313 on SF19 review. No minimum target for the Elo of
a machine. A regression pass cannot identify a user's engine,
predict account strength, prove exceptional play or test the browser.
No retuning or selection.

Run historical D001 D002 training preflight and source permission,
verify protocol, code and artifact digests, pinned legal reconstruction
and receipts. Two independent processes with an exact committed
export. Compare all results byte for byte. One CPU per run. Pilot
the first SF19 scenario, cap estimated duration at 30 minutes and
retained output at 4 MiB. Keep environment and timings separately.
