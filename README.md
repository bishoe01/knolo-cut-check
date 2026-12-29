# Cut Check

Find the first missing frame in a drop-frame edit list. A local CLI checks cut lengths and continuity. A portable [Knolo Knowledge Image](release/files.v5) gives an editor or an agent the rules behind the result.

In the [sample EDL](examples/handoff.edl), both shots have the right duration. The first shot ends just before `00:01:00;03` and the second starts at `00:01:00;04`. Frame `00:01:00;03` is uncovered. The two skipped numbers at the top of the minute are normal.

## Try it

Use Node.js 22 or later and npm. After installation, everything runs locally. The examples are synthetic.

```sh
npm ci --ignore-scripts
npm run demo
npm test
npm run verify
```

```sh
node src/cli.mjs examples/clean.json
node src/cli.mjs --edl 30000/1001 examples/handoff.edl
```

The second command intentionally exits with code 1. Its `findings` array contains this entry.

```json
{ "cut": 2, "rule": "seams", "problem": "Gap", "delta": 1, "firstAffected": "00:01:00;03" }
```

Follow `citations.seams` to the [rule](pack/seams.md) and its [receipt](release/seams.receipt.json). A negative delta means the next cut starts early. Exit 0 means the checks passed, 1 means review the findings, and 2 means no decision was possible. Unsupported formats and failed evidence checks return 2. The CLI never changes an edit.

## Input contract

Use a single ordered video track with straight cuts, one number per frame and an exclusive out point. The rate must be `30000/1001` or `60000/1001`. Check intentional gaps with the editor.

- **[JSON](examples/clean.json)** takes `rate` and `cuts`. Each cut has `in`, `out` in `HH:MM:SS;FF` and a positive integer `frames` from the source. For [midnight](examples/midnight.json), prefix every next-day endpoint with `+1/`. Start on day zero and cross midnight at most once.
- **[CMX-style EDL](pack/edl.md)** takes a rate on the command line and requires `FCM: DROP FRAME`. Each row has `event reel V C sourceIn sourceOut recordIn recordOut`. A colon before the frame number is accepted here. The source and record clocks must share the rate and day convention. Use JSON for overnight edits. Audio, transitions, speed changes and mixed rates are outside this format.

## Replay the evidence

`npm run verify` builds the five [rule files](pack/) with `@knolo/box`, compares the image byte for byte, and mounts it over local stdio with `@knolo/mcp`. It runs five fixed public searches, exports redacted receipts and replays both the new and shipped bundles with `@knolo/cli` 6.2.11. Fresh receipt IDs vary. [Saved verify and cite output](release/outputs.json) covers all five rules.

```text
sha256    9146f69744c88ce272f86835c05e3dc8fb6003f8edaa6ac3aa5cb6edfd3ac55a
stateRoot sha256-1e7b8b060bfe64ee2c780fbf09a27e17a6b22027551c6c829ac287df928ad5c7
```

To check the seam query `adjacent cuts missing frames` on its own, run these commands from the repository root.

```sh
node_modules/.bin/knolo receipt verify release/seams.receipt.json --pack release/files.v5
node_modules/.bin/knolo receipt cite release/seams.receipt.json --pack release/files.v5
```

Each finding uses a receipt for the expected query and complete rule. Substituting a valid receipt for another rule fails the check. The receipts establish what the query returned. They contain no edit list and make no claim about the footage or the arithmetic. To check the arithmetic separately, the [optional FFmpeg comparison](oracle/README.md) covers 46,080 frame/label pairs around minute boundaries and 7,776 skipped labels.

Background reading includes [Apple TN2310](https://developer.apple.com/library/archive/technotes/tn2310/_index.html) and [FFmpeg's timecode implementation](https://ffmpeg.org/doxygen/3.1/timecode_8c_source.html).

## License and disclosure

[Apache-2.0](LICENSE) covers the code, pack and examples. This is a Lane 3 entry for the [Knolo Open-Source Challenge](https://github.com/HiveForensics-AI/knolo-core/issues/294). OpenAI Codex was used to build, document and test the submission.
