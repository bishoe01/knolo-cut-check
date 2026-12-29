import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { check } from '../src/check.mjs';

for (const name of ['seam', 'clean', 'midnight']) {
  const job = JSON.parse(readFileSync(new URL('../examples/' + name + '.json', import.meta.url)));
  const result = check(job);
  assert.equal(result.ok, name !== 'seam');
  console.log(name, result.ok ? 'PASS' : 'HOLD', result.spans.map(c => c.frames), 'frames');
  for (const item of result.findings) {
    console.log('  Cut', item.cut, item.problem, item.delta, 'at', item.firstAffected);
    console.log('  Evidence:', result.citations[item.rule].source, result.citations[item.rule].receipt);
  }
}
