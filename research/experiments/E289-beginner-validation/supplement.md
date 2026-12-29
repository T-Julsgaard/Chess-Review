# E289 · Prospective sampling comparison

2026-12-30. Added after the frozen [D006 development check](development.json)
and before the first D009 test or any inspection of its labels, during
blind searches. The original 20,000 training sides include only 216
below 800. The ordinary validation set has four. The Brier loss of
the new score exceeded the training prevalence baseline on this
shifted validation mix. Keep the first candidate and every original
threshold unchanged.

Test a second fit of the same model with additional disjoint beginner
games. No change to boosting settings, correction formula, decision
rules or thresholds. This measures the effect of targeted sampling
including the changed class prior. A score trained this way is not an
estimate of prevalence. Report how often it pushes predictions too
low, including effects on ordinary players.

## D010

Use the same guarded D001 fragments and D009 exclusions plus all D009
games and people. Scan eligible D009 metadata (normal finishes, draws
allowed, both below 2500, no BOT title, ratings within 200), visit in
SHA-256 order of E289-train: plus ID. Take up to 1,000 games with
lower rating below 800, then 700 with lower rating 800–999. Skip
illegal and short games. No repeated account. No substitution.
Both sides enter training. Never use D009 labels in fitting. Only
the sampler and admission may use D009 identifiers to verify exclusions.
No Stockfish calls. Expect under 10 minutes per fit or replay and
under 20 MiB of new data. Bind raw locators, inputs, code and hashes.
Reuse the separate D006 ordinary validation group, no model selection.

Apply both original strength comparisons and guards to this second
fit as well. Always report both, with no best-of-two selection. Use
a second, more conservative family of **11** intervals for decisions
across the original nine and the two additions. Retain the original
nine intervals and show any difference in conclusions. No additional
model, tuning or promotion from this panel. Follow the [original
plan](plan.md) for all remaining comparisons.
