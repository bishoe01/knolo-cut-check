import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { evidence, queries } from '../src/evidence.mjs';
import { build } from './build.mjs';
import { openMount } from './search.mjs';

const root = resolve(import.meta.dirname, '..');
const release = join(root, 'release');
const work = await mkdtemp(join(tmpdir(), 'cut-check-'));
const read = async file => JSON.parse(await readFile(file, 'utf8'));
const cli = (...args) => JSON.parse(execFileSync(process.execPath, [
  join(root, 'node_modules/@knolo/cli/bin/knolo.mjs'), 'receipt', ...args,
], { cwd: work, env: { HOME: work, USERPROFILE: work }, encoding: 'utf8' }));

function verify(dir, name) {
  const args = [join(dir, name + '.receipt.json'), '--pack', join(dir, 'files.v5')];
  const result = { verify: cli('verify', ...args), cite: cli('cite', ...args) };
  assert.equal(result.verify.ok, true);
  assert.equal(result.verify.redactedCaller, true);
  return result;
}

async function capture(dir) {
  const mount = await openMount(root, dir, work);
  const outputs = {};
  try {
    for (const [name, query] of Object.entries(queries)) {
      const { hits, receipts } = await mount.search(query);
      assert.equal(hits.length, 1, query);
      assert.equal(receipts.length, 1);
      assert.equal(hits[0].match, 'all');
      assert.equal(hits[0].imageId, 'cuts');
      assert.equal(hits[0].receiptId, receipts[0].receiptId);
      assert.ok(hits[0].excerpt.startsWith('source: pack/' + name + '.md\n'));
      const file = join(dir, name + '.receipt.json');
      cli('export', hits[0].receiptId, '--config', mount.config, '--redact', '--out', file);
      outputs[name] = verify(dir, name);
      assert.equal(outputs[name].verify.receiptId, hits[0].receiptId);
      console.log(name, hits[0].match, hits[0].receiptId, outputs[name].cite.bundleSha256);
    }
  } finally {
    await mount.close();
  }
  evidence(dir, Object.keys(queries));
  await writeFile(join(dir, 'outputs.json'), JSON.stringify(outputs, null, 2) + '\n');
}

try {
  const dir = await build(root, work);
  await capture(dir);
  // Box's export report contains the temporary absolute output path.
  await rm(join(dir, 'export-report.json'));
  if (process.argv[2] === '--package') {
    await cp(dir, release, { recursive: true, force: false, errorOnExist: true });
    console.log('Saved release');
  } else {
    for (const file of ['files.v5', 'pin.json', 'policy.json']) {
      assert.deepEqual(await readFile(join(dir, file)), await readFile(join(release, file)), file);
    }
    const saved = await read(join(release, 'outputs.json'));
    evidence(release, Object.keys(queries));
    for (const name of Object.keys(queries)) {
      assert.deepEqual(verify(release, name), saved[name], name);
    }
    console.log('Rebuilt image is identical. All five shipped receipts and citations replayed.');
  }
} finally {
  await rm(work, { recursive: true, force: true });
}
