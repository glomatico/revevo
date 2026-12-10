import assert from 'node:assert/strict';
import test from 'node:test';
import { trackMediaSession, setMediaSessionNext } from '../src/lib/media-session.ts';

function installSession(t, session) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: session ? { mediaSession: session } : {} });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'navigator', descriptor);
    else delete globalThis.navigator;
  });
}

test('media position is bounded and old player cleanup cannot erase its replacement', async t => {
  const positions = [];
  const session = { metadata: { title: 'First' }, playbackState: 'playing', setPositionState: value => positions.push(value) };
  installSession(t, session);
  const first = Object.assign(new EventTarget(), { duration: 100, currentTime: 120, playbackRate: 1 });
  const disposeFirst = trackMediaSession(first);
  assert.deepEqual(positions.at(-1), { duration: 100, position: 100, playbackRate: 1 });
  disposeFirst();
  const second = Object.assign(new EventTarget(), { duration: 90, currentTime: 20, playbackRate: 1.5 });
  session.metadata = { title: 'Second' };
  const disposeSecond = trackMediaSession(second);
  await Promise.resolve();
  assert.equal(session.metadata.title, 'Second');
  first.dispatchEvent(new Event('time-update'));
  assert.equal(positions.at(-1).position, 20);
  second.currentTime = 35;
  second.dispatchEvent(new Event('time-update'));
  assert.equal(positions.at(-1).position, 35);
  disposeSecond();
  await Promise.resolve();
  assert.equal(session.metadata, null);
  assert.equal(session.playbackState, 'none');
  assert.equal(positions.at(-1), undefined);
});

test('next-track controls are released and unsupported Media Session methods are optional', async t => {
  const handlers = new Map();
  installSession(t, { setActionHandler: (action, handler) => handlers.set(action, handler), setPositionState: () => { throw Error('unsupported'); } });
  let advanced = false;
  const dispose = setMediaSessionNext(() => { advanced = true; });
  handlers.get('nexttrack')();
  assert.equal(advanced, true);
  dispose();
  assert.equal(handlers.get('nexttrack'), null);
  const disposePlayer = trackMediaSession(Object.assign(new EventTarget(), { duration: NaN, currentTime: 0, playbackRate: 1 }));
  disposePlayer();
  await Promise.resolve();
  navigator.mediaSession.setActionHandler = () => { throw Error('unsupported'); };
  assert.doesNotThrow(() => setMediaSessionNext(() => {}));
});

test('browsers without Media Session keep normal playback', t => {
  installSession(t);
  assert.equal(trackMediaSession(new EventTarget()), undefined);
  assert.equal(setMediaSessionNext(() => {}), undefined);
});
