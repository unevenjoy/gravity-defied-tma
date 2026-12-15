import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/src/index.js';

const encoder = new TextEncoder();
async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', typeof key === 'string' ? encoder.encode(key) : key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, encoder.encode(data)));
}
async function signedInitData(token, userId = 777) {
  const params = {
    auth_date: String(Math.floor(Date.now() / 1000)),
    query_id: 'AAEAA',
    user: JSON.stringify({ id: userId, first_name: 'Test', last_name: 'Pilot' }),
  };
  const check = Object.entries(params).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join('\n');
  const secret = await hmac('WebAppData', token);
  params.hash = [...await hmac(secret, check)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return new URLSearchParams(params).toString();
}

test('testflight1 gateway validates initData, strips spoofed trust headers, and forwards body', async () => {
  const token = '12345:test-token';
  let seen;
  const env = {
    BOT_TOKEN: token,
    DEV_MODE: '0',
    ALLOWED_ORIGINS: 'https://unevenjoy.github.io',
    TESTFLIGHT1_API: {
      fetch: async (request) => {
        seen = {
          url: new URL(request.url),
          method: request.method,
          body: await request.text(),
          trustedId: request.headers.get('x-gd-trusted-user-id'),
          trustedName: request.headers.get('x-gd-trusted-user-name'),
        };
        return new Response('{"ok":true}', { status: 200, headers: { 'content-type': 'application/json' } });
      },
    },
  };
  const initData = await signedInitData(token, 777);
  const response = await worker.fetch(new Request('https://api.example/testflight1/api/progress?x=1', {
    method: 'POST',
    headers: {
      origin: 'https://unevenjoy.github.io',
      'content-type': 'application/json',
      'x-telegram-init-data': encodeURIComponent(initData),
      'x-gd-trusted-user-id': 'tg:999',
      'x-gd-trusted-user-name': 'Attacker',
    },
    body: '{"progress":{}}',
  }), env);
  assert.equal(response.status, 200);
  assert.equal(seen.url.pathname, '/api/progress');
  assert.equal(seen.url.search, '?x=1');
  assert.equal(seen.method, 'POST');
  assert.equal(seen.body, '{"progress":{}}');
  assert.equal(seen.trustedId, 'tg:777');
  assert.equal(seen.trustedName, encodeURIComponent('Test Pilot'));
});

test('testflight1 gateway forwards no trusted identity when initData is missing', async () => {
  let seen;
  const env = {
    BOT_TOKEN: '12345:test-token',
    DEV_MODE: '0',
    ALLOWED_ORIGINS: 'https://unevenjoy.github.io',
    TESTFLIGHT1_API: {
      fetch: async (request) => {
        seen = request.headers.get('x-gd-trusted-user-id');
        return new Response('{"code":"unauthorized"}', { status: 401 });
      },
    },
  };
  const response = await worker.fetch(new Request('https://api.example/testflight1/api/progress', {
    headers: { 'x-gd-trusted-user-id': 'tg:999' },
  }), env);
  assert.equal(response.status, 401);
  assert.equal(seen, null);
});
