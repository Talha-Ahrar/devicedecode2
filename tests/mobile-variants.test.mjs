import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getRamStorageVariants } from '../lib/mobileVariants.mjs';

test('returns each valid RAM and storage combination once', () => {
  assert.deepEqual(
    getRamStorageVariants([
      { ram: 12, storage: 256 },
      { ram: 12, storage: 512 },
      { ram: 12, storage: 256 },
      { ram: 16, storage: 512 },
    ]),
    [
      { ram: 12, storage: 256, label: '12GB RAM / 256GB storage' },
      { ram: 12, storage: 512, label: '12GB RAM / 512GB storage' },
      { ram: 16, storage: 512, label: '16GB RAM / 512GB storage' },
    ],
  );
});

test('ignores incomplete and non-positive configurations', () => {
  assert.deepEqual(
    getRamStorageVariants([
      { ram: 0, storage: 256 },
      { ram: 12, storage: null },
      { ram: 'invalid', storage: 256 },
    ]),
    [],
  );
  assert.deepEqual(getRamStorageVariants(null), []);
});
