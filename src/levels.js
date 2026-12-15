/**
 * Gravity Defied .mrg level-pack reader.
 *
 * The original game stores three leagues in one big-endian archive:
 *   repeat 3x:
 *     int32 trackCount
 *     repeat trackCount:
 *       int32 absoluteOffset
 *       zero-terminated CP-1251 name
 *   at each offset:
 *     int8 formatByte (50 means a 20-byte author field follows)
 *     int32 startX, startY, finishX, finishY (pixels << 13)
 *     int16 pointCount
 *     int32 firstX, firstY (pixels << 13)
 *     pointCount - 1 deltas (int8 dx, int8 dy) or -1 + int32 x + int32 y
 *
 * Coordinates are converted to world pixels. The original game renders at a
 * low resolution, so these pixel values map almost 1:1 to CSS pixels at zoom 1.
 */

const POSITION_SCALE = 8192;
const LEAGUE_COUNT = 3;

const decodeCp1251 = (() => {
  let decoder;
  try {
    decoder = new TextDecoder('windows-1251');
  } catch {
    decoder = new TextDecoder('utf-8');
  }
  return (bytes) => decoder.decode(bytes);
})();

class Reader {
  constructor(buffer) {
    this.buffer = buffer;
    this.view = new DataView(buffer);
    this.pos = 0;
  }

  ensure(length) {
    if (this.pos + length > this.view.byteLength) {
      throw new RangeError(`Unexpected end of level pack at byte ${this.pos}`);
    }
  }

  i8() {
    this.ensure(1);
    return this.view.getInt8(this.pos++);
  }

  u8() {
    this.ensure(1);
    return this.view.getUint8(this.pos++);
  }

  i16() {
    this.ensure(2);
    const value = this.view.getInt16(this.pos, false);
    this.pos += 2;
    return value;
  }

  i32() {
    this.ensure(4);
    const value = this.view.getInt32(this.pos, false);
    this.pos += 4;
    return value;
  }

  string() {
    const start = this.pos;
    while (this.pos < this.view.byteLength && this.u8() !== 0) {}
    return decodeCp1251(new Uint8Array(this.buffer, start, this.pos - start - 1));
  }
}

function norm(value) {
  return Math.round(value * 1000) / 1000;
}

function pointAt(track, x) {
  const points = track.points;
  if (!points.length) return { x, y: 0 };
  if (x <= points[0].x) return points[0];
  if (x >= points[points.length - 1].x) return points[points.length - 1];

  let lo = 0;
  let hi = points.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (points[mid].x <= x) lo = mid;
    else hi = mid;
  }
  const a = points[lo];
  const b = points[hi];
  const t = b.x === a.x ? 0 : (x - a.x) / (b.x - a.x);
  return { x, y: a.y + (b.y - a.y) * t };
}

function segmentAt(track, x) {
  const points = track.points;
  if (points.length < 2) return null;
  let lo = 0;
  let hi = points.length - 1;
  if (x <= points[0].x) return makeSegment(track, 0, 0);
  if (x >= points[points.length - 1].x) return makeSegment(track, points.length - 2, 1);

  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (points[mid].x <= x) lo = mid;
    else hi = mid;
  }
  const t = points[hi].x === points[lo].x ? 0 : (x - points[lo].x) / (points[hi].x - points[lo].x);
  return makeSegment(track, lo, Math.max(0, Math.min(1, t)));
}

function makeSegment(track, index, t) {
  const a = track.points[index];
  const b = track.points[index + 1] || a;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length;
  const ny = dx / length;
  return {
    index,
    t,
    x1: a.x,
    y1: a.y,
    x2: b.x,
    y2: b.y,
    x: a.x + dx * t,
    y: a.y + dy * t,
    dx,
    dy,
    length,
    // Unit normal pointing away from the ground (canvas y grows down).
    nx: ny < 0 ? nx : -nx,
    ny: -Math.abs(ny),
    tx: dx / length,
    ty: dy / length,
  };
}

function nearestOnSegment(track, x, y) {
  const segment = segmentAt(track, x);
  if (!segment) return null;
  const a = { x: segment.x1, y: segment.y1 };
  const b = { x: segment.x2, y: segment.y2 };
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const denom = abx * abx + aby * aby;
  let t = denom > 0 ? ((x - a.x) * abx + (y - a.y) * aby) / denom : 0;
  t = Math.max(0, Math.min(1, t));
  let px = a.x + abx * t;
  let py = a.y + aby * t;

  // Near a convex vertex the closest point can belong to the adjacent
  // segment; inspect the neighbours for a better hit.
  for (const delta of [-1, 1]) {
    const index = segment.index + delta;
    if (index < 0 || index >= track.points.length - 1) continue;
    const s = makeSegment(track, index, 0);
    const dx = s.x2 - s.x1;
    const dy = s.y2 - s.y1;
    const d2 = dx * dx + dy * dy;
    let st = d2 > 0 ? ((x - s.x1) * dx + (y - s.y1) * dy) / d2 : 0;
    st = Math.max(0, Math.min(1, st));
    const qx = s.x1 + dx * st;
    const qy = s.y1 + dy * st;
    if ((qx - x) ** 2 + (qy - y) ** 2 < (px - x) ** 2 + (py - y) ** 2) {
      px = qx;
      py = qy;
    }
  }

  const dx = x - px;
  const dy = y - py;
  const dist = Math.hypot(dx, dy) || 0.0001;
  return {
    x: px,
    y: py,
    dx,
    dy,
    dist,
    nx: dx / dist,
    ny: dy / dist,
    segment,
  };
}

