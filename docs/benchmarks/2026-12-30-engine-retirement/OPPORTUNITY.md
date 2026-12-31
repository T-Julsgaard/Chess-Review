# Same result, different opportunities

2026-12-31 · Synthetic stress test · Research only

## Question and protocol

Can a review distinguish a guaranteed win from a win that depended on an opponent missing a drawing move? Can it describe an immediate mate that was available without penalizing a different move that still forced mate?

This exploratory protocol was recorded after composing the positions and before engine measurement. Use [the composer](../../../scripts/bench/engine-opportunity-compose.mjs) and [the runner](../../../scripts/bench/engine-opportunity.mjs) from the repository root.

```sh
node scripts/bench/engine-opportunity.mjs --prove-only
node scripts/bench/engine-opportunity.mjs --both
```

By default the second stage runs SF19 Lite only. The `--both` option adds SF18 Lite. Add `--fixtures` for all composed continuations and `--detail` for per-decision scores. Only synthetic diagrams and locally pinned engines are used. No game data, learned parameters or tablebases enter these checks.

### Matched lines

The composer puts Black's king on a1 through d1, White's king two king steps away and a white queen on each remaining square in turn. White moves first. Exclude positions with either king in check. In each admissible diagram retain the first matching pair of continuations, in chess.js move order. Match on all of the following.

* Both lines start from the same position, have two nonforced decisions by White and share the same Black king reply.
* The safe queen move forces mate on White's next turn after every legal reply.
* The risky queen move gives Black a legal queen capture leaving bare kings. Every noncapture permits mate next turn.
* In the selected continuations Black misses the draw. Both lines end in checkmate after exactly three plies with an identical final FEN, including the move counters.

The runner independently replays the proof through the public chess.js API, including every legal Black reply and a mating continuation where required. Both the composer and checker rely on chess.js for legality. No engine defines the correct label. The starts are composed diagrams, with no claimed history before the diagram. The 104 qualifying roots include 58 without an immediate mate, 42 with one and four with two. The count is fixed before scoring. Similar positions share motifs and offer little independent information about players.

### Scoring

Use both repository-pinned single-thread Lite builds at full strength with WDL, one worker per build, SF19 at 20,000 nodes with 32 MiB hash and SF18 at depth 16 with 16 MiB hash. Each search resets the game and clears hash. Replay all moves from the original diagram. Reject malformed, illegal or mismatched scores. Re-search a mismatched exact principal variation restricted to the returned move. Search timeouts are ten seconds.

Measure only White's decisions. Use separate root-restricted searches for tested alternatives other than the top choice. Use the public expected-points calculation from WDL or mate score. The top choice gets zero loss. Other losses are the nonnegative difference in expected points. Compare the first decision and mean quality over both White decisions with the maintained `ratingGameQuality` formula. This statistic is neither displayed accuracy nor an inferred account rating.

Compare every immediate mate to the safe move that forces mate one turn later. Record both expected-points ties and literal 1000/1000 win entries in WDL. Check whether equivalent immediate mates keep full credit. Separately test a description built from the starting board and played move only. It checks immediate mate availability, checkmate delivered, an immediate capture drawing by insufficient material, or a mating finish after every reply. Otherwise it abstains. Include an ordinary start-position control. Its tests are synthetic functional checks, not a held-out evaluation.

## A concrete position

White has a king on a3 and queen on e2. Black has a king on b1. White to move.

| Play | What was available |
| --- | --- |
| 1. Qd1# or 1. Qb2# | Either move is immediate mate. |
| 1. Qc4 Ka1 2. Qc1# | White could have mated immediately. This line still guarantees mate on White's next turn. |
| 1. Qc2+ Ka1 2. Qc1# | White wins in the recorded continuation, but Black could instead play 1…Kxc2 and draw with bare kings. |

The two longer lines have the same finish. One **relied on Black missing a draw**. Merely delaying a win and giving the opponent an escape are different chess events.

## Findings

