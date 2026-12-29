import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { mountKnowledgeImageV5, verifyKnoloReceiptBundleV1 } from '@knolo/core';

export const queries = {
  edl: 'straight video edits reel durations',
  labels: 'skipped labels minute boundaries',
  duration: 'exclusive duration frame counts',
  seams: 'adjacent cuts missing frames',
  rollover: 'explicit midnight rollover',
};

export function evidence(release, rules) {
  const read = name => JSON.parse(readFileSync(join(release, name), 'utf8'));
  const bytes = readFileSync(join(release, 'files.v5'));
  const pin = read('pin.json');
  const image = mountKnowledgeImageV5(bytes);
  const citations = {};
  for (const name of rules) {
    assert.ok(Object.hasOwn(queries, name));
    const file = name + '.receipt.json';
    const bundle = read(file);
    const report = verifyKnoloReceiptBundleV1(bundle, bytes);
    assert.equal(report.integrity, 'record-and-replay');
    assert.equal(report.decision, 'allow');
    assert.equal(report.byteSha256, pin.sha256);
    assert.equal(report.stateRoot, pin.stateRoot);
    const { receipt } = bundle;
    assert.equal(receipt.query, queries[name], 'Wrong query for ' + name);
    assert.equal(receipt.match, 'all');
    assert.equal(receipt.returned.length, 1);
    const [hit] = receipt.returned;
    const object = image.objects.find(o => o.id === hit.objectId);
    // A valid receipt for another rule would pass a generic integrity check.
    assert.equal(object?.meta.path, 'pack/' + name + '.md', 'Wrong rule for ' + name);
    assert.equal(hit.start, 0);
    assert.equal(hit.end, object.bytes.length);
    citations[name] = { source: object.meta.path, receipt: file, objectId: object.id };
  }
  return { pin, citations };
}
