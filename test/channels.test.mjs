import test from 'node:test';
import assert from 'node:assert/strict';

async function loadConfig(pathname) {
  globalThis.location = { pathname };
  const mod = await import(`../src/config.js?channel=${encodeURIComponent(pathname)}&t=${Date.now()}`);
  return mod;
}

test('the URL path selects the production or testflight channel', async () => {
  const production = await loadConfig('/gravity-defied-tma/');
  assert.equal(production.CHANNEL, 'production');
  assert.equal(production.FEATURES.finishWinsAfterCrash, false);
  assert.match(production.PROGRESS_API_URL, /gravity-defied-api\.unevenjoy\.workers\.dev$/);

  const tf2 = await loadConfig('/gravity-defied-tma/testflight2/');
  assert.equal(tf2.CHANNEL, 'testflight2');
  assert.equal(tf2.FEATURES.finishWinsAfterCrash, true);
  assert.equal(tf2.PROGRESS_API_URL, production.PROGRESS_API_URL);

  const tf1 = await loadConfig('/gravity-defied-tma/testflight1/');
  assert.equal(tf1.CHANNEL, 'testflight1');
  assert.equal(tf1.FEATURES.finishWinsAfterCrash, false);
  assert.equal(tf1.PROGRESS_API_URL, `${production.PROGRESS_API_URL}/testflight1`);
  delete globalThis.location;
});
