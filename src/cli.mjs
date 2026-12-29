import { readFileSync } from 'node:fs';
import { check } from './check.mjs';
import { parseEdl } from './edl.mjs';

try {
  const args = process.argv.slice(2);
  const edl = args.length === 3 && args[0] === '--edl';
  if (!edl && args.length !== 1) {
    throw new Error('Usage: node src/cli.mjs cuts.json | --edl RATE cuts.edl');
  }
  const text = readFileSync(args.at(-1), 'utf8');
  const job = edl ? parseEdl(text, args[1]) : JSON.parse(text);
  const result = check(job, { edl });
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
} catch (error) {
  console.error('No decision: ' + error.message);
  process.exitCode = 2;
}
