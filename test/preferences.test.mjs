import assert from 'node:assert/strict';
import test from 'node:test';
import { get } from 'svelte/store';

test('settings retain legacy values and reset to fresh defaults after edits', async t => {
  const saved = { playbackMethod: 'mp4', enableCaptions: true, hideExplicit: true, disableAutoplay: true };
  const data = new Map([['app-settings', JSON.stringify(saved)]]);
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value)
  } });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });

  const { preferences } = await import('../src/lib/preferences.ts');
  assert.deepEqual(get(preferences), saved);
  preferences.reset();
  const edited = get(preferences);
  edited.hideExplicit = true;
  preferences.set(edited);
  assert.equal(JSON.parse(data.get('app-settings')).hideExplicit, true);
  preferences.reset();
  const defaults = { playbackMethod: 'hls', enableCaptions: false, hideExplicit: false, disableAutoplay: false };
  assert.deepEqual(get(preferences), defaults);
  assert.deepEqual(JSON.parse(data.get('app-settings')), defaults);
});