**Both builds distinguished guaranteed wins from wins that relied on a missed draw in all 104 matched cases.** Both tied immediate mate and a slower forced win on all 46 direct comparisons. That tie is correct for the outcome. It leaves out a useful fact about the shortest finish.

| Check | SF19 Lite, 20,000 nodes | SF18 Lite, depth 16 |
| --- | ---: | ---: |
| Searches completed | 567 | 568 |
| Safe first move received full credit | 104/104 | 104/104 |
| Safe first move scored higher than allowing the draw | 104/104 | 104/104 |
| Safe two-decision line scored higher | 104/104 | 104/104 |
| Both final mating moves received full credit | 104/104 | 104/104 |
| Expected points lost by allowing the draw | .501–.5265 | .500–.501 |
| Quality over two White decisions, safe line | 100 | 100 |
| Quality over two White decisions, risky line | 73.675–74.950 | 74.950–75 |
| Exact mate in one at root and mate in two for the safe alternative | 46/46 | 46/46 |
| Immediate and slower forced mates both had WDL 1000/0/0 | 46/46 | 46/46 |
| Two immediate mates both retained full credit | 4/4 | 4/4 |

No exact principal variation recovery was needed. Search counts differ because a choice already selected as best requires no restricted search. The risky option objectively gives up half a point under best defense. Small deviations from .5 in WDL-derived losses are engine estimates. The larger numerical penalty on some SF19 cases does not establish a stronger build or better calibration.

### Feedback worth testing

A separate factual description can add information where WDL saturates. The prototype confirmed the immediate mates, the 104 guaranteed finishes and the 104 drawing captures from the board and chosen move alone. In all 46 positions allowing immediate mate, the safe two-move continuation differed from the top move. Using exact agreement with a single engine move as the measure of success would have failed those choices, along with one of two equally fast mates on each of four boards.

For the example above, a useful description after Qc4 would be “Qd1 or Qb2 would have ended the game immediately. Your move still forced mate next turn.” After Qc2+ the key feedback is “Black could have captured the queen and drawn.” These are observations about the position. Preserve full outcome credit for the slower forced finish and avoid turning mate speed into a strength bonus.

After the paired run, additional checks covered a stalemate, a move that permits a mating finish against only one of two replies and the same three facts with Black attacking. The first two cases must abstain from a guaranteed-mate claim. The starting-position control also abstains. These checks are separate from the comparison denominators.

The examples are short queen endings intentionally selected to make these distinctions provable. The risky move changes Black's opportunities by design. Only the initial opportunity, selected reply, decision counts and result are matched. The descriptive detector checks a narrow set of facts and does not resolve other draws, longer wins, repetition history, positional pressure or practical difficulty. Full reply enumeration may cost time on complex positions. No runtime, scoring, rating or product change follows from this experiment. Blind human judgments and broader independently selected cases would be needed to assess usefulness.

## Independent browser check of the local reviewer

The [browser smoke test](../../../scripts/bench/engine-opportunity-browser.py) exercises the existing [blind reviewer](BLIND.md) without opening any real assignments. Run with Python, Playwright and an already installed local Chrome or Playwright Chromium.

```sh
python scripts/bench/engine-opportunity-browser.py
```

On Windows the script detects the standard Chrome installation. Elsewhere set `CHROME_PATH` to an installed executable if needed. No installation, network access or running browser session is required by the test. It prepares a two-pair synthetic kit in a temporary directory, opens one practice assignment in a separate headless browser profile with page networking offline, verifies replay and supporting-move gates, downloads a checkpoint, resumes it, flags an excerpt, downloads the final response and runs the scorer. It verifies that the practice file contributes no eligible votes. The temporary kit is removed on exit.

**Passed in Chrome 159.0.8154.113.** At 1280 × 900 the boards were side by side. At 390 × 844 they stacked. Both layouts had square boards, the expected pieces and no horizontal document overflow. Both downloads succeeded. No page errors or external page requests were observed. These automated layout checks do not establish visual quality, accessibility, behavior under other browser policies or the reliability of human judgments. No participant was contacted.
