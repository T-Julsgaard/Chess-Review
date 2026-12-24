# Security policy

## Supported versions

Security fixes target the latest published release and the current `main` branch.
Older releases are not maintained separately; please update before checking
whether a problem still occurs.

## Development dependency alerts

The root project uses npm for extension development and tests. The separate
`marketing/video` project uses it for video production. Neither dependency
tree is included in the browser store ZIPs. Dependabot monitors both lockfiles.
Run `npm audit` and `npm audit --prefix marketing/video` to check them independently.

The root overrides keep the following dependencies on patched releases.
Remove each override when all of its consumers accept a fixed version.

- `cheerio-select` and `css-select` request `css-what` 6. The override selects
  [8.1.0 or later](https://github.com/advisories/GHSA-4x64-245j-54h4).
- Cheerio and its parser adapters request `parse5` 7. Use
  [8.1.1 or later](https://github.com/advisories/GHSA-wp8c-jm64-5g84)
  across both the linter and jsdom.
- `addons-linter@10.14.0` pins `semver` 7.8.5. Use
  [7.8.6 or later](https://github.com/advisories/GHSA-rfgr-cjwv-66j6).
- `fx-runner` pins an older `shell-quote` release. Keep the tested 1.12.x
  fixes available to the extension development tools.
- Dependabot #37, #40 and #41 concern excessive CPU use in `domutils` 3.2.2
  when the extension linter parses HTML. The fixes cover
  [node comparisons](https://github.com/advisories/GHSA-pvqx-4ghw-x6gp),
  [searches](https://github.com/advisories/GHSA-qx47-vpjg-465w) and
  [subset removal](https://github.com/advisories/GHSA-42h4-gpjh-8xhf).
  The private workspace in `scripts/domutils-compat` delegates to the official
  `domutils` 4.1.2 package under the npm alias `domutils-patched`. It restores
  the `domhandler` exports that Cheerio's selectors still use. Remove the
  workspace and override when Cheerio and its selectors support the fixed API.

### Previous development updates

- Dependabot #10, [shell-quote command injection](https://github.com/advisories/GHSA-pqg4-j6r4-53mv):
  upgraded from 1.10.0 to 1.12.0 (fixed in 1.11.0).
- Dependabot #9, [source-map-js denial of service](https://github.com/advisories/GHSA-68fv-2mgg-jv7q):
  upgraded from 1.2.1 to the patched 1.2.2 within `css-tree`'s existing range.
- Dependabot #8, [node-forge RSA signature verification](https://github.com/advisories/GHSA-86w9-cpqp-85rv):
  upgraded from 1.4.0 with a local backport to the official 1.4.2 release within
  `@devicefarmer/adbkit`'s existing dependency range. The temporary override,
  installation hook, and patch script have been removed.

`tests/dependency-security.test.mjs` checks rejection of the shell-quote attack
inputs and excessive indexed source-map offsets, alongside valid input behavior.

### node-forge signature verification

`web-ext` brings in `node-forge` through its Android debugging dependency,
`@devicefarmer/adbkit`. This dependency is excluded from both browser store ZIPs.
The [official security fixes](https://github.com/digitalbazaar/forge/blob/v1.4.2/CHANGELOG.md)
released on 2026-10-27 validate canonical DigestInfo encodings, covering cases
that the former nested-element-count backport did not reject. Version 1.4.2 also
preserves PEM decoding of Buffer input after the 1.4.1 security changes.

Regression tests reject nested extra elements, nonempty NULL parameters, and
non-minimal DER lengths while accepting valid RSA signatures, including
AlgorithmIdentifiers with or without NULL. The disposable test key uses a
2048-bit modulus and exponent 3 to exercise the affected verification path.

### Video-production dependencies

Remotion 4.0.551 uses Zod 4.6.7 in both its dependency declarations and
the compiled `@remotion/studio-protocol` bundle. This resolves the
[oversized-collection validation advisory](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)
without the former npm override. Keep the CLI and Remotion versions aligned
when updating. Check embedded dependencies separately from the lockfile.

## Report a vulnerability privately

Use GitHub's **[Report a vulnerability](https://github.com/T-Julsgaard/Chess-Review/security/advisories/new)**
form to send a private report to the maintainer.

If you cannot use GitHub's reporting form, email
**[Thomas@Julsgaard.dev](mailto:Thomas@Julsgaard.dev)** with the subject
**Chess Review security report**. Please do not open a public issue or pull
request containing vulnerability details.

Include, where available:

- The affected extension version or commit, browser version, and operating system.
- A description of the vulnerability and its potential impact.
- Reproduction steps or a minimal proof of concept.
- Relevant logs or screenshots, with personal information and credentials removed.

Please test only with accounts and data you control. Keep details private while
we investigate and coordinate a fix and disclosure with you. Reports are reviewed
as maintainer time allows; there is no guaranteed response or resolution time.

For ordinary bugs, analysis disagreements, and feature requests, use
[GitHub issues](https://github.com/T-Julsgaard/Chess-Review/issues).
For information about data handling, see [PRIVACY.md](PRIVACY.md).