function parseTrack(reader, offset, leagueIndex, trackIndex) {
  reader.pos = offset;
  const format = reader.u8();
  let author = '';
  if (format === 50) {
    const bytes = new Uint8Array(reader.buffer, reader.pos, 20);
    author = decodeCp1251(bytes).replace(/\0.*$/u, '').trim();
    reader.pos += 20;
  }

  const startX = reader.i32() / POSITION_SCALE;
  const startY = reader.i32() / POSITION_SCALE;
  const finishX = reader.i32() / POSITION_SCALE;
  const finishY = reader.i32() / POSITION_SCALE;
  const pointCount = reader.i16();
  if (pointCount < 2 || pointCount > 20000) {
    throw new Error(`Track ${trackIndex + 1}: invalid point count ${pointCount}`);
  }

  const points = [];
  let x = reader.i32();
  let y = reader.i32();
  points.push({ x, y });

  for (let i = 1; i < pointCount; i += 1) {
    const dx = reader.i8();
    if (dx === -1) {
      x = reader.i32();
      y = reader.i32();
    } else {
      const dy = reader.i8();
      x += dx;
      y += dy;
    }
    // The original game discards points that do not move to the right.
    if (x > points[points.length - 1].x) points.push({ x, y });
  }

  if (points.length < 2) throw new Error(`Track ${trackIndex + 1}: not enough points`);

  // The original engine's world uses y-up. The TMA renderer and the old
  // heightfield helpers use canvas y-down, so mirror the height here once.
  for (const point of points) point.y = -point.y;

  const track = {
    id: `l${leagueIndex}-t${trackIndex}`,
    league: leagueIndex,
    index: trackIndex,
    number: trackIndex + 1,
    name: '',
    author,
    format,
    startX,
    startY: -startY,
    finishX,
    finishY: -finishY,
    points,
    startIndex: 0,
    finishIndex: points.length - 2,
  };

  track.startIndex = Math.max(0, points.findIndex((point) => point.x > startX) - 1);
  track.finishIndex = Math.max(0, points.findIndex((point) => point.x > finishX) - 1);

  decorateTrack(track);
  return track;
}

function decorateTrack(track) {
  const points = track.points;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let totalLength = 0;
  let sectionLength = 0;

  for (let i = 0; i < points.length; i += 1) {
    const p = points[i];
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
    if (i > 0) {
      const length = Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y);
      totalLength += length;
      if (p.x >= track.startX && points[i - 1].x <= track.finishX) sectionLength += length;
    }
  }

  track.bounds = { minX, maxX, minY, maxY };
  track.length = totalLength;
  track.raceLength = sectionLength || totalLength;
  track.width = Math.max(1, track.finishX - track.startX);

  const startGround = pointAt(track, track.startX).y;
  track.startGroundY = startGround;
  track.finishGroundY = pointAt(track, track.finishX).y;
  track.spawnY = Math.min(track.startY, startGround - 9);

  const profile = [];
  const samples = 36;
  for (let i = 0; i < samples; i += 1) {
    const x = track.startX + (track.width * i) / (samples - 1);
    profile.push(norm(pointAt(track, x).y));
  }
  const profileMin = Math.min(...profile);
  const profileMax = Math.max(...profile);
  track.profile = profile.map((value) =>
    norm(profileMax === profileMin ? 0.5 : (value - profileMin) / (profileMax - profileMin)),
  );

  let maxGrade = 0;
  for (let i = 1; i < points.length; i += 1) {
    const dx = Math.abs(points[i].x - points[i - 1].x);
    if (dx > 0.001) maxGrade = Math.max(maxGrade, Math.abs(points[i].y - points[i - 1].y) / dx);
  }
  track.maxGrade = maxGrade;
  track.difficulty = Math.max(0, Math.min(1, maxGrade / 1.6));
}

export function parseLevelPack(buffer) {
  const reader = new Reader(buffer);
  const leagues = [];
  let id = 0;

  for (let leagueIndex = 0; leagueIndex < LEAGUE_COUNT; leagueIndex += 1) {
    const count = reader.i32();
    if (count < 0 || count > 512) throw new Error(`Invalid track count ${count}`);
    const entries = [];
    for (let i = 0; i < count; i += 1) {
      const offset = reader.i32();
      const name = reader.string().replaceAll('_', ' ').trim();
      entries.push({ offset, name });
    }
    leagues.push({ index: leagueIndex, entries });
  }

  for (const league of leagues) {
    league.tracks = league.entries.map((entry, trackIndex) => {
      const track = parseTrack(reader, entry.offset, league.index, trackIndex);
      track.name = entry.name || `Track ${trackIndex + 1}`;
      track.id = `l${league.index}-t${trackIndex}-${++id}`;
      return track;
    });
    league.name = league.tracks[0]?.name || `League ${league.index + 1}`;
    league.length = league.tracks.length;
  }

  const pack = {
    leagues,
    tracks: leagues.flatMap((league) => league.tracks),
    trackCount: leagues.reduce((sum, league) => sum + league.tracks.length, 0),
    rawBuffer: buffer,
  };
  // The original physics engine parses levels.mrg itself. Keep the exact
  // archive bytes alongside the lightweight metadata used by the UI.
  for (const track of pack.tracks) track.rawBuffer = buffer;
  return pack;
}

export async function loadLevelPack(url = new URL('../assets/levels.mrg', import.meta.url)) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load levels.mrg (${response.status})`);
  return parseLevelPack(await response.arrayBuffer());
}

export { pointAt, segmentAt, nearestOnSegment, POSITION_SCALE };
