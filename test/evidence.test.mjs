import test from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { verifyKnoloReceiptBundleV1 } from '@knolo/core';
import { check } from '../src/check.mjs';
import { evidence, queries } from '../src/evidence.mjs';

const root = resolve(import.meta.dirname, '..');
const release = join(root, 'release');
const read = file => JSON.parse(readFileSync(file, 'utf8'));

test('replay every redacted query against the exact shipped image', () => {
  const rules = Object.keys(queries);
  const { citations } = evidence(release, rules);
  for (const name of rules) {
    const bundle = read(join(release, citations[name].receipt));
    assert.equal(bundle.redacted.caller, true);
    assert.ok(!('caller' in bundle.receipt));
    assert.ok(!('recordDigest' in bundle.receipt));
    assert.equal(bundle.receipt.query, queries[name]);
  }
});

test('a valid citation for a different rule cannot explain a gap', t => {
  const work = mkdtempSync(join(tmpdir(), 'wrong-rule-'));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  cpSync(release, work, { recursive: true });
  copyFileSync(join(release, 'labels.receipt.json'), join(work, 'seams.receipt.json'));
  const wrong = read(join(work, 'seams.receipt.json'));
  assert.ok(verifyKnoloReceiptBundleV1(wrong, readFileSync(join(work, 'files.v5'))).ok);
  const job = read(join(root, 'examples/seam.json'));
  assert.throws(() => check(job, { release: work }), /Wrong query for seams/);
});

test('no shareable explanation with a missing query, wrong pin or missing receipt', t => {
  const work = mkdtempSync(join(tmpdir(), 'missing-proof-'));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  cpSync(release, work, { recursive: true });
  const file = join(work, 'labels.receipt.json');
  const bundle = read(file);
  delete bundle.receipt.query;
  writeFileSync(file, JSON.stringify(bundle));
  assert.throws(() => evidence(work, ['labels']));
  rmSync(file);
  assert.throws(() => evidence(work, ['labels']), /ENOENT/);
  const pin = read(join(work, 'pin.json'));
  writeFileSync(join(work, 'pin.json'), JSON.stringify({ ...pin, sha256: '0'.repeat(64) }));
  assert.throws(() => evidence(work, ['seams']));
});

test('CLI returns distinct clean, hold and no-decision statuses', () => {
  for (const [file, status] of [['clean.json', 0], ['seam.json', 1], ['absent.json', 2]]) {
    const out = spawnSync(process.execPath, ['src/cli.mjs', 'examples/' + file], {
      cwd: root, encoding: 'utf8',
    });
    assert.equal(out.status, status, out.stderr);
    if (status === 2) assert.equal(out.stdout, '');
    else assert.equal(JSON.parse(out.stdout).ok, !status);
  }
});

test('a symlinked checkout must still emit a HOLD and a nonzero exit code', t => {
  const temp = mkdtempSync(join(tmpdir(), 'cut-link-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const alias = join(temp, 'alias');
  symlinkSync(root, alias, process.platform === 'win32' ? 'junction' : 'dir');
  const out = spawnSync(process.execPath, [join(alias, 'src/cli.mjs'), 'examples/seam.json'], {
    cwd: root, encoding: 'utf8',
  });
  assert.equal(out.status, 1, out.stderr);
  assert.equal(JSON.parse(out.stdout).findings[0].delta, 1);
});
