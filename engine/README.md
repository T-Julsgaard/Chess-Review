# Bundled Stockfish engines

All engine code and evaluation networks are bundled. Nothing executable is downloaded at runtime.

| Engine | Purpose | Official files | Release |
| --- | --- | --- | --- |
| Stockfish 18 NNUE | Optional build and basis for the accuracy formula | `stockfish-18-lite-single.js` / `.wasm` | [18.0.0](https://github.com/nmrugg/stockfish.js/releases/tag/v18.0.0) |
| Stockfish 19 Lite | Default review engine | `stockfish-19-lite-single.js` / `.wasm` | [19.0.0](https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.0) |

18's files are named `stockfish-nnue.js` / `.wasm` locally. Both pairs are byte-for-byte
official release assets, with SHA-256 checksums and original download URLs recorded in
[`checksums.json`](checksums.json). Run `npm run verify:engines` to verify them.
`.gitattributes` preserves the original loader bytes.

The single-threaded builds work without cross-origin isolation. The extension already
parallelizes positions across independent workers, so additional multithreaded variants
would duplicate engines and require a different deployment setup. The supported
builds can fall back to each other if startup fails. If neither works, analysis offers Retry.

Both bundled engines are Lite builds. A review uses one build throughout. The default
SF18 search uses depth 16 and Hash 16. SF19 Lite uses 20,000 nodes and Hash 32
for scoring, even if the depth setting for alternatives or live analysis changes.

With two lines (default) or three, the same review workers search alternatives at
the selected depth with MultiPV and Hash 16. The review finishes after those
checks so Great moves are available at first save. Numerical scores still come
from the calibrated single-line search. Saved reviews can reuse valid lines
and fill missing ones. One line skips the full alternatives pass. Separate
sacrifice checks for Brilliant can continue after the review finishes.

Both builds use the same published accuracy formula, fitted on SF18 centipawn
and mate scores. Move labels still use separate outcome curves. **Performance**
compares SF18 accuracy or SF19 weighted root mean square move loss with
similarly rated players. **Strength** estimates Lichess blitz strength without
using account ratings. The review chooses its rating models from the actual
engine evidence, including on fallback. SF19 reuses its primary search.
SF18 collects extra scores when required for Strength or a missing peer group.
Switch engines in Settings. Accuracy shows Performance as Estimated rating. Advanced shows Strength. See the
[public method](../tools/calibration/PUBLIC_METHOD.md) and
[paired migration check](../docs/benchmarks/2026-12-30-engine-retirement/README.md).
Saved engine preferences migrate to supported builds and invalidate incompatible
cached evaluations.

## Sources and licenses

Stockfish.js by Nathan Rugg (nmrugg), copyright 2026 Chess.com, LLC, under GPLv3:

- [18 source and build instructions](https://github.com/nmrugg/stockfish.js/tree/v18.0.0)
- [19 source and build instructions](https://github.com/nmrugg/stockfish.js/tree/v19.0.0)
- [Upstream license](https://github.com/nmrugg/stockfish.js/blob/v19.0.0/Copying.txt); included as [`../LICENSE`](../LICENSE)
- [Stockfish contributors](https://github.com/official-stockfish/Stockfish)
- 18 lite network: Linmiao Xu (linrock), `nn-9067e33176e`
- 19 lite network/code: [sscg13](https://github.com/sscg13/Stockfish/tree/sf19-1mb), `nn-61e7af4bb97d`

For AMO, include these exact release and source links in Notes for Reviewers; see
[`../RELEASE.md`](../RELEASE.md). No local engine compilation is needed.
