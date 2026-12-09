import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickCodeVid, previewParam } from './preview.ts';

test('previewParam: valid vid sets, off clears, anything else ignored', () => {
  assert.deepEqual(previewParam('vabcdefghij'), { set: 'vabcdefghij' });
  assert.deepEqual(previewParam('off'), { clear: true });
  assert.equal(previewParam(null), null);
  assert.equal(previewParam('../etc'), null);
  assert.equal(previewParam('VABCDEFGHIJ'), null);
});

test('pickCodeVid: preview beats published; containers store can still preview', () => {
  const live = { themeCopyKind: 'codetheme', themeCopyId: 'vlive000000' };
  assert.deepEqual(pickCodeVid(live, null), { vid: 'vlive000000', preview: false });
  assert.deepEqual(pickCodeVid(live, 'vnext000000'), { vid: 'vnext000000', preview: true });
  assert.deepEqual(pickCodeVid(live, 'vlive000000'), { vid: 'vlive000000', preview: false });
  const boxes = { themeCopyKind: 'design', themeCopyId: 'c123' };
  assert.equal(pickCodeVid(boxes, null), null);
  assert.deepEqual(pickCodeVid(boxes, 'vnext000000'), { vid: 'vnext000000', preview: true });
  assert.equal(pickCodeVid(boxes, 'bad'), null);
  assert.equal(pickCodeVid(null, 'vnext000000'), null);
});
