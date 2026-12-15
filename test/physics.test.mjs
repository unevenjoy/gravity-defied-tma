import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseLevelPack, pointAt, segmentAt } from '../src/levels.js';
import { BIKES, createBike, stepBike, speedKmh, ENGINE_STEP, PHYSICS } from '../src/physics.js';

const buffer = await readFile(new URL('../assets/levels.mrg', import.meta.url));
const pack = parseLevelPack(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength));

test('bike settles on the opening track without exploding', () => {
  const track = pack.tracks[0];
  const bike = createBike(track, BIKES[0]);
  for (let i = 0; i < 240; i += 1) stepBike(bike, 1 / 120, { throttle: 0, brake: 0, lean: 0 });
  assert.ok(Number.isFinite(bike.x) && Number.isFinite(bike.y));
  assert.ok(Number.isFinite(bike.angle) && Number.isFinite(bike.vx) && Number.isFinite(bike.vy));
  assert.equal(bike.crashed, false);
});

test('bike is backed by the original six-body physics engine', () => {
  const bike = createBike(pack.tracks[0], BIKES[0]);
  assert.equal(PHYSICS.source, 'gravity-defied-web/GPL-2.0');
  assert.equal(bike.engine.bikeParts.length, 6);
  assert.equal(ENGINE_STEP, 0.015);
  assert.ok(bike.engine.levelLoader.gameLevel.pointsCount > 20);
});

test('full throttle completes Intro', () => {
  const track = pack.tracks[0];
  const bike = createBike(track, BIKES[0]);
  for (let i = 0; i < 1200 && !bike.finished && !bike.crashed; i += 1) {
    stepBike(bike, 1 / 120, { throttle: 1, brake: 0, lean: 0 });
  }
  assert.equal(bike.finished, true);
  assert.equal(bike.crashed, false);
  assert.ok(bike.elapsed < 12);
});

test('braking slows the bike on flat ground', () => {
  const track = pack.tracks[0];
  const bike = createBike(track, BIKES[0]);
  for (let i = 0; i < 180; i += 1) stepBike(bike, 1 / 120, { throttle: 1, brake: 0, lean: 0 });
  const before = Math.hypot(bike.vx, bike.vy);
  for (let i = 0; i < 90; i += 1) stepBike(bike, 1 / 120, { throttle: 0, brake: 1, lean: 0 });
  const after = Math.hypot(bike.vx, bike.vy);
  assert.ok(after < before);
});

function normalizeAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

function steerByAttitude(bike, track) {
  const mc = bike.engine.motoComponents;
  const fx = mc[1].xF16 / 16384;
  const fy = mc[1].yF16 / 16384;
  const rx = mc[2].xF16 / 16384;
  const ry = mc[2].yF16 / 16384;
  const engineAngle = Math.atan2(fy - ry, fx - rx);
  const segment = segmentAt(track, fx + 30);
  const slope = -Math.atan2(segment.dy, segment.dx);
  const difference = normalizeAngle(engineAngle - slope);
  let lean = difference > 0.25 ? 1 : difference < -0.25 ? -1 : 0;
  let braking = difference > 0.9;
  const ground = -pointAt(track, fx + 30).y;
  if (fy - ground > 12) {
    braking = false;
    lean = difference > 0.15 ? 1 : difference < -0.15 ? -1 : 0;
  }
  return { throttle: braking ? 0 : 1, brake: braking ? 1 : 0, lean };
}

test('Deep is passable with the original engine and ordinary steering', () => {
  const track = pack.leagues[0].tracks[5];
  assert.equal(track.name, 'Deep');
  const bike = createBike(track, BIKES[0]);
  for (let i = 0; i < 1500 && !bike.finished && !bike.crashed; i += 1) {
    stepBike(bike, ENGINE_STEP, steerByAttitude(bike, track));
  }
  assert.equal(bike.crashed, false);
  assert.equal(bike.finished, true);
});

test('all thirty tracks remain numerically stable for two seconds', () => {
  for (const track of pack.tracks) {
    const bike = createBike(track, BIKES[0]);
    for (let i = 0; i < 240; i += 1) stepBike(bike, 1 / 120, { throttle: 1, brake: 0, lean: 0 });
    for (const value of [bike.x, bike.y, bike.vx, bike.vy, bike.angle, bike.angularVelocity]) {
      assert.ok(Number.isFinite(value), `${track.name} produced a non-finite state`);
    }
  }
});

test('the physics solver is never called after a crash', () => {
  const track = pack.leagues[0].tracks[5];
  const bike = createBike(track, BIKES[0]);
  for (let i = 0; i < 800 && !bike.crashed; i += 1) {
    stepBike(bike, ENGINE_STEP, { throttle: 1, brake: 0, lean: 0 });
  }
  assert.equal(bike.crashed, true);
  const frozen = { x: bike.x, y: bike.y, elapsed: bike.elapsed, crashTimer: bike.crashTimer };
  for (let i = 0; i < 30; i += 1) stepBike(bike, ENGINE_STEP, { throttle: 0, brake: 0, lean: 0 });
  assert.equal(bike.x, frozen.x);
  assert.equal(bike.y, frozen.y);
  assert.equal(bike.elapsed, frozen.elapsed);
  assert.equal(bike.crashTimer, frozen.crashTimer);
});
