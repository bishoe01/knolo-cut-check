import test from 'node:test';
import assert from 'node:assert/strict';
import { framesPerDay, toFrame, toLabel } from '../src/timecode.mjs';

const df30 = '30000/1001';
const df60 = '60000/1001';

test('known transitions, including the full tenth minute', () => {
  for (const [rate, label, index] of [
    [df30, '00:00:59;29', 1799], [df30, '00:01:00;02', 1800],
    [df30, '00:09:59;29', 17981], [df30, '00:10:00;00', 17982],
    [df30, '01:00:00;00', 107892], [df30, '23:59:59;29', 2589407],
    [df60, '00:00:59;59', 3599], [df60, '00:01:00;04', 3600],
    [df60, '00:10:00;00', 35964], [df60, '23:59:59;59', 5178815],
  ]) {
    assert.equal(toFrame(label, rate), index);
    assert.equal(toLabel(index, rate), label);
  }
});

test('independent running count across all 2,880 minute starts', () => {
  for (const [rate, nominal, skip] of [[df30, 30, 2], [df60, 60, 4]]) {
    let count = 0;
    for (let m = 0; m < 1440; m++) {
      const prefix = [Math.floor(m / 60), m % 60].map(n => String(n).padStart(2, '0')).join(':');
      const omit = m % 10 === 0 ? 0 : skip;
      for (let f = 0; f < omit; f++) {
        assert.throws(() => toFrame(prefix + ':00;0' + f, rate), /Skipped label/);
      }
      assert.equal(toLabel(count, rate), prefix + ':00;0' + omit);
      count += nominal * 60 - omit;
      assert.equal(toFrame(prefix + ':59;' + (nominal - 1), rate), count - 1);
    }
    assert.equal(framesPerDay(rate), count);
    assert.throws(() => toLabel(count, rate));
  }
});

test('reject malformed fields, approximate rates and out-of-day indices', () => {
  for (const bad of ['00:00:00:00', '00:00:00;30', '00:00:00;00\n', '00:60:00;00',
    '00:00:60;00', '24:00:00;00', '7:00:00;00', '00:00:00;0', undefined, null, 0]) {
    assert.throws(() => toFrame(bad, df30));
  }
  for (const rate of [29.97, '59.94', '30', '24000/1001', undefined]) {
    assert.throws(() => toFrame('00:00:00;00', rate));
    assert.throws(() => toLabel(0, rate));
  }
  for (const frame of [-1, 0.5, '10', Infinity, NaN]) assert.throws(() => toLabel(frame, df60));
});
