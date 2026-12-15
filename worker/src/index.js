import { userFromRequest } from './auth.js';
import { mergeProgress, sanitizeProgress, LEGACY_BIKE } from '../../src/progress.js';

function allowedOrigins(env) {
  return String(env.ALLOWED_ORIGINS || '*')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function corsHeaders(env, origin) {
  const allowed = allowedOrigins(env);
  let allowOrigin = '*';
  if (allowed.length > 0 && allowed[0] !== '*') {
    allowOrigin = origin && allowed.includes(origin) ? origin : allowed[0];
  }
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type, x-telegram-init-data, x-gd-dev-id, x-gd-dev-name',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function json(payload, status, cors) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...cors },
  });
}

async function readProgress(env, userId) {
  return env.DB.prepare('SELECT data, revision, updated_at FROM progress WHERE user_id = ?').bind(userId).first();
}

async function writeProgress(env, user, incoming, existing) {
  const existingProgress = existing ? (() => {
    try { return JSON.parse(existing.data); } catch { return null; }
  })() : null;
  const merged = existingProgress ? mergeProgress(incoming, existingProgress) : sanitizeProgress(incoming);
  const now = Date.now();
  const revision = existing ? Math.max(0, Number(existing.revision) || 0) + 1 : 1;
  const statements = [
    env.DB.prepare(
      `INSERT INTO progress (user_id, data, revision, updated_at, display_name)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         data = excluded.data,
         revision = excluded.revision,
         updated_at = excluded.updated_at,
         display_name = excluded.display_name`,
    ).bind(user.id, JSON.stringify(merged), revision, now, user.name),
  ];
  const addBest = (trackId, bikeId, timeMs) => {
    statements.push(
      env.DB.prepare(
        `INSERT INTO bests (track_id, user_id, bike_id, time_ms, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(track_id, user_id, bike_id) DO UPDATE SET
           time_ms = CASE WHEN excluded.time_ms < bests.time_ms THEN excluded.time_ms ELSE bests.time_ms END,
           updated_at = CASE WHEN excluded.time_ms < bests.time_ms THEN excluded.updated_at ELSE bests.updated_at END`,
      ).bind(String(trackId).slice(0, 32), user.id, bikeId, timeMs, now),
    );
  };
  // Old clients only know `best`: those records belong to the legacy class.
  for (const [trackId, timeMs] of Object.entries(merged.best)) addBest(trackId, LEGACY_BIKE, timeMs);
  for (const [bikeId, times] of Object.entries(merged.bikeBest)) {
    for (const [trackId, timeMs] of Object.entries(times)) addBest(trackId, bikeId, timeMs);
  }
  await env.DB.batch(statements);
  return { progress: merged, revision, updatedAt: now };
}

async function leaderboard(env, url, cors) {
  const trackId = String(url.searchParams.get('track') || '').slice(0, 32);
  const rawLimit = Number(url.searchParams.get('limit') || 20);
  const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(50, Math.floor(rawLimit))) : 20;
  const bikeId = String(url.searchParams.get('bike') || '').slice(0, 32);
  if (!trackId) return json({ code: 'bad_request', message: 'Нужен параметр track.' }, 400, cors);
  const query = bikeId
    ? env.DB.prepare(
        `SELECT b.time_ms, b.bike_id, COALESCE(p.display_name, 'Игрок') AS name
         FROM bests b JOIN progress p ON p.user_id = b.user_id
         WHERE b.track_id = ? AND b.bike_id = ? ORDER BY b.time_ms ASC LIMIT ?`,
      ).bind(trackId, bikeId, limit)
    : env.DB.prepare(
        `SELECT b.time_ms, b.bike_id, COALESCE(p.display_name, 'Игрок') AS name
         FROM bests b JOIN progress p ON p.user_id = b.user_id
         WHERE b.track_id = ? ORDER BY b.time_ms ASC LIMIT ?`,
      ).bind(trackId, limit);
  const { results } = await query.all();
  return json(
    {
      track: trackId,
      bike: bikeId || null,
      rows: results.map((row, index) => ({
        rank: index + 1,
        bikeId: row.bike_id,
        name: row.name,
        timeMs: row.time_ms,
      })),
    },
    200,
    cors,
  );
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const cors = corsHeaders(env, origin);
    const url = new URL(request.url);

    // Isolated testflight1 API/DB. The workers.dev subdomain endpoint for new
    // Workers is currently rejecting enablement (Cloudflare 10013), so route
    // the separate Worker through a service binding on this stable host.
    if (url.pathname === '/testflight1' || url.pathname.startsWith('/testflight1/')) {
      if (!env.TESTFLIGHT1_API) return json({ code: 'testflight1_unconfigured' }, 503, cors);
      const user = await userFromRequest(request, env);
      const target = new URL(request.url);
      target.pathname = url.pathname.slice('/testflight1'.length) || '/';
      const forwarded = new Request(target, request);
      forwarded.headers.delete('x-gd-trusted-user-id');
      forwarded.headers.delete('x-gd-trusted-user-name');
      if (user) {
        forwarded.headers.set('x-gd-trusted-user-id', user.id);
        forwarded.headers.set('x-gd-trusted-user-name', encodeURIComponent(user.name));
      }
      return env.TESTFLIGHT1_API.fetch(forwarded);
    }
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (url.pathname === '/api/health' && request.method === 'GET') {
      return json({
        ok: true,
        service: 'gravity-defied-progress',
        authReady: Boolean(env.BOT_TOKEN || env.DEV_MODE === '1' || env.TRUST_GATEWAY_AUTH === '1'),
      }, 200, cors);
    }
    if (url.pathname === '/api/leaderboard' && request.method === 'GET') {
      try {
        return await leaderboard(env, url, cors);
      } catch (error) {
        console.error('[leaderboard]', error);
        return json({ code: 'server_error', message: 'Не удалось прочитать рейтинг.' }, 500, cors);
      }
    }
    if (url.pathname !== '/api/progress') {
      return json({ code: 'not_found' }, 404, cors);
    }
    if (request.method !== 'GET' && request.method !== 'POST') {
      return json({ code: 'method_not_allowed' }, 405, cors);
    }

    const user = await userFromRequest(request, env);
    if (!user) {
      return json({ code: 'unauthorized', message: 'Открой приложение через Telegram.' }, 401, cors);
    }

    try {
      const existing = await readProgress(env, user.id);
      if (request.method === 'GET') {
        let progress = null;
        if (existing) {
          try { progress = sanitizeProgress(JSON.parse(existing.data)); } catch { progress = null; }
        }
        return json({
          progress,
          revision: existing?.revision ?? 0,
          updatedAt: existing?.updated_at ?? null,
        }, 200, cors);
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return json({ code: 'bad_request', message: 'Нужен JSON с полем progress.' }, 400, cors);
      }
      if (!body || !body.progress || typeof body.progress !== 'object') {
        return json({ code: 'bad_request', message: 'Нужен JSON с полем progress.' }, 400, cors);
      }
      const result = await writeProgress(env, user, sanitizeProgress(body.progress), existing);
      return json(result, 200, cors);
    } catch (error) {
      console.error('[progress]', error);
      return json({ code: 'server_error', message: 'Хранилище временно недоступно.' }, 500, cors);
    }
  },
};
