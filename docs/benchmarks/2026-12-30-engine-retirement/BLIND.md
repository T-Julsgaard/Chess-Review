# Local blind review of chess performances

2026-12-31 · Research tooling only · Tested on synthetic moves

The [preparation and scoring tool](../../../scripts/bench/engine-blind.mjs) turns a coordinator's anonymous pairs into separate, self-contained reviewer pages. The [page template](../../../scripts/bench/engine-blind.template.html) needs no server, accounts or network. Nothing in this kit contacts a reviewer. No human judgments or performance improvements are reported here.

The questions are intentionally separate. **Cleaner** compares mistakes in two excerpts. **Exceptional** asks whether each performance on its own was unusually strong, ordinary, unusually poor or too difficult to assess. A pair can have a cleaner side while neither side stands out. A favorable position alone does not establish exceptional play.

## Coordinator checklist

1. Decide how to sample games before seeing the answers. Freeze the population, selection rules, sample size, comparison methods, exclusions, assignment count, completion deadline and interpretation of missing votes. Keep the selection record, source identifiers and method predictions outside the reviewer packet. Preserve tool hashes, a packet hash and the generated order key privately.
2. Use the approved study launcher for real material. Its data admission and local-use checks must run before packaging. The generic helper validates chess and packet structure only. It cannot grant access, check licenses or establish permission to distribute derived material.
3. Match target decision counts and, where possible, playing conditions and opportunity difficulty. Avoid reusing the same players or sequences across comparisons. Predefine any exceptions. Include controls and ordinary cases alongside expected extremes. A sample chosen for disagreement cannot estimate a population improvement rate.
4. Cut each excerpt before a result or obvious terminal sequence. Use standard-start moves only. Exclude identifying tags and annotations. The validator rejects detectable game endings, including checkmate, stalemate, insufficient material, threefold repetition and the fifty-move rule. Resignations, time losses and obvious eventual outcomes may remain inferable from play.
5. Prequalify reviewers who can independently judge tactical and positional choices without assistance. Check independence outside the page. Allocate one slot per person before any inspection. Keep novices and anyone who has seen the study in practice mode. A separate practice batch avoids exposing the actual review sample.
6. Keep the key, original packet and prediction files private and separate from reviewer pages. Only the assigned page belongs in any authorized review session. A page contains reconstructible chess positions and moves. It is local and anonymized, not encrypted. External distribution requires separate permission and an appropriate data grant. No distribution is part of these instructions.
7. Collect complete responses under the frozen rules before opening agreement or linking votes to predictions. Report invitations separately from generated slots, actual response counts, practice exclusions, recognized pairs, insufficient evidence and unresolved votes. Preserve the denominator. Avoid repeated selection, relabeling or reviewer replacement based on outcomes.

## Synthetic walkthrough

Run from the repository root with Node.js 26 or another runtime supporting ESM and `import.meta.main`. A standalone synthetic example follows. Save it as `scratch/blind-demo.json` in an existing local scratch directory for the walkthrough.

```json
{
  "version": 1,
  "batch": "demo-01",
  "pairs": [
    {
      "id": "p01",
      "a": { "side": "w", "moves": ["a2a3", "h7h6", "h2h3", "a7a6"] },
      "b": { "side": "b", "moves": ["b2b3", "g7g6", "g2g3", "b7b6"] }
    }
  ]
}
```

These deliberately short sequences test navigation. They offer little basis for judging skill. Use **Practice** when trying the interface. Keep demonstrations separate from actual study files.

```sh
node scripts/bench/engine-blind.mjs prepare scratch/blind-demo.json scratch/blind-demo-kit 2
```

The output directory must be new and its parent must exist. The command writes `private-key.json`, `reviewer-01.html` and `reviewer-02.html`. Each run randomizes assignments. Regenerating a kit changes the key and makes earlier responses incompatible. Keep the initial kit intact. Files are created exclusively, with restrictive mode bits where the filesystem honors them. Use a private, access-controlled folder on Windows.

Packet fields are exact. Batch and unique pair IDs accept 1–64 ASCII letters, digits, underscores or hyphens. Use opaque IDs. A batch contains 1–500 pairs and 2–24 reviewer slots. Each side is `w` or `b`. Each line contains 1–512 lowercase legal UCI plies from the standard starting position, including promotion suffixes when necessary. Both members must offer the same positive number of nonforced decisions to their indicated players. The tool rejects an identical same-side move sequence within a pair. It cannot detect all reused games or correlated excerpts.

The guarded launcher can import the synchronous helpers without triggering command-line actions.

```js
import {prepare, score} from './scripts/bench/engine-blind.mjs';
prepare(approvedPacket, newOutputDirectory, reviewerCount);
const report = score(privateKeyObject, completedResponseObjects);
```

The runtime uses the adjacent HTML template, the repository's `lib/chess.js` and built-in Node filesystem, path and randomization functions. It performs no engine searches.

## Reviewer experience

Open the assigned HTML directly as a local file. Choose **Independent review** only if selected for that role and able to assess the excerpts without help. The independence checkbox must also be checked. All other combinations produce practice responses.

