import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeBasePath, resolveAssetUrl } from './assetUrl';

test('normalizeBasePath handles empty, root, and repo subpaths cleanly', () => {
  assert.equal(normalizeBasePath(undefined), '/');
  assert.equal(normalizeBasePath(''), '/');
  assert.equal(normalizeBasePath('/'), '/');
  assert.equal(normalizeBasePath('/siduris'), '/siduris/');
  assert.equal(normalizeBasePath('/siduris/'), '/siduris/');
  assert.equal(normalizeBasePath('siduris'), '/siduris/');
});

test('resolveAssetUrl prefixes local assets with BASE_URL and preserves external/data URLs', () => {
  assert.equal(
    resolveAssetUrl('/src/assets/images/screaming_speaker_logo_1796593224667.jpg', '/'),
    '/src/assets/images/screaming_speaker_logo_1796593224667.jpg'
  );
  assert.equal(
    resolveAssetUrl('/src/assets/images/screaming_speaker_logo_1796593224667.jpg', '/siduris/'),
    '/siduris/src/assets/images/screaming_speaker_logo_1796593224667.jpg'
  );
  assert.equal(
    resolveAssetUrl('assets/aistudio/20230226_065456_9a0cc7b1.jpg', '/siduris/'),
    '/siduris/assets/aistudio/20230226_065456_9a0cc7b1.jpg'
  );
  assert.equal(
    resolveAssetUrl('data:image/png;base64,ABC', '/siduris/'),
    'data:image/png;base64,ABC'
  );
  assert.equal(
    resolveAssetUrl('https://example.com/pic.jpg', '/siduris/'),
    'https://example.com/pic.jpg'
  );
});
