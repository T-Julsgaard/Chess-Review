# E396 · Can agreement across three games protect the current estimate?

2027-01-01. Development and feasibility only. Freeze before testing.
[E395](../E395-repeat-harm/RESULT.md) found repeated harm when switching
to direct. [E370](../E370-repeat-confirmation/RESULT.md) required two
three-game fits to support a downward revision of the three-game mean.
Here use only three games. Compare to the current **single-game** SF19
Moves only estimate, with the exact rating before game three as target.
This is a postgame estimate of strength, never a measure of game quality.

## Evidence and comparisons

D001 D002 training preflight, pinned E281 source. Reuse E392's D025
June fit admission with roster, order, time control, both accounts,
calibration exclusion before decoding, E315 and E321 reconstruction,
E346 fold counts and E383 first-game parity. No fitting or searches.
All 10,000 general triples, plus separate supplemental groups selected
by starting band (76 and 369). Group general players by game-three
rating below 800, 800–999, 1000–1399, 1400–1799, 1800–1999 and
2000–2499. Report all, under 2000, and a starting-band sensitivity.
Keep supplements out of the feasibility calculation and main decision.

Let S be the published SF19 Moves only output on game three and B1,
B2, B3 the three E315 direct scores, in increasing start order, from
the same time control. The cap C is min(S, max(B1,B2,B3)). Compare
to unchanged S, unrestricted B3 and the game-three cap min(S,B3).
No information from the future or the account goes into any rule.
Never mix versions or use the cap with missing, unordered or
incompatible evidence. Leave S unchanged in that case. These games
are selected from an archive. Availability in saved reviews and any
runtime costs are unknown.

Score exact and displayed estimates against the literal game-three
rating. Display rounds to the nearest 50 after clamping to 0–5000.
Count changes, improvements and harms, further downward moves from
at or below target, additionally protect ties to the rounded account,
crossings, absolute harm of at least 100 and overshoots of at least
300. Separate new and prevented harms versus the single cap. Require
at least half the positive unrestricted B3 gain in **each** beginner
band, a positive gain on both scales, no average loss in either
intermediate band, 1800–1999, under 2000 or overall, and no further
cuts or rounded ties lowered on either sample. Fewer than 75 general
players in any required band leaves safety unresolved. No new panel
or promotion even if all checks pass.

## Is a more cautious version worth fitting?

Before considering smaller reductions, give this whole family every
advantage. For row i define m = (S−B1,S−B2,S−B3). Consider a raw
downward change f(m) between zero and max(0,min(m)), nondecreasing
in each coordinate with the others fixed. No symmetry assumption.
For every row j with S at or below target, protection requires
f(m_j)=0. Thus if m_j ≥ m_i coordinate by coordinate, row i cannot
move at all. Equal margins count. Use exact score comparisons.
Compute a second, more permissive bound requiring dominance in S
as well. This allows correction size to increase with S at equal
margins. It does not cover every possible use of S.

Ignore all other protections, give every unblocked row its own
best hindsight answer between C and S, and allow arbitrary choices
independent of other rows. Raw optimum clamps the target to [C,S].
Grid optimum clamps the rounded target to [display(C),display(S)].
Report these optimistic gain ceilings by band against the same
half-gain requirement, plus an unrestricted per-person ceiling with
no dominance blocks. If a ceiling fails, that class cannot satisfy
all checks on this sample. A passing ceiling cannot certify any
policy. Do not select thresholds after seeing results.

## Reproduce

~~~powershell
$d = 'research/experiments/E396-history-cap'
node --test --test-concurrency=1 "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

Two independent clean exports of a frozen source, one CPU and
6 GiB Node heap, expected 1–3 minutes each. Stop on mismatch or a
stage exceeding 15 minutes. Keep receipt, input, scientific record
and aggregate hashes identical, under 8 MiB per pass. To interrupt,
stop the command and rerun both short exports at the same revision.
No player-level outputs or changes to the extension.