* Both excerpts must be stepped through to the end before judgments unlock. The assessed player faces the bottom of each board. Green notation marks decisions with alternatives. Use **Back** and **Next move** to inspect a position again.
* Evaluate each player separately. For exceptional judgments, select a representative decision from that player's nonforced moves. Selecting it returns the board to the position after the move. Choose **Too little evidence** when the line cannot support a judgment.
* Compare avoidable mistakes, accounting for their consequences. **Similar** means enough information to judge them alike. It differs from **Too little evidence**. If an excerpt is familiar, flag the whole pair for exclusion.
* **Confirm pair** locks the answers for that pair. **Save progress** downloads a checkpoint after at least one pair is confirmed. Reopen the same assigned page and load that file to resume. The current unconfirmed pair restarts. No browser storage or remote backup is used.
* On completion, download the response JSON and verify that it was saved. The page never transmits it. Browser download settings and close warnings vary. A close warning does not guarantee a completed download.

The page includes only the reviewer's random token, their shuffled excerpts, the focal side, legal decision indices and board frames. It omits original batch and pair IDs, canonical order, reviewer names, ratings, engine analysis, comparison methods, game headers and final results. The order key stays outside the page. A person who knows the source games may still recognize them.

## Scoring and interpretation

Use the original key and the final files from the same kit. For the demo, replace the example response paths with your saved filenames.

```sh
node scripts/bench/engine-blind.mjs score scratch/blind-demo-kit/private-key.json scratch/responses-one.json scratch/responses-two.json
```

The command writes JSON to standard output. Invalid input produces an error and a nonzero exit. Duplicate or unknown tokens, incomplete responses, unexpected fields and missing or invalid supporting moves are rejected. Only one response per slot is accepted in a scoring run. Anonymous tokens bind a response to a slot. They do not authenticate a person or prevent manual edits. A coordinator must handle identity, duplicate participation, integrity and eligibility separately.

| Output | Interpretation |
| --- | --- |
| `invited`, `received`, `qualified`, `practice` | Generated slot count, completed files, experienced self-declared independent reviewers and other completed files. Generated slots do not prove anyone was contacted. |
| `overview` | Pairs with no eligible votes, both orders observed, cleaner consensus counts over pairs and exceptional consensus counts over both members. |
| `reviewers` | Anonymous slot, eligibility, recognized count, displayed A and B choices, ties and insufficient counts. Left and right mean displayed A and B even on stacked screens. |
| `pairs[].ratings` | Eligible, unrecognized canonical votes, anonymous slot, canonical member displayed first, judgments and supporting ply indices. Ply 1 is White's first move. |
| `pairs[].consensus` | Separate conclusions for cleaner and each member. Unresolved covers absent, conflicting or order-dependent votes. |
| `agreement` | Pooled comparison counts, exact agreement, same- and opposite-order summaries, and pairwise reviewer statistics. |

A/B assignments are counterbalanced to within one per pair and per reviewer. Pairs are independently shuffled for each slot. The key restores canonical labels. A consensus requires a strict majority of all eligible unrecognized votes on that question, **with the winning label supported under both orders**. This implies at least two agreeing reviewers. Explicit insufficient judgments count in the denominator and can form consensus. Unresolved remains distinct. With two reviewers, disagreement or a missing vote leaves the question unresolved.

* Cleaner labels are `a`, `b`, `tie`, `insufficient`. Each member receives `good`, `ordinary`, `bad` or `insufficient`. Practice and recognized responses contribute no canonical labels. Supporting plies provide an audit trail and do not determine agreement.
* Exact agreement includes insufficient judgments. Judged agreement considers only comparisons where both reviewers supplied substantive judgments. For each exceptional category, positive agreement uses twice the number of joint positive labels divided by that quantity plus the number of one-sided positives. A large number of ordinary decisions alone cannot make this measure look good.
* Each reviewer pair also receives unweighted nominal Cohen's κ including insufficient as a category. Exceptional judgments pool both members after restoring canonical order. Undefined denominators produce `null`. No shared eligible cases means no dyad entry. Consensus, agreement and reliability do not establish which chess judgment is correct.
* The pooled summaries count reviewer pairs. Cases with more retained votes therefore contribute more comparisons. Related games, repeated reviewers, both sides of one pair and rare positives are dependent. Report category counts and disagreement examples alongside any aggregate. Predefine how to handle low support and how to quantify uncertainty at the game or player level in the guarded analysis. Inspect systematic A/B preference and loss of coverage before interpreting method differences.

## Verification

```sh
node --check scripts/bench/engine-blind.mjs
node --test --test-concurrency=1 scripts/bench/engine-blind.test.mjs
```

The [synthetic test suite](../../../scripts/bench/engine-blind.test.mjs) uses the repository's jsdom development dependency and temporary files. Eight checks passed locally. They cover packet validity and terminal rejection, balanced odd/even assignments, malformed keys, canonical scoring, CLI round-trips, exclusions and order-dependent majorities, invalid or duplicate responses, and an interactive page run through checkpoint, resume and final export. Controlled assertions cover perfect agreement, complete disagreement and undefined κ. No test response represents a participant. The DOM check exercises behavior without a network or a real browser's layout and download prompts. Test the final page locally in the intended browser before scheduling a review.
