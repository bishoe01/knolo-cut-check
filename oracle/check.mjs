import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { toFrame, toLabel } from '../src/timecode.mjs';

function reference() {
  const dir = mkdtempSync(join(import.meta.dirname, '.ffmpeg-'));
  try {
    const binary = join(dir, 'boundaries');
    const prefix = process.env.FFMPEG_PREFIX;
    const paths = prefix ? ['-I', join(prefix, 'include'), '-L', join(prefix, 'lib')] : [];
    execFileSync('cc', [
      '-std=c11', ...paths, join(import.meta.dirname, 'boundaries.c'), '-lavutil', '-o', binary,
    ]);
    return execFileSync(binary, [], { encoding: 'utf8', maxBuffer: 2 ** 22 });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const rows = reference().trimEnd().split('\n');
assert.equal(rows.length, 2 * 1440 * 16);
let rejected = 0;
let previousLabel = '';
for (const row of rows) {
  const [rate, index, label] = row.split(' ');
  const frame = Number(index);
  assert.equal(toLabel(frame, rate), label, row);
  assert.equal(toFrame(label, rate), frame, row);

  // At each minute start, test every label omitted by FFmpeg's formatter.
  // Its parser is not used to validate nonexistent labels.
  if (previousLabel.slice(6, 8) === '59' && label.slice(6, 9) === '00;') {
    for (let f = 0; f < Number(label.slice(-2)); f++) {
      const skipped = label.slice(0, 9) + String(f).padStart(2, '0');
      assert.throws(() => toFrame(skipped, rate), /Skipped label/, rate + ' ' + skipped);
      rejected++;
    }
  }
  previousLabel = label;
}
assert.equal(rejected, 7776);
console.log(`Matched ${rows.length} FFmpeg frame/label pairs in both directions.`);
console.log(`Rejected ${rejected} skipped labels.`);
