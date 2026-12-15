import test from 'node:test';
import assert from 'node:assert/strict';
import { PROGRESS_VERSION, defaultProgress, mergeProgress, sanitizeProgress } from '../src/progress.js';

test('legacy progress keeps unlocks but clears incomparable old lap times', () => {
  const legacy = sanitizeProgress({ version: 2, best: { 'l0-t0': 1000 }, finished: { 'l0-t0': true } });
  assert.equal(legacy.version, PROGRESS_VERSION);
  assert.deepEqual(legacy.best, {});
  assert.deepEqual(legacy.finished, { 'l0-t0': true });
});

test('progress merge keeps the fastest lap and unions completed tracks', () => {
  const merged = mergeProgress(
    { version: PROGRESS_VERSION, best: { a: 1000, b: 5000 }, finished: { a: true }, plays: 3 },
    { version: PROGRESS_VERSION, best: { a: 900, b: 6000, c: 7000 }, finished: { c: true }, plays: 5 },
  );
  assert.deepEqual(merged.best, { a: 900, b: 5000, c: 7000 });
  assert.deepEqual(merged.finished, { a: true, c: true });
  assert.equal(merged.plays, 5);
});

test('defaults enable the on-screen keypad and sanitize invalid values', () => {
  const progress = sanitizeProgress({ version: PROGRESS_VERSION, best: { a: -5, b: 'abc', c: 1234.6 }, sound: false });
  assert.deepEqual(progress.best, { c: 1235 });
  assert.equal(progress.classicKeys, defaultProgress().classicKeys);
  assert.equal(progress.sound, false);
});

test('bike-scoped records merge separately from the legacy class', () => {
  const merged = mergeProgress(
    {
      version: PROGRESS_VERSION,
      best: { 'l0-t0': 8000 },
      bikeBest: { b100: { 'l0-t0': 7900 }, b175: { 'l0-t1': 10000 } },
    },
    {
      version: PROGRESS_VERSION,
      best: { 'l0-t0': 7800 },
      bikeBest: { b100: { 'l0-t0': 7600 }, b220: { 'l0-t2': 9000 } },
    },
  );
  assert.deepEqual(merged.best, { 'l0-t0': 7800 });
  assert.deepEqual(merged.bikeBest, {
    b100: { 'l0-t0': 7600 },
    b175: { 'l0-t1': 10000 },
    b220: { 'l0-t2': 9000 },
  });
});

test('unknown bike ids are dropped and old clients without bikeBest stay valid', () => {
  const oldClient = sanitizeProgress({ version: PROGRESS_VERSION, best: { 'l0-t0': 8123 } });
  assert.deepEqual(oldClient.best, { 'l0-t0': 8123 });
  assert.deepEqual(oldClient.bikeBest, {});
  const mixed = sanitizeProgress({ version: PROGRESS_VERSION, bikeBest: { b100: { a: 1200 }, 'not-a-bike': { a: 1 } } });
  assert.deepEqual(mixed.bikeBest, { b100: { a: 1200 } });
});
