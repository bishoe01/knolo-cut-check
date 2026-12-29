import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parseEdl } from '../src/edl.mjs';
import { check } from '../src/check.mjs';

const handoff = readFileSync(new URL('../examples/handoff.edl', import.meta.url), 'utf8');
const rate = '30000/1001';

test('map a two-reel handoff to the same one-frame hole as the JSON case', () => {
  const job = parseEdl(handoff.replaceAll('\n', '\r\n'), rate);
  const expected = JSON.parse(readFileSync(new URL('../examples/seam.json', import.meta.url)));
  assert.deepEqual(job, expected);
  const result = check(job, { edl: true });
  assert.equal(result.citations.edl.source, 'pack/edl.md');
  assert.equal(result.findings[0].delta, 1);
  assert.doesNotMatch(JSON.stringify(result), /WEST|EAST|Wide shot|River crossing/);
});

test('changing just the record in fixes the gap but leaves a length mismatch', () => {
  const moved = handoff.replace('00:01:00:04', '00:01:00;03');
  const result = check(parseEdl(moved, rate), { edl: true });
  assert.deepEqual(result.findings.map(f => f.rule), ['duration']);
  assert.equal(result.findings[0].declared, 10);
  assert.equal(result.findings[0].frames, 11);
  const fixed = moved.replace('02:00:00:10', '02:00:00;11');
  assert.equal(check(parseEdl(fixed, rate), { edl: true }).ok, true);
});

test('no guessed clocks, unsupported rows, empty timelines or missing source frames', () => {
  for (const text of [
    handoff.replace('DROP FRAME', 'NON-DROP FRAME'), handoff.replace('FCM: DROP FRAME', ''),
    handoff + 'FCM: DROP FRAME', handoff + 'M2 WEST 015.0 01:00:00:00',
    handoff.replace('V  C', 'AA C'), handoff.replace('V  C', 'V  D'),
    handoff.replace('01:00:00:03', '01:01:00:01'), handoff.replace('02:00:00:10', '02:00:00:00'),
    handoff.replace('00:01:00:14', '00:01:00'), 'FCM: DROP FRAME\n',
  ]) assert.throws(() => parseEdl(text, rate));
});
