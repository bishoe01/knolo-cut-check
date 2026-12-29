import { framesPerDay, toFrame, toLabel } from './timecode.mjs';

function exactFields(value, keys, name) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).length !== keys.length || !keys.every(k => Object.hasOwn(value, k))) {
    throw new TypeError(name + ' requires exactly ' + keys.join(', '));
  }
}

export function audit(job) {
  exactFields(job, ['rate', 'cuts'], 'Input');
  const { rate, cuts } = job;
  const day = framesPerDay(rate);
  if (!Array.isArray(cuts) || !cuts.length) throw new TypeError('Supply a nonempty cuts array');

  const findings = [];
  const spans = [];
  const rules = new Set(['labels', 'duration']);
  if (cuts.length > 1) rules.add('seams');
  let previousEnd;

  function endpoint(label, cut, field) {
    if (typeof label !== 'string') throw new TypeError('Each endpoint must be a string');
    const next = label.startsWith('+1/');
    if (next) rules.add('rollover');
    try {
      return (next ? day : 0) + toFrame(next ? label.slice(3) : label, rate);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      const problem = error.firstValid
        ? error.message + '. First valid label is ' + (next ? '+1/' : '') + error.firstValid
        : error.message;
      findings.push({ cut, field, rule: 'labels', problem });
      return null;
    }
  }

  for (const [i, entry] of cuts.entries()) {
    const cut = i + 1;
    exactFields(entry, ['in', 'out', 'frames'], 'Cut ' + cut);
    if (!Number.isSafeInteger(entry.frames) || entry.frames < 1) {
      throw new TypeError('Cut ' + cut + ' requires a positive integer frame count');
    }
    const start = endpoint(entry.in, cut, 'in');
    const end = endpoint(entry.out, cut, 'out');
    // Only adjacent, usable spans can establish a seam.
    if (start === null || end === null) {
      previousEnd = undefined;
      continue;
    }
    if (end <= start || (i === 0 && start >= day)) {
      rules.add('rollover');
      findings.push({ cut, rule: 'rollover', problem: 'Check endpoint order and day markers' });
      previousEnd = undefined;
      continue;
    }
    const frames = end - start;
    spans.push({ cut, start, endExclusive: end, frames });
    if (frames !== entry.frames) {
      findings.push({ cut, rule: 'duration', problem: 'Count mismatch', declared: entry.frames, frames });
    }
    if (previousEnd !== undefined && start !== previousEnd) {
      const delta = start - previousEnd;
      const first = Math.min(start, previousEnd);
      findings.push({
        cut, rule: 'seams', problem: delta > 0 ? 'Gap' : 'Early start', delta,
        firstAffected: (first >= day ? '+1/' : '') + toLabel(first % day, rate),
      });
    }
    previousEnd = end;
  }
  return { ok: !findings.length, rate, spans, findings, rules: [...rules] };
}
