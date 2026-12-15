import test from 'node:test';
import assert from 'node:assert/strict';
import { userFromRequest, verifyInitData } from '../worker/src/auth.js';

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

test('Telegram initData HMAC is accepted and a wrong token is rejected', async () => {
  const token = '12345:test-token';
  const initData = await signedInitData(token);
  const user = await verifyInitData(initData, token);
  assert.equal(user.id, 777);
  assert.equal(await verifyInitData(initData, 'wrong'), null);
});

test('the gateway trust header is accepted only with TRUST_GATEWAY_AUTH=1', async () => {
  const request = new Request('https://example.test/api/progress', {
    headers: {
      'x-gd-trusted-user-id': 'tg:777',
      'x-gd-trusted-user-name': encodeURIComponent('Test Pilot'),
    },
  });
  assert.equal(await userFromRequest(request, { DEV_MODE: '0' }), null);
  const user = await userFromRequest(request, { TRUST_GATEWAY_AUTH: '1' });
  assert.equal(user.id, 'tg:777');
  assert.equal(user.name, 'Test Pilot');
});

test('the gateway receives the authenticated Telegram user from initData', async () => {
  const token = '12345:test-token';
  const initData = await signedInitData(token);
  const request = new Request('https://example.test/api/progress', {
    headers: { 'x-telegram-init-data': encodeURIComponent(initData) },
  });
  const user = await userFromRequest(request, { BOT_TOKEN: token, DEV_MODE: '0' });
  assert.equal(user.id, 'tg:777');
  assert.equal(user.name, 'Test Pilot');
});
