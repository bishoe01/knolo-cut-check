import assert from 'node:assert/strict';
import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { buildBox, exportBox } from '@knolo/box';

export async function build(root, work) {
  const output = join(work, 'box');
  const config = {
    grokHome: root, output, agents: ['box'], agentId: 'box',
    scopes: {
      files: { roots: [join(root, 'pack')] },
      skills: { roots: [] }, memory: { roots: [] }, transcripts: { roots: [] },
    },
  };
  const pins = await buildBox(config);
  assert.deepEqual(pins.skipped, []);
  assert.deepEqual(Object.keys(pins.scopes), ['files']);
  const out = join(work, 'release');
  await mkdir(out);
  const report = await exportBox({ config, out, scopes: ['files'], license: 'Apache-2.0' });
  assert.equal(report.ok, true, JSON.stringify(report.findings));
  const { sha256, stateRoot } = pins.scopes.files;
  await copyFile(join(output, 'policy.json'), join(out, 'policy.json'));
  await writeFile(join(out, 'pin.json'), JSON.stringify({ sha256, stateRoot }, null, 2) + '\n');
  return out;
}
