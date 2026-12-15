/**
 * Adapter around the original Gravity Defied physics engine.
 *
 * The simulation itself is the GPL-2.0 physics engine from gravity-defied-web
 * (see src/original/engine.mjs and src/original/NOTICE.md). This file only
 * maps its fixed-point body parts to the small view model used by the TMA
 * renderer and turns the engine's input/status protocol into the game's
 * throttle/brake/lean model.
 */
import { pointAt } from './levels.js';
import { GamePhysics, LevelLoader, FileStream } from './original/engine.mjs';

export const BIKES = [
  {
    id: 'b100',
    cc: 100,
    name: 'ENDURO',
    subtitle: 'Школа баланса',
    color: '#c8ff49',
    color2: '#6e8f21',
    wheelBase: 28,
    wheelRadius: 8.2,
  },
  {
    id: 'b175',
    cc: 175,
    name: 'CROSS',
    subtitle: 'Больше контроля',
    color: '#ffb454',
    color2: '#9d5f15',
    wheelBase: 28,
    wheelRadius: 8.2,
  },
  {
    id: 'b220',
    cc: 220,
    name: 'RALLY',
    subtitle: 'Скорость и риск',
    color: '#ff6f59',
    color2: '#9d2e22',
    wheelBase: 28,
    wheelRadius: 8.2,
  },
  {
    id: 'b325',
    cc: 325,
    name: 'PROTOTYPE',
    subtitle: 'Награда за 30 трасс',
    color: '#72d7ff',
    color2: '#1e718e',
    wheelBase: 28,
    wheelRadius: 8.2,
  },
];

// One engine tick in the original browser port. Two ticks are run per 30 ms
// outer step there; we keep the same 15 ms cadence.
export const ENGINE_STEP = 15 / 1000;
// The original outer loop adds 20 ms to the displayed timer per physics tick.
// Keep that timing so times are comparable with the original game.
export const ENGINE_TICK = 20 / 1000;
// The original collision path has an 8 px perspective offset when perspective
// is enabled. Keep the engine's default (it is the handling the original port
// uses) and apply the same offset to the view so wheels meet the art.
LevelLoader.isEnabledPerspective = true;

const VISUAL_Y_OFFSET = 8;
const FIXED_TO_PIXEL = 1 / 16384; // xF16/yF16 are pixels * 16384
const FIXED_TO_RADIAN = 1 / 65536;
const WHEEL_RADIUS = 8.2;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function leagueIndexFor(spec, track) {
  const index = BIKES.indexOf(spec);
  if (index >= 0) return index;
  const cc = Number(spec?.cc);
  const match = BIKES.findIndex((bike) => bike.cc === cc);
  return match >= 0 ? match : Math.max(0, Math.min(2, track?.league || 0));
}

function createEngine(track, spec) {
  if (!track?.rawBuffer) throw new Error('Track has no source levels.mrg buffer');
  const stream = new FileStream(track.rawBuffer);
  const loader = new LevelLoader(stream);
  loader.loadLevel(track.league, track.index);
  const engine = new GamePhysics(loader);
  engine.setMode(1);
  engine.setMotoLeague(leagueIndexFor(spec, track));
  engine.setInputDirection(0, 0);
  engine.syncRenderStateFromSimulation();
  engine.setMotoComponents();
  return { engine, loader };
}

function snapshot(bike) {
  const engine = bike.engine;
  engine.syncRenderStateFromSimulation();
  engine.setMotoComponents();
  const parts = engine.motoComponents;
  const frontX = parts[1].xF16 * FIXED_TO_PIXEL;
  const frontY = -parts[1].yF16 * FIXED_TO_PIXEL + VISUAL_Y_OFFSET;
  const rearX = parts[2].xF16 * FIXED_TO_PIXEL;
  const rearY = -parts[2].yF16 * FIXED_TO_PIXEL + VISUAL_Y_OFFSET;
  const newX = (frontX + rearX) / 2;
  const newY = (frontY + rearY) / 2;
  const newAngle = Math.atan2(frontY - rearY, frontX - rearX);

  if (bike._hasSnapshot) {
    bike.vx = (newX - bike.x) / ENGINE_STEP;
    bike.vy = (newY - bike.y) / ENGINE_STEP;
  }
  bike.x = newX;
  bike.y = newY;
  bike.angle = newAngle;
  bike.wheelAngle = parts[1].angleF16 * FIXED_TO_RADIAN;
  bike.angularVelocity = 0;
  bike.spec.wheelBase = Math.max(18, Math.hypot(frontX - rearX, frontY - rearY));
  bike._hasSnapshot = true;

  // Ground telemetry for the HUD/renderer. The original collision solver
  // applies its own impulses; this geometric estimate is only visual data.
  const frontGround = pointAt(bike.track, frontX).y;
  const rearGround = pointAt(bike.track, rearX).y;
  bike.frontContact = Math.abs(frontY - frontGround) < WHEEL_RADIUS + 3.5;
  bike.rearContact = Math.abs(rearY - rearGround) < WHEEL_RADIUS + 3.5;
  bike.onGround = bike.frontContact || bike.rearContact;

  // Engine's motoComponents[0] is the chassis mass point, useful for camera
  // following if the view centre drifts from the wheel midpoint.
  bike.chassisX = parts[0].xF16 * FIXED_TO_PIXEL;
  bike.chassisY = -parts[0].yF16 * FIXED_TO_PIXEL;
}

