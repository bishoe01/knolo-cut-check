import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { audit } from '../src/audit.mjs';

const example = name => JSON.parse(readFileSync(new URL('../examples/' + name + '.json', import.meta.url)));

test('half-open durations across a skipped boundary and a one-frame hole', () => {
  const { spans, findings, ok } = audit(example('seam'));
  assert.equal(ok, false);
  assert.deepEqual(spans[0], { cut: 1, start: 1798, endExclusive: 1801, frames: 3 });
  assert.deepEqual(findings, [
    { cut: 2, rule: 'seams', problem: 'Gap', delta: 1, firstAffected: '00:01:00;03' },
  ]);
  assert.equal(audit(example('clean')).ok, true);
});

test('report an early start and a count error separately without editing the cuts', () => {
  const job = example('clean');
  job.cuts[1].in = '00:01:00;02';
  const original = structuredClone(job);
  const { findings } = audit(job);
  assert.deepEqual(findings, [
    { cut: 2, rule: 'duration', problem: 'Count mismatch', declared: 11, frames: 12 },
    { cut: 2, rule: 'seams', problem: 'Early start', delta: -1, firstAffected: '00:01:00;02' },
  ]);
  assert.deepEqual(job, original);
});

test('a skipped label is rejected without inventing an adjacent gap', () => {
  const job = example('clean');
  job.cuts[0].out = '00:01:00;01';
  const result = audit(job);
  assert.equal(result.ok, false);
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].field, 'out');
  assert.match(result.findings[0].problem, /00:01:00;02/);
  assert.equal(result.spans.length, 1);
});

test('require explicit midnight and retain next-day markers on findings', () => {
  const job = example('midnight');
  assert.equal(audit(job).ok, true);
  job.cuts[1].in = '+1/00:00:00;02';
  assert.equal(audit(job).findings.at(-1).firstAffected, '+1/00:00:00;01');
  job.cuts[0].out = '00:00:00;01';
  assert.equal(audit(job).findings[0].rule, 'rollover');
  job.cuts[0].in = '+1/00:00:00;00';
  job.cuts[0].out = '+1/00:00:00;02';
  assert.equal(audit(job).findings[0].rule, 'rollover');
});

test('reject ambiguous input instead of fixing it silently', () => {
  const job = example('clean');
  for (const bad of [null, {}, { ...job, cuts: [] }, { ...job, mode: 'NDF' },
    { ...job, cuts: [null] }, { ...job, cuts: [{ ...job.cuts[0], day: 1 }] }]) {
    assert.throws(() => audit(bad));
  }
  for (const n of [1.2, 0, '3', -1, 2 ** 54]) {
    job.cuts[0].frames = n;
    assert.throws(() => audit(job));
  }
});

test('a missing day marker cannot create a fictitious day-long gap', () => {
  const job = example('midnight');
  job.cuts[0].out = '00:00:00;01';
  assert.deepEqual(audit(job).findings.map(f => f.rule), ['rollover']);
  const middle = example('clean');
  middle.cuts.splice(1, 0, { in: '00:01:00;04', out: '00:01:00;02', frames: 2 });
  assert.deepEqual(audit(middle).findings.map(f => f.rule), ['rollover']);
});

test('corrected label hints keep the next-day marker', () => {
  const job = example('midnight');
  job.cuts[1].in = '+1/00:01:00;03';
  assert.match(audit(job).findings[0].problem, /\+1\/00:01:00;04/);
});
