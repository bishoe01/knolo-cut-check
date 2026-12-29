// One frame per label, including at 59.94. No interlaced field-bit notation.
function profile(rate) {
  if (rate === '30000/1001') return { nominal: 30, skip: 2 };
  if (rate === '60000/1001') return { nominal: 60, skip: 4 };
  throw new RangeError('Expected drop-frame rate 30000/1001 or 60000/1001');
}

export function framesPerDay(rate) {
  const { nominal, skip } = profile(rate);
  return 144 * (600 * nominal - 9 * skip);
}

export function toFrame(label, rate) {
  const { nominal, skip } = profile(rate);
  const parts = typeof label === 'string' && /^(\d\d):(\d\d):(\d\d);(\d\d)$/.exec(label);
  if (!parts) throw new RangeError('Use an exact HH:MM:SS;FF drop-frame label');
  const [hours, minutes, seconds, frame] = parts.slice(1).map(Number);
  if (hours >= 24 || minutes >= 60 || seconds >= 60 || frame >= nominal) {
    throw new RangeError('Timecode field out of range');
  }

  const elapsedMinutes = 60 * hours + minutes;
  if (minutes % 10 !== 0 && seconds === 0 && frame < skip) {
    const error = new RangeError('Skipped label');
    error.firstValid = label.slice(0, 9) + '0' + skip;
    throw error;
  }
  const shortened = elapsedMinutes - Math.floor(elapsedMinutes / 10);
  return (60 * elapsedMinutes + seconds) * nominal + frame - skip * shortened;
}

const pad = (value) => String(value).padStart(2, '0');

export function toLabel(index, rate) {
  const { nominal, skip } = profile(rate);
  if (!Number.isSafeInteger(index) || index < 0 || index >= framesPerDay(rate)) {
    throw new RangeError('Frame must be an integer inside one timecode day');
  }

  // Each ten-minute block starts with one full minute and nine shorter ones.
  const full = 60 * nominal;
  const short = full - skip;
  const block = full + 9 * short;
  let minutes = 10 * Math.floor(index / block);
  let offset = index % block;
  if (offset >= full) {
    offset -= full;
    minutes += 1 + Math.floor(offset / short);
    offset = (offset % short) + skip;
  }
  return pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60) + ':' +
    pad(Math.floor(offset / nominal)) + ';' + pad(offset % nominal);
}