export function createBike(track, bikeSpec = BIKES[0]) {
  const spec = typeof bikeSpec === 'string' ? BIKES.find((bike) => bike.id === bikeSpec) || BIKES[0] : bikeSpec;
  const { engine, loader } = createEngine(track, spec);
  const bike = {
    spec,
    track,
    engine,
    loader,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    angle: 0,
    angularVelocity: 0,
    wheelAngle: 0,
    throttle: 0,
    brake: 0,
    lean: 0,
    onGround: false,
    rearContact: false,
    frontContact: false,
    rearNormal: 0,
    frontNormal: 0,
    airTime: 0,
    crashed: false,
    crashTimer: 0,
    finished: false,
    finishTimer: 0,
    elapsed: 0,
    topSpeed: 0,
    distance: 0,
    lastX: track.startX,
    dustTimer: 0,
    events: [],
    _accumulator: 0,
    _started: false,
    _hasSnapshot: false,
    _finishEmitted: false,
    _crashEmitted: false,
  };

  snapshot(bike);
  bike.axisX = bike.x;
  return bike;
}

export function setInput(bike, input) {
  bike.throttle = clamp(input.throttle || 0, 0, 1);
  bike.brake = clamp(input.brake || 0, 0, 1);
  bike.lean = clamp(input.lean || 0, -1, 1);
  const vertical = bike.throttle > 0.05 ? 1 : bike.brake > 0.05 ? -1 : 0;
  bike.engine.setInputDirection(vertical, bike.lean > 0.1 ? 1 : bike.lean < -0.1 ? -1 : 0);
}

function emit(bike, event) {
  bike.events.push(event);
}

export function stepBike(bike, dt, input = null) {
  if (input) setInput(bike, input);
  if (!(dt > 0) || bike.crashed) return bike;


  bike._accumulator = Math.min(0.25, bike._accumulator + dt);
  let guard = 0;
  while (bike._accumulator >= ENGINE_STEP && guard < 32) {
    guard += 1;
    bike._accumulator -= ENGINE_STEP;

    const status = bike.engine.updatePhysics();
    snapshot(bike);

    if (status === 3 || status === 5) {
      if (!bike.crashed) {
        bike.crashed = true;
        bike._crashEmitted = true;
        emit(bike, { type: 'crash', x: bike.x, y: bike.y });
      }
    } else if ((status === 1 || status === 2) && !bike.finished) {
      bike.finished = true;
      bike._finishEmitted = true;
      emit(bike, { type: 'finish', x: bike.x, y: bike.y });
    }

    if (status !== 4 && status !== 3 && status !== 5) bike._started = true;

    if (bike._started && !bike.crashed && !bike.finished) {
      bike.elapsed += ENGINE_TICK;
      bike.topSpeed = Math.max(bike.topSpeed, Math.hypot(bike.vx, bike.vy));
      bike.distance = Math.max(bike.distance, bike.x - bike.track.startX);
      bike.lastX = Math.max(bike.lastX, bike.x);
      if (!bike.onGround) bike.airTime += ENGINE_TICK;

      if (bike.rearContact && bike.throttle > 0.1 && Math.hypot(bike.vx, bike.vy) > 20) {
        bike.dustTimer -= ENGINE_STEP;
        if (bike.dustTimer <= 0) {
          bike.dustTimer = 0.04;
          const ground = pointAt(bike.track, bike.x).y;
          emit(bike, { type: 'dust', x: bike.x - 10, y: ground });
        }
      }
    }

    if (bike.crashed) bike.crashTimer += ENGINE_TICK;
    if (bike.finished) bike.finishTimer += ENGINE_TICK;
    if (bike.crashed || bike.finished) break;
  }
  return bike;
}

export function consumeEvents(bike) {
  const events = bike.events;
  bike.events = [];
  return events;
}

export function speedKmh(bike) {
  return Math.round(Math.hypot(bike.vx, bike.vy) * 0.62);
}

export function getRearWheel(bike) {
  const angle = bike.angle;
  const half = (bike.spec.wheelBase || 28) / 2;
  return { x: bike.x - Math.cos(angle) * half, y: bike.y - Math.sin(angle) * half };
}

export function getFrontWheel(bike) {
  const angle = bike.angle;
  const half = (bike.spec.wheelBase || 28) / 2;
  return { x: bike.x + Math.cos(angle) * half, y: bike.y + Math.sin(angle) * half };
}

export const PHYSICS = {
  source: 'gravity-defied-web/GPL-2.0',
  engineStepMs: ENGINE_STEP * 1000,
};

export { WHEEL_RADIUS };
