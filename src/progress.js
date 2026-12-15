export const PROGRESS_VERSION = 3;
export const LEGACY_BIKE = 'legacy';
export const BIKE_IDS = ['b100', 'b175', 'b220', 'b325'];

export const defaultProgress = () => ({
  best: {}, // old, untagged records: bike class "legacy"
  bikeBest: {}, // { bikeId: { trackId: milliseconds } }
  finished: {},
  plays: 0,
  seenHelp: false,
  sound: true,
  classicKeys: true,
  lastTrack: null,
  version: PROGRESS_VERSION,
});

export function sanitizeProgress(input) {
  const base = defaultProgress();
  if (!input || typeof input !== 'object') return base;
  const best = {};
  if (input.best && typeof input.best === 'object') {
    for (const [key, value] of Object.entries(input.best)) {
      const ms = Number(value);
      if (Number.isFinite(ms) && ms > 0 && ms < 60 * 60 * 1000) best[key] = Math.round(ms);
    }
  }
  const bikeBest = {};
  if (input.bikeBest && typeof input.bikeBest === 'object') {
    for (const [bikeId, times] of Object.entries(input.bikeBest)) {
      if (!BIKE_IDS.includes(bikeId) || !times || typeof times !== 'object') continue;
      const cleaned = {};
      for (const [key, value] of Object.entries(times)) {
        const ms = Number(value);
        if (Number.isFinite(ms) && ms > 0 && ms < 60 * 60 * 1000) cleaned[key] = Math.round(ms);
      }
      if (Object.keys(cleaned).length) bikeBest[bikeId] = cleaned;
    }
  }
  const finished = {};
  if (input.finished && typeof input.finished === 'object') {
    for (const [key, value] of Object.entries(input.finished)) {
      if (value) finished[key] = true;
    }
  }
  const version = Number(input.version) || 1;
  const legacy = version < PROGRESS_VERSION;
  return {
    ...base,
    best: legacy ? {} : best,
    bikeBest,
    finished,
    plays: Number.isFinite(Number(input.plays)) ? Math.max(0, Number(input.plays)) : 0,
    seenHelp: Boolean(input.seenHelp),
    sound: input.sound !== false,
    classicKeys: input.classicKeys !== false,
    lastTrack: typeof input.lastTrack === 'string' ? input.lastTrack : null,
    version: PROGRESS_VERSION,
  };
}

export function mergeProgress(a, b) {
  const left = sanitizeProgress(a);
  const right = sanitizeProgress(b);
  const best = { ...left.best };
  for (const [key, value] of Object.entries(right.best)) {
    best[key] = Math.min(best[key] ?? Infinity, value);
  }
  const bikeBest = {};
  for (const source of [left.bikeBest, right.bikeBest]) {
    for (const [bikeId, times] of Object.entries(source)) {
      const merged = { ...(bikeBest[bikeId] || {}) };
      for (const [trackId, value] of Object.entries(times)) {
        merged[trackId] = Math.min(merged[trackId] ?? Infinity, value);
      }
      bikeBest[bikeId] = merged;
    }
  }
  return {
    ...left,
    best,
    bikeBest,
    finished: { ...left.finished, ...right.finished },
    plays: Math.max(left.plays, right.plays),
    seenHelp: left.seenHelp || right.seenHelp,
    sound: left.sound,
    classicKeys: left.classicKeys,
    lastTrack: left.lastTrack || right.lastTrack,
  };
}

