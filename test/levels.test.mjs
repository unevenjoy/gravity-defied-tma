import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseLevelPack, pointAt, segmentAt } from '../src/levels.js';

const buffer = await readFile(new URL('../assets/levels.mrg', import.meta.url));
const pack = parseLevelPack(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength));

test('parses the original three leagues and thirty tracks', () => {
  assert.equal(pack.leagues.length, 3);
  assert.equal(pack.trackCount, 30);
  assert.deepEqual(pack.leagues.map((league) => league.tracks.length), [10, 10, 10]);
  assert.deepEqual(
    pack.tracks.map((track) => track.name),
    [
      'Intro', 'Shorty', 'Slope', 'Crackle', 'Knolls', 'Deep', 'Cliff', 'Hole', 'Original', 'Savvy',
      'Indoor', 'Spikeholes', 'Downhill', 'Hillclimb', 'Modesty', 'Blocks', 'Bumps', 'Spikehops', 'Pillar', 'Trenches',
      'Floorboards', 'Tip top', 'Dantes Peak', 'Abrupt', 'Undertaker', 'Liberty', 'Intense', '100%', 'Training day', 'Trial again',
    ],
  );
});

test('the first track matches the archive geometry', () => {
  const intro = pack.tracks[0];
  assert.equal(intro.startX, -49);
  assert.equal(intro.finishX, 433);
  assert.equal(intro.points.length, 45);
  assert.equal(intro.points[0].x, -380);
  // Parsed points are mirrored to the renderer's y-down convention.
  assert.equal(intro.points[0].y, -136);
});

test('every track is a finite, left-to-right heightfield', () => {
  for (const track of pack.tracks) {
    assert.ok(track.points.length >= 2, track.name);
    for (let i = 0; i < track.points.length; i += 1) {
      const point = track.points[i];
      assert.ok(Number.isFinite(point.x) && Number.isFinite(point.y), `${track.name} point ${i}`);
      if (i > 0) assert.ok(point.x > track.points[i - 1].x, `${track.name} point ${i} x-order`);
    }
    assert.ok(track.finishX > track.startX, `${track.name} finish`);
    assert.ok(track.profile.length === 36);
    assert.ok(track.profile.every((value) => value >= 0 && value <= 1));
    assert.ok(track.raceLength > 0);
    const sample = pointAt(track, track.startX + (track.finishX - track.startX) * 0.5);
    assert.ok(Number.isFinite(sample.y));
    assert.ok(segmentAt(track, track.startX).length > 0);
  }
});

test('parser is deterministic', () => {
  const second = parseLevelPack(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength));
  assert.deepEqual(
    second.tracks.map((track) => [track.name, track.points.length, track.startX, track.finishX]),
    pack.tracks.map((track) => [track.name, track.points.length, track.startX, track.finishX]),
  );
});
