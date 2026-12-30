# Feedback when both lines look lost

2026-12-31 · **Test selective neutral feedback with reviewers. Keep current production scoring and labels unchanged.** All four rules found the same five questionable Excellent labels in the actual 19 Lite searches on constructed boards. Their differences emerged when we supplied misleading scores on purpose. The simplest rule also removed praise for sound resistance in those controlled checks.

Suggested text when the evidence is limited and a concrete capture is available

> **Hard to judge**
>
> The engine gave both lines zero expected points. Your opponent could take the queen.

The wording describes the evaluation and a legal option. A player can still win or draw against a person. The overlay never declares an extra mistake, awards points or alters the stored classification. There is no UI implementation.

## Exploratory plan before classification

The [previous comparison](GAME-QUALITY.md) exposed praise for an unprotected queen check in an already-lost position. Test a read-only wording overlay on completed move labels. Do not change any scores, statistics, ratings, engine budgets or saved reviews. All test positions are synthetic. Record every outcome, including unsupported examples. No fitting or production changes.

Compare these nested rules.

1. **Zero expected points.** Start with a completed nonforced, non-top Excellent. Require exact primary scores in centipawns, no mate, and both WDL triples exactly 0 wins, 0 draws and 1,000 losses. Never use separate rating observations.
2. **Large loss.** Additionally require the best score at most −500 centipawns and a drop of at least 150 centipawns from the mover's perspective. These are exploratory cutoffs, independent of the app's accuracy formula.
3. **Exposed piece.** Additionally require a noncapturing queen or rook move, a legal direct capture of that same piece and bounded voluntary material-offer evidence from the existing classifier. Withhold on uncertainty. Check up to 32 legal replies for immediate tactical resources. Keep existing feedback if a reply draws or allows mate in one. Preserve the existing label if this screen exceeds its reply limit. No second Stockfish search.

Compare against four moving-piece exposures, two checking offers and two quiet pawn captures of an offered piece. Protect controls for practical mating and stalemate traps, a genuine mating sacrifice, a capture, a routine resistance move, a minor piece, a near-equivalent move, the engine's first choice and a forced reply. Reflect each in color. In the controlled stress test, assign identical hypothetical loss scores to unrelated legal positions to isolate the rule, including deliberately misleading engine evidence. Evaluate false suppressions against these prespecified preservation cases. They are software checks, not human judgments.

Separately replay the earlier complete synthetic classifier harness including actual two-line Brilliant verification and exceptional tactics. Run the new exposure and rescue boards with both actual pinned Lite builds where possible. Record whether the trigger is eligible before computing coverage. Do not count an existing negative label as a new correction. The plan follows inspection of legal moves and the previous report. The queen check is a known example. No independent prevalence or accuracy claim follows.

### Amendments

The initial legal check found that the quiet rook offer allowed an immediate pawn recapture. Before scoring, move the defending pawn from c2 to c3 and reflect the change. The original board did not qualify as an uncompensated capture.

After the controlled panel, construct a separate two-knight sacrifice forcing mate one turn beyond the one-move rescue screen. Test it against all three rules under the same artificially pessimistic inputs. As a sensitivity check, add a fourth rule that withholds the overlay if a direct capture allows any immediate check. This additional rule was designed in response to that board. Report it separately.

## What the real engines returned on synthetic boards

Run the earlier [game-quality harness](../../../scripts/bench/engine-game-quality.mjs) unchanged on its 22 boards per build, including the actual targeted second-line checks. Use the same shipped UCI parser, scoring coordinator and classifier for ten additional boards per build, with a Node transport in place of browser workers. 18 uses depth 16 and Hash 16 MiB. 19 Lite uses 20,000 nodes and Hash 32 MiB. Both use skill 20, one line and exact best/played scores. Ten-second cap per fresh paired operation. No human games or account-level data are involved.

| Major-piece exposure | 18 labels, White / Black | 19 Lite labels, White / Black | 19 Lite neutral suggestions |
|---|---|---|---:|
| Queen check from the earlier example | Blunder / Blunder | Excellent / Excellent | 2 |
| Rook check | Blunder / Blunder | Good / Excellent | 1 |
| Quiet queen offer | Blunder / Mistake | Inaccuracy / Inaccuracy | 0 |
| Quiet rook offer | Mistake / Mistake | Excellent / Excellent | 2 |

