# Proof Packet Reader

Original editorial archive with an actual native local file input, bounded strict UTF-8 reading, byte and logical line counts, and inert plain-text presentation. Fictional print specimens only.

![Original packet cover](site/art/cover.svg)

## Contents
- [Specimens](#specimens)
- [Run locally](#run-locally)
- [File contract](#file-contract)
- [Counting rules](#counting-rules)
- [Interaction and verification](#interaction-and-verification)
- [Scope and provenance](#scope-and-provenance)

## Specimens

Six canonical pages: home, archive, reader, method, fictional studio and privacy, plus a custom 404. Four original vector studies each open a built-in synthetic text example.

| Packet | Purpose |
|---|---|
| Folio lines | Two proof lines plus trailing empty line |
| Accent marks | Multibyte Unicode, different byte and character count |
| Line breaks | Mixed CRLF, CR and LF separators |
| Literal marks | Angle brackets displayed as text, never interpreted as markup |

## Run locally

Static runtime has no external dependencies. Serve `site/` through HTTP. The browser fixture uses the same project subpath and an existing Chrome binary.

```sh
npm test
npm install --no-save --no-package-lock --ignore-scripts --no-audit --no-fund playwright@1.62.1
CHROMIUM_PATH=/path/to/chrome npm run test:browser
```

## File contract

The native file input selects only one file and carries accept=".txt,text/plain". That attribute is a picker hint, not security enforcement. Before reading, the app checks case-insensitive .txt extension, empty or text/plain MIME hint, integer size 0–32,768 bytes. Other types and larger files are rejected without reading. A browser may supply an empty MIME hint, so content is still checked.

A permitted file's ArrayBuffer is read locally, then its byte length is checked again. Each byte becomes a percent escape; strict decodeURIComponent validates UTF-8, rejecting malformed/overlong/truncated/surrogate/out-of-range sequences. A valid leading BOM is omitted from visible text while retained in original byte count. C0/C1 controls other than tab, CR and LF are rejected. This is a bounded text validation policy, not a malware scanner or proof of file safety.

## Counting rules

Bytes are the original Uint8Array length, including any BOM or line terminators. Logical lines are zero for an empty decoded string. Otherwise split on CRLF as one separator, standalone CR, or standalone LF. A trailing separator adds the final empty logical line. Other Unicode line-like characters are not split. Text is rendered through textContent into a preformatted element, never parsed as HTML, a document format or executable source.

## Interaction and verification

Choose a local synthetic file; status reports loading, success or the rejection reason. The preview, bytes and lines are cleared before a new read. Built-in examples remain available without picking a file. Clear resets picker and visible receipts. A monotonically increasing request version prevents an older asynchronous read from overwriting a new selection or cleared reader. No persistent state, no upload and no promise of secure memory wiping.

```mermaid
flowchart LR
  F[Native file picker] --> M[Bounded metadata]
  M --> A[Local ArrayBuffer]
  A --> U[Strict UTF-8 decode]
  U --> R[Byte and line receipts]
  U --> P[Plain textContent preview]
```

- `site/model.mjs`: metadata guards, exact byte decode, control rejection, line count and four samples.
- `site/app.mjs`: real File object, async version guard, safe DOM writes, reset.
- `tests/model.test.mjs`: exhaustive all 5,461 sequences length0–6 from four ASCII line tokens against independent CR/LF scanner; multibyte/BOM known exact result, invalid UTF-8/control/size/type boundaries; all 65,536 two-byte sequences checked against independent ASCII/UTF-8 range classification.
- `tests/browser.cjs`: actual native file chooser with only synthetic buffers, nullable reset, accept and single-file properties, local file selection, literal text, malformed UTF-8 and control rejection, wrong extension/type, 32 KiB exact and over limit, built-in example and archive, keyboard/select, touch chooser, strict no document overflow; 8 journeys across 320/390/768/1280 and both motion settings. Local GET-only network assertion during interactions and no page errors. 
- Pinned Pages deployment after model/browser tests; independent CodeQL with full JS extraction.

## Scope and provenance

Original code, artwork and synthetic text. W3C File API and WHATWG Encoding Standard are conceptual technical references. The public Framer Arthur Arden listing is broad editorial hierarchy inspiration only, no copied source, assets, fonts or specific design. No actual private data was used in fixtures. Use non-sensitive text samples only. This tool has no storage, account, backend, network upload, analytics, conversion, file execution or security scanner. Hosting provider may have ordinary request logs. See [NOTICE](NOTICE.md), [SECURITY](SECURITY.md), [CONTRIBUTING](CONTRIBUTING.md).

## Verified deployment — 30 December 2026 IST

- [Live reader](https://brajesh31-dev.github.io/proof-packet-reader/bench.html); exact original source [2c1a279](https://github.com/brajesh31-dev/proof-packet-reader/commit/2c1a27916a6b266bde0c5aeffb01e5357bdbd3f7), 36 verified files.
- [Pages workflow](https://github.com/brajesh31-dev/proof-packet-reader/actions/runs/52606517506) verify/deploy succeeded. Logs confirm three Node tests and successful native Chromium fixture command with eight width/motion configurations. Hosted file selection uses synthetic buffers only and exercises original bytes, invalid UTF-8, exact 32KiB limits, file-type rejection, literal preview, reset, and no requests other than local GETs.
- Independent verification of the actual published model checked all 65,536 two-byte combinations against separate ASCII/control/two-byte UTF-8 classes (11,492 accepted), plus 5,461 ASCII logical-line sequences against an independent CRLF scan: 70,997 cases total. Additional BOM (5 original bytes, A plus trailing LF gives 2 lines), 32768/32769 boundaries passed.
- Direct deployed browser verified actual native file input accept=.txt,text/plain and no multiple attribute. Only the original built-in synthetic samples were used in the direct check: Folio lines 16 bytes/3 logical lines; Accent marks 14/2; mixed line breaks 23/4; literal sample 28/1, displayed as plain text with zero child elements. Clear returned blank preview and 0/0 receipts. No private files accessed. Native file selection and invalid cases are covered by the actual hosted fixture, not re-claimed as direct live file uploads.
- [CodeQL](https://github.com/brajesh31-dev/proof-packet-reader/actions/runs/52606517611) both jobs passed, extracted all four runtime/test JS files and both workflows, summary 4/4 JS and 2/2 Actions, and uploaded results. All four security alert lists zero open at inspection; main only, no open PRs/issues, 16 topics and Discussions enabled. Inspection is a point-in-time result, not a malware scanner or guarantee.
- No public package, license, release, or registry distribution asserted. No personal data, external submission, active document execution or persistent storage is part of this example.
