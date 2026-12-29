import { toFrame } from './timecode.mjs';

// Deliberately narrow. An unrecognized event must never disappear from the track.
export function parseEdl(text, rate) {
  const cuts = [];
  let declared = false;
  for (const [i, raw] of text.split(/\r\n?|\n/).entries()) {
    const line = raw.trim();
    if (!line || line.startsWith('*') || line.startsWith('TITLE:')) continue;
    const where = 'EDL line ' + (i + 1) + ': ';
    if (line.startsWith('FCM:')) {
      if (declared || !/^FCM:\s+DROP FRAME$/.test(line)) {
        throw new Error(where + 'expected a single FCM: DROP FRAME header');
      }
      declared = true;
      continue;
    }
    if (!declared) throw new Error(where + 'missing FCM: DROP FRAME header');
    const fields = line.split(/\s+/);
    if (fields.length !== 8 || !/^\d+$/.test(fields[0]) || fields[2] !== 'V' || fields[3] !== 'C') {
      throw new Error(where + 'only straight video cuts are supported');
    }
    // The explicit file header supplies the mode even for colon-delimited exports.
    const [from, to, start, end] = fields.slice(4).map(value => {
      if (!/^\d\d:\d\d:\d\d[:;]\d\d$/.test(value)) throw new Error(where + 'invalid timecode');
      return value.slice(0, 8) + ';' + value.slice(9);
    });
    let frames;
    try {
      frames = toFrame(to, rate) - toFrame(from, rate);
    } catch (error) {
      throw new Error(where + 'source ' + error.message, { cause: error });
    }
    if (frames <= 0) throw new Error(where + 'expected increasing source endpoints');
    cuts.push({ in: start, out: end, frames });
  }
  if (!cuts.length) throw new Error('EDL contains no cuts');
  return { rate, cuts };
}