Each direct capture on these eight boards can take the offered piece without an immediate return capture. There is a legal alternative avoiding that direct loss. No legal opposing reply allows immediate mate or ends in a draw. This short proof cannot rule out compensation several moves later.

* **19 Lite.** Each rule selected five of 32 labels, all five Excellent labels on the target boards. The other three target boards retained Good or Inaccuracy. Good may also be misleading, but extending the rule needs separate review. Three selected examples came from new boards. Two were the known issue and its reflection.
* **18.** None of the 32 labels changed. All eight targets already had negative labels. This does not establish that the negative verdict is always appropriate.
* Neither build changed a label on any of the other 24 boards. These included six Brilliant results per build, four verified Best results and the mate cases. In one practical setup, taking an offered queen would immediately stalemate the attacker. Both builds labeled that move Brilliant in both orientations. This proves a drawing resource if the opponent accepts that way, without determining every continuation.
* All rules agreed on this panel. That neither validates every suppression nor demonstrates a need for the extra safeguards. Ratings, game accuracy and player-level exceptional performance cannot be evaluated from one-position examples.

## Stress test with deliberately artificial evaluations

Feed the real classifier the same pessimistic values even when the legal board shows a resource. Use −1500 cp for the hypothetical best move, −1800 for the played move and [0, 0, 1000] for both WDL triples. The near-equivalent control instead drops 10 cp. A top or forced move receives the same score twice. A non-top control uses another legal first choice. Neither the controlled first choice nor those synthetic scores are claims about chess strength.

| Proposed rule | Target exposures selected / 8 | Preservation controls changed / 18 | Additional sacrifice changed / 2 |
|---|---:|---:|---:|
| Zero expected points | 8 | 14 | 2 |
| Also require large loss | 8 | 12 | 2 |
| Also require exposed piece and short rescue check | 8 | 0 | 2 |
| Also preserve checks after acceptance | 8 | 0 | 0 |

Counts are per build. Both classifications produced the same table. Each control includes both colors, which are related cases. A false suppression here means changing feedback on a control marked for preservation in advance. It is not a measured error rate among real players. The first 18 controls include alternatives that could lead to immediate mate or stalemate, a sound queen sacrifice, a capture, ordinary resistance, a minor-piece move, a near-equivalent move, a top choice and a forced reply.

The follow-up showed a gap in the short rescue check. After Qg8+ Rxg8, Ndf7+ forces Rxf7 and then Nxf7 mates. The initial capture and the rook recapture are each the only legal reply. Looking only for mate immediately after accepting the queen misses the second knight. The fourth rule protects the combination because a check is available after acceptance. This deliberate stress case uses false scores to test resilience. The fourth rule could also withhold a useful message when a harmless check exists. Longer quiet resources and repeated checks remain unresolved.

## Limits and next step

The [isolated runner](../../../scripts/bench/engine-lost-feedback.mjs) checks the board through the extension's existing bounded offer detector. It also checks legal responses, conservatively skipping boards with more than 32 replies. The one-root setup has no prior repetition history. Earlier results are read through a fresh replay, without editing the earlier benchmark. The candidate reads the primary score pair and final label. It does not launch a new engine search. The benchmark itself searches to supply those inputs.

The full comparison reproduced its counts and per-position outputs on repeat. For 80 warm calls to the candidate on the eight eligible exposure controls, this desktop took a median 3.29 ms and a maximum 6.62 ms. This includes the material and reply checks on prepared inputs. It excludes preparation, classification, engine time and UI work. It does not establish a worst-case bound or total review time.

Before any rollout, measure coverage on approved full games using final labels, not just the initial score bucket. Review examples blind, including missed counterplay, non-obvious sacrifices, perpetual checks, failed defenses and positions where opponents might still err. Ask whether neutral text is more helpful than the original label. Include the same move in both versions in independent randomized reviewer groups. Check false suppressions for beginners and intermediate players separately. Test the cost on slower machines and avoid redoing the board check during every UI refresh. These results do not authorize a promotion.

## Reproduce from the repository root

```powershell
node scripts/bench/engine-lost-feedback.mjs --controlled-only --details
node scripts/bench/engine-lost-feedback.mjs --time-controls
```

The first command requires no engine. The second runs the full comparison serially. The additional `--skip-replay` option excludes the earlier 22 boards per build. The program tests 30 preservation conditions including invalid or missing scores, ambiguous evidence, other grades and mate outcomes. The JSON labels the four nested variants `broad`, `large`, `guarded` and `cautious`. Only the last returns proposed text.
