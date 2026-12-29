# E283 · Progress

2026-12-29. [Protocol](plan.md) fixed. No runtime edits.

- Missing clocks — evaluating bounded timing and an independent path.
- Perfect and equivalent play — evaluating credit and decision evidence.
- Support boundaries — replace cross-method fallback in a prototype.
- One-game performance — review a separate peer comparison and move evidence.
- Rating extremes — reserve targeted games and report any unresolved limits.

**Development freeze.** 420 D005 games, 840 distinct accounts. Model code
78f4a3f4. Both engines chose 2× representation of outer-band training
sides. Over 900 development games this cost 3.8 / 3.4 points of overall
MAE compared with unweighted fits while reducing the mean of low and
high band errors by 32.4 / 32.3. See development.json and train.json.
No D005 scores opened. Next finish both passes, verify and commit the
raw inputs, then compare the frozen selections on the fresh sample.
