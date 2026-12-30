# F044 · Identical moves, different rating questions

2026-12-30. [E300](../experiments/E300-browser-ratings/RESULT.md)
observed shipped estimates on controlled lines twice in isolated
Chrome. All 34 untimed observations agreed. No runtime changes.

1. An SF18 line got 3150 from SF18 Moves only and 2600 from
   SF19 Moves only. One build following its own top choices
   does not guarantee agreement with the other.
2. A 3200 header and an unrated bot sheet both fell back to
   Moves only. The actual method was in the DOM. Explain
   missing ratings and insufficient peer support separately.
3. At 1500, the SF19 peer route displayed 1600 for a deliberately
   poor 12-decision loss. The two-decision mate still received
   peer estimates on both engines. Distinguish reliable evidence,
   limited evidence and actual rating. Investigate these cases
   before changing performance estimates.
4. Switching into Moves only on SF18 can require fresh analysis.
   Avoid mandatory new searches for a performance explanation.

This is a diagnostic on controlled inputs. It cannot identify
the original user's review. The [independent sample](F043-independent-ranks.md)
covers a different population and purpose.
