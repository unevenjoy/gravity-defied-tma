export const PROGRESS_VERSION = 3;

export const defaultProgress = () => ({
  best: {},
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
  return {
    ...left,
    best,
    finished: { ...left.finished, ...right.finished },
    plays: Math.max(left.plays, right.plays),
    seenHelp: left.seenHelp || right.seenHelp,
    sound: left.sound,
    classicKeys: left.classicKeys,
    lastTrack: left.lastTrack || right.lastTrack,
  };
}

