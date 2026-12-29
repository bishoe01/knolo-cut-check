import { join } from 'node:path';
import { audit } from './audit.mjs';
import { evidence } from './evidence.mjs';

const defaultRelease = join(import.meta.dirname, '..', 'release');

export function check(job, { edl = false, release = defaultRelease } = {}) {
  const { rules, ...result } = audit(job);
  if (edl) rules.push('edl');
  return { ...result, ...evidence(release, rules) };
}
