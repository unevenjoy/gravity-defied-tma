import { nearestOnSegment, pointAt, segmentAt } from './levels.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const TAU = Math.PI * 2;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STARS = (() => {
  const random = mulberry32(77031);
  return Array.from({ length: 90 }, () => ({
    x: random(),
    y: random() * 0.72,
    size: random() * 1.4 + 0.25,
    alpha: random() * 0.55 + 0.1,
    twinkle: random() * TAU,
  }));
})();

function roundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawSky(ctx, width, height, cameraX, time, options = {}) {
  const horizon = height * (options.horizon || 0.68);
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#08110f');
  sky.addColorStop(0.35, '#0a1513');
  sky.addColorStop(0.68, '#122019');
  sky.addColorStop(0.8, '#0b120e');
  sky.addColorStop(1, '#050807');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const moonX = width * (options.moonX || 0.79);
  const moonY = height * (options.moonY || 0.17);
  const moonRadius = Math.min(width, height) * (options.moonSize || 0.043);

  const glow = ctx.createRadialGradient(moonX, moonY, 0, moonX, moonY, moonRadius * 8);
  glow.addColorStop(0, 'rgba(216, 255, 212, 0.14)');
  glow.addColorStop(0.18, 'rgba(171, 237, 160, 0.06)');
  glow.addColorStop(0.55, 'rgba(93, 150, 101, 0.025)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonRadius, 0, TAU);
  ctx.fillStyle = '#dff7d1';
  ctx.shadowColor = 'rgba(195, 255, 164, 0.65)';
  ctx.shadowBlur = moonRadius * 2.6;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(moonX + moonRadius * 0.28, moonY - moonRadius * 0.06, moonRadius * 0.94, 0, TAU);
  ctx.fillStyle = '#09120e';
  ctx.fill();
  ctx.restore();

  const starShift = (cameraX * 0.035) % width;
  for (const star of STARS) {
    const x = ((star.x * width - starShift) % width + width) % width;
    const y = star.y * height;
    const alpha = star.alpha * (0.72 + Math.sin(time * 0.9 + star.twinkle) * 0.28);
    ctx.fillStyle = `rgba(212, 244, 211, ${alpha})`;
    ctx.fillRect(x, y, star.size, star.size);
  }

  // Three slow mountain ridges. They are deliberately simple silhouettes:
  // enough parallax to sell depth without competing with the track.
  const ridgeLayers = [
    {
      base: horizon - height * 0.17,
      amplitude: height * 0.055,
      color: 'rgba(13, 29, 22, 0.78)',
      edge: 'rgba(54, 101, 65, 0.16)',
      parallax: 0.05,
      freq: 0.0055,
    },
    {
      base: horizon - height * 0.105,
      amplitude: height * 0.04,
      color: 'rgba(9, 21, 16, 0.9)',
      edge: 'rgba(45, 82, 53, 0.18)',
      parallax: 0.11,
      freq: 0.009,
    },
    {
      base: horizon - height * 0.045,
      amplitude: height * 0.023,
      color: 'rgba(6, 14, 10, 0.95)',
      edge: 'rgba(60, 105, 65, 0.1)',
      parallax: 0.2,
      freq: 0.015,
    },
  ];

  for (const layer of ridgeLayers) {
    const offset = cameraX * layer.parallax;
    ctx.beginPath();
    ctx.moveTo(-10, height);
    for (let x = -10; x <= width + 20; x += 18) {
      const wx = x + offset;
      const y =
        layer.base -
        Math.sin(wx * layer.freq + 1.1) * layer.amplitude -
        Math.sin(wx * layer.freq * 2.31 + 3.4) * layer.amplitude * 0.32 -
        Math.cos(wx * layer.freq * 0.57) * layer.amplitude * 0.5;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width + 20, height);
    ctx.closePath();
    ctx.fillStyle = layer.color;
    ctx.fill();
    ctx.strokeStyle = layer.edge;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  const haze = ctx.createLinearGradient(0, horizon - height * 0.18, 0, horizon + height * 0.1);
  haze.addColorStop(0, 'rgba(49, 86, 60, 0)');
  haze.addColorStop(0.55, 'rgba(57, 102, 66, 0.055)');
  haze.addColorStop(1, 'rgba(10, 18, 13, 0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, horizon - height * 0.2, width, height * 0.32);

  if (options.scanlines) {
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = '#000';
    for (let y = 0; y < height; y += 4) ctx.fillRect(0, y, width, 1);
    ctx.restore();
  }
}

const GAME_SKY_OPTIONS = { horizon: 0.64, moonX: 0.79, moonY: 0.17 };
const HERO_SKY_OPTIONS = { horizon: 0.52, moonX: 0.8, moonY: 0.2, moonSize: 0.07 };

/** The sky is static per viewport; keep it in a backbuffer instead of
 * rebuilding gradients, the moon glow, stars and ridge paths every frame. */
function makeSkyCache(width, height, dpr, options) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawSky(ctx, width, height, 0, 0, options);
  return canvas;
}

function visiblePoints(track, left, right) {
  const points = track.points;
  let lo = 0;
  let hi = points.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (points[mid].x < left) lo = mid + 1;
    else hi = mid;
  }
  const start = Math.max(0, lo - 2);
  lo = start;
  hi = points.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (points[mid].x <= right + 100) lo = mid;
    else hi = mid - 1;
  }
  return { start, end: Math.min(points.length - 1, lo + 1) };
}

function tracePoints(ctx, points, start, end) {
  // The physics uses straight segments; the renderer rounds the joints so
  // the low-poly original heightfield reads as a flowing ribbon on a phone.
  ctx.beginPath();
  ctx.moveTo(points[start].x, points[start].y);
  if (end - start < 2) {
    for (let i = start + 1; i <= end; i += 1) ctx.lineTo(points[i].x, points[i].y);
    return;
  }
  for (let i = start + 1; i < end; i += 1) {
    const p = points[i];
    const q = points[i + 1];
    ctx.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2);
  }
  ctx.lineTo(points[end].x, points[end].y);
}

function drawTerrain(ctx, track, camera, width, height, time) {
  const zoom = camera.zoom;
  const halfW = width / (2 * zoom);
  const left = camera.x - halfW - 80;
  const right = camera.x + halfW + 80;
  const bottom = camera.y + height / (2 * zoom) + 160;
  const { start, end } = visiblePoints(track, left, right);
  const points = track.points;
  if (end <= start) return;

  const top = Math.min(...points.slice(start, end + 1).map((p) => p.y));
  const groundGradient = ctx.createLinearGradient(0, top - 5, 0, bottom);
  groundGradient.addColorStop(0, 'rgba(18, 39, 25, 0.96)');
  groundGradient.addColorStop(0.2, 'rgba(11, 26, 17, 0.98)');
  groundGradient.addColorStop(0.62, 'rgba(6, 15, 10, 0.99)');
  groundGradient.addColorStop(1, '#030605');

  tracePoints(ctx, points, start, end);
  ctx.lineTo(points[end].x, bottom);
  ctx.lineTo(points[start].x, bottom);
  ctx.closePath();
  ctx.fillStyle = groundGradient;
  ctx.fill();

  // Back face of the ribbon, shifted up and right like the original's
  // pseudo-3D track. The vertical connectors make it read as terrain depth.
  const depthX = 5;
  const depthY = -12;
  ctx.save();
  ctx.globalAlpha = 0.34;
  ctx.strokeStyle = 'rgba(60, 129, 69, 0.44)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(points[start].x + depthX, points[start].y + depthY);
  for (let i = start + 1; i < end; i += 1) {
    const p = points[i];
    const q = points[i + 1];
    ctx.quadraticCurveTo(p.x + depthX, p.y + depthY, (p.x + q.x) / 2 + depthX, (p.y + q.y) / 2 + depthY);
  }
  ctx.lineTo(points[end].x + depthX, points[end].y + depthY);
  ctx.stroke();

  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = 'rgba(91, 170, 93, 0.55)';
  for (let i = start; i <= end; i += 5) {
    const p = points[i];
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + depthX, p.y + depthY);
    ctx.stroke();
  }

  // Contour lines under the surface.
  for (let layer = 1; layer <= 3; layer += 1) {
    ctx.globalAlpha = 0.055 - layer * 0.012;
    ctx.strokeStyle = layer === 1 ? '#7bb85c' : '#477653';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let i = start; i <= end; i += 1) {
      const p = points[i];
      if (i === start) ctx.moveTo(p.x + layer * 1.6, p.y + layer * 12);
      else ctx.lineTo(p.x + layer * 1.6, p.y + layer * 12);
    }
    ctx.stroke();
  }
  ctx.restore();

  // A dim secondary edge catches the eye at the top of a crest.
  tracePoints(ctx, points, start, end);
  ctx.strokeStyle = 'rgba(120, 200, 99, 0.2)';
  ctx.lineWidth = 7;
  ctx.stroke();

  tracePoints(ctx, points, start, end);
  ctx.strokeStyle = 'rgba(3, 10, 6, 0.95)';
  ctx.lineWidth = 3.2;
  ctx.stroke();

  ctx.save();
  ctx.shadowColor = 'rgba(143, 255, 104, 0.45)';
  ctx.shadowBlur = 11;
  tracePoints(ctx, points, start, end);
  ctx.strokeStyle = '#7df26c';
  ctx.lineWidth = 1.45;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();

  tracePoints(ctx, points, start, end);
  ctx.strokeStyle = 'rgba(211, 255, 180, 0.28)';
  ctx.lineWidth = 0.55;
  ctx.stroke();

  // Ground studs / survey marks.
  ctx.save();
  ctx.strokeStyle = 'rgba(183, 255, 152, 0.18)';
  ctx.lineWidth = 0.65;
  for (let i = start; i <= end; i += 4) {
    const p = points[i];
    if (p.x < left || p.x > right) continue;
    ctx.beginPath();
    ctx.moveTo(p.x + 1.5, p.y + 2.5);
    ctx.lineTo(p.x + 2.8, p.y + 8);
    ctx.stroke();
  }
  ctx.restore();

  drawFlags(ctx, track, camera, left, right, time);
  drawStartFinishMarks(ctx, track, left, right);
}

function drawFlags(ctx, track, camera, left, right, time) {
  const drawFlag = (x, finish) => {
    if (x < left - 20 || x > right + 20) return;
    const ground = pointAt(track, x).y;
    const height = finish ? 34 : 29;
    ctx.save();
    ctx.strokeStyle = finish ? 'rgba(235, 248, 229, 0.62)' : 'rgba(200, 255, 73, 0.55)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(x, ground);
    ctx.lineTo(x, ground - height);
    ctx.stroke();

    const wave = Math.sin(time * 2.1 + x * 0.05) * 1.2;
    if (finish) {
      const w = 18;
      const h = 11;
      for (let row = 0; row < 3; row += 1) {
        for (let col = 0; col < 4; col += 1) {
          ctx.fillStyle = (row + col) % 2 === 0 ? 'rgba(235, 248, 229, 0.82)' : 'rgba(8, 14, 10, 0.9)';
          ctx.fillRect(x + 1 + col * (w / 4), ground - height + row * (h / 3) + wave, w / 4, h / 3);
        }
      }
    } else {
      ctx.fillStyle = 'rgba(200, 255, 73, 0.55)';
      ctx.beginPath();
      ctx.moveTo(x + 1, ground - height + wave);
      ctx.lineTo(x + 13, ground - height + 3 + wave);
      ctx.lineTo(x + 1, ground - height + 9 + wave);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };

  drawFlag(track.startX, false);
  drawFlag(track.finishX, true);
}

function drawStartFinishMarks(ctx, track, left, right) {
  const drawMark = (x, color) => {
    if (x < left - 10 || x > right + 10) return;
    const ground = pointAt(track, x).y;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.8;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(x, ground - 3);
    ctx.lineTo(x, ground - 17);
    ctx.stroke();
    ctx.restore();
  };
  drawMark(track.startX, 'rgba(200, 255, 73, 0.32)');
  drawMark(track.finishX, 'rgba(237, 250, 230, 0.36)');
}

function drawWheel(ctx, x, y, radius, wheelAngle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(wheelAngle);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, TAU);
  ctx.fillStyle = '#080b09';
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = '#151b16';
  ctx.stroke();
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = 'rgba(176, 196, 178, 0.65)';
  ctx.beginPath();
  ctx.arc(0, 0, radius - 1.8, 0, TAU);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(191, 211, 191, 0.5)';
  ctx.lineWidth = 0.55;
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * TAU;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * (radius - 2.2), Math.sin(angle) * (radius - 2.2));
    ctx.lineTo(Math.cos(angle) * 1.2, Math.sin(angle) * 1.2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 1.7, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawBike(ctx, bike, options = {}) {
  const spec = bike.spec;
  const half = spec.wheelBase / 2;
  const radius = spec.wheelRadius;
  const lean = bike.lean || 0;
  const withRider = options.rider !== false;

  ctx.save();
  ctx.translate(bike.x, bike.y);
  ctx.rotate(bike.angle);

  // Rear wheel and front wheel.
  drawWheel(ctx, -half, 0, radius, bike.wheelAngle, spec.color);
  drawWheel(ctx, half, 0, radius, bike.wheelAngle + 0.08, spec.color);

  // The frame, engine and rider are authored at a 30px wheelbase. Scale that
  // rig to the actual bike so small trials bikes still have correct anatomy.
  const rigScale = spec.wheelBase / 30;
  const rigHalf = 15;
  const rigRadius = 5.4;
  ctx.save();
  ctx.scale(rigScale, rigScale);

  // A small warm bloom at the lamp; the big volumetric cone reads as a grey
  // wedge against the dark terrain, so it is deliberately left out.
  const lamp = ctx.createRadialGradient(half / rigScale + 2, -10, 0, half / rigScale + 2, -10, 13);
  lamp.addColorStop(0, 'rgba(255, 224, 158, 0.18)');
  lamp.addColorStop(1, 'rgba(255, 224, 158, 0)');
  ctx.fillStyle = lamp;
  ctx.beginPath();
  ctx.arc(half / rigScale + 2, -10, 13, 0, TAU);
  ctx.fill();

  // Forks and swingarm.
  ctx.strokeStyle = 'rgba(181, 198, 182, 0.78)';
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(rigHalf, 0);
  ctx.lineTo(8, -13);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(95, 111, 96, 0.92)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-rigHalf, 0);
  ctx.lineTo(-1, -1);
  ctx.stroke();

  // Frame, tank and seat.
  ctx.fillStyle = '#111711';
  ctx.strokeStyle = 'rgba(151, 167, 150, 0.7)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-rigHalf + 2, -1);
  ctx.lineTo(-8, -9);
  ctx.lineTo(1, -13);
  ctx.lineTo(9, -12);
  ctx.lineTo(6, -6);
  ctx.lineTo(0, -1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-5, -10);
  ctx.lineTo(1, -13);
  ctx.lineTo(9, -12);
  ctx.lineTo(10, -8);
  ctx.lineTo(1, -7);
  ctx.closePath();
  ctx.fillStyle = spec.color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(6, 12, 8, 0.8)';
  ctx.lineWidth = 0.6;
  ctx.stroke();

  ctx.fillStyle = '#080d09';
  ctx.beginPath();
  ctx.moveTo(-10, -10.5);
  ctx.lineTo(-1, -12);
  ctx.lineTo(-2, -9.5);
  ctx.lineTo(-11, -8.5);
  ctx.closePath();
  ctx.fill();

  // Engine and exhaust.
  ctx.beginPath();
  ctx.arc(-1, -3.2, 3.1, 0, TAU);
  ctx.fillStyle = '#1b221c';
  ctx.fill();
  ctx.strokeStyle = 'rgba(128, 145, 127, 0.65)';
  ctx.lineWidth = 0.7;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(182, 193, 177, 0.7)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(-4, -3);
  ctx.lineTo(-rigHalf - 2, -1.5);
  ctx.lineTo(-rigHalf - 3, 0.2);
  ctx.stroke();

  // Handlebars and fenders.
  ctx.strokeStyle = 'rgba(208, 222, 206, 0.85)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(8, -13);
  ctx.lineTo(12, -16);
  ctx.lineTo(15, -16);
  ctx.stroke();

  ctx.strokeStyle = spec.color;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(rigHalf, 0, rigRadius + 2.2, -2.45, -0.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-rigHalf, 0, rigRadius + 2, -2.25, -0.8);
  ctx.stroke();

  // Tail light and headlight.
  ctx.fillStyle = '#ff584d';
  ctx.beginPath();
  ctx.arc(-9.5, -10, 0.85, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffe0a1';
  ctx.beginPath();
  ctx.arc(rigHalf + 2.2, -10.3, 1.25, 0, TAU);
  ctx.fill();

  if (withRider) {
    drawRider(ctx, spec, lean, options);
  }

  ctx.restore();
  ctx.restore();
}

function drawRider(ctx, spec, lean, options = {}) {
  const shift = lean * 1.5;
  const crouch = options.air ? 0.7 : 0;
  const hip = { x: -5 + shift * 0.2, y: -13.2 - crouch };
  const chest = { x: 1.2 + shift, y: -20.5 - crouch };
  const head = { x: 3.4 + shift * 1.1, y: -25.2 - crouch };
  const hand = { x: 13.2, y: -16 };
  const elbow = { x: 7.4 + shift * 0.65, y: -19.1 };
  const knee = { x: -1.9 + shift * 0.25, y: -8 };
  const foot = { x: -4.2, y: -3.2 };

  // Legs.
  ctx.strokeStyle = '#1c2420';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hip.x, hip.y);
  ctx.lineTo(knee.x, knee.y);
  ctx.lineTo(foot.x, foot.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(171, 185, 167, 0.8)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(hip.x, hip.y);
  ctx.lineTo(knee.x, knee.y);
  ctx.lineTo(foot.x, foot.y);
  ctx.stroke();

  // Torso.
  ctx.strokeStyle = '#27332b';
  ctx.lineWidth = 5.7;
  ctx.beginPath();
  ctx.moveTo(hip.x, hip.y);
  ctx.lineTo(chest.x, chest.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(196, 217, 189, 0.72)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(hip.x, hip.y);
  ctx.lineTo(chest.x, chest.y);
  ctx.stroke();

  // Arm.
  ctx.strokeStyle = '#222d26';
  ctx.lineWidth = 2.7;
  ctx.beginPath();
  ctx.moveTo(chest.x, chest.y + 1);
  ctx.lineTo(elbow.x, elbow.y);
  ctx.lineTo(hand.x, hand.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(183, 201, 178, 0.7)';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(chest.x, chest.y + 1);
  ctx.lineTo(elbow.x, elbow.y);
  ctx.lineTo(hand.x, hand.y);
  ctx.stroke();

  // Helmet.
  ctx.beginPath();
  ctx.arc(head.x, head.y, 3.2, 0, TAU);
  ctx.fillStyle = '#e1eadb';
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 24, 18, 0.9)';
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(head.x + 1.2, head.y + 0.1, 1.05, 0, TAU);
  ctx.fillStyle = '#19221b';
  ctx.fill();
  ctx.strokeStyle = spec.color;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(head.x, head.y, 1.75, -0.9, 0.7);
  ctx.stroke();
}

class Particles {
  constructor() {
    this.items = [];
  }

  addDust(x, y, intensity = 1) {
    for (let i = 0; i < 3; i += 1) {
      this.items.push({
        type: 'dust',
        x: x + (Math.random() - 0.5) * 5,
        y: y + (Math.random() - 0.2) * 2,
        vx: -20 - Math.random() * 30,
        vy: -5 - Math.random() * 20,
        life: 0.5 + Math.random() * 0.4,
        maxLife: 0.9,
        size: 0.8 + Math.random() * 1.4 * intensity,
        color: '166, 155, 125',
      });
    }
  }

  addSpark(x, y) {
    for (let i = 0; i < 5; i += 1) {
      this.items.push({
        type: 'spark',
        x,
        y,
        vx: (Math.random() - 0.5) * 95,
        vy: -25 - Math.random() * 60,
        life: 0.18 + Math.random() * 0.24,
        maxLife: 0.42,
        size: 0.6 + Math.random() * 1.1,
        color: '224, 255, 168',
      });
    }
  }

  addCrash(x, y, vx, vy) {
    for (let i = 0; i < 26; i += 1) {
      const angle = Math.random() * TAU;
      const speed = 30 + Math.random() * 150;
      this.items.push({
        type: i % 4 === 0 ? 'spark' : 'debris',
        x,
        y,
        vx: vx * 0.15 + Math.cos(angle) * speed,
        vy: vy * 0.1 + Math.sin(angle) * speed - 45,
        life: 0.5 + Math.random() * 0.8,
        maxLife: 1.3,
        size: 0.8 + Math.random() * 2.2,
        color: i % 4 === 0 ? '255, 207, 104' : '142, 159, 137',
        rotate: Math.random() * TAU,
        spin: (Math.random() - 0.5) * 14,
      });
    }
  }

  addFinish(x, y) {
    const colors = ['200, 255, 73', '241, 255, 220', '255, 159, 90', '113, 213, 255'];
    for (let i = 0; i < 38; i += 1) {
      this.items.push({
        type: 'confetti',
        x: x + (Math.random() - 0.5) * 35,
        y: y - 20 - Math.random() * 35,
        vx: (Math.random() - 0.5) * 100,
        vy: -50 - Math.random() * 120,
        life: 1.1 + Math.random() * 0.9,
        maxLife: 2,
        size: 1 + Math.random() * 2,
        color: colors[i % colors.length],
        rotate: Math.random() * TAU,
        spin: (Math.random() - 0.5) * 18,
      });
    }
  }

  update(dt, track) {
    const gravity = 300;
    for (const p of this.items) {
      p.life -= dt;
      p.vy += gravity * dt * (p.type === 'dust' ? 0.06 : 1);
      p.vx *= Math.exp(-1.6 * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.rotate !== undefined) p.rotate += p.spin * dt;

      if (p.type === 'debris' || p.type === 'confetti') {
        const hit = nearestOnSegment(track, p.x, p.y);
        if (hit && hit.dist < p.size) {
          p.x += hit.nx * (p.size - hit.dist);
          p.y += hit.ny * (p.size - hit.dist);
          p.vy *= -0.25;
          p.vx *= 0.7;
        }
      }
    }
    this.items = this.items.filter((p) => p.life > 0).slice(-220);
  }

  draw(ctx) {
    for (const p of this.items) {
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = `rgba(${p.color}, ${p.type === 'dust' ? 0.16 : 0.9})`;
      if (p.type === 'spark') {
        ctx.strokeStyle = `rgba(${p.color}, 0.95)`;
        ctx.lineWidth = p.size * 0.7;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.015, p.y - p.vy * 0.015);
        ctx.stroke();
      } else if (p.type === 'dust') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.5 - alpha * 0.5), 0, TAU);
        ctx.fill();
      } else {
        ctx.translate(p.x, p.y);
        if (p.rotate !== undefined) ctx.rotate(p.rotate);
        ctx.fillRect(-p.size, -p.size * 0.55, p.size * 2, p.size * 1.1);
      }
      ctx.restore();
    }
  }
}

function createRagdoll(bike, track) {
  const cos = Math.cos(bike.angle);
  const sin = Math.sin(bike.angle);
  const size = bike.spec.wheelBase / 30;
  const toWorld = (x, y) => ({
    x: bike.x + x * size * cos - y * size * sin,
    y: bike.y + x * size * sin + y * size * cos,
  });
  const parts = [
    { ...toWorld(-5, -13), vx: bike.vx * 0.55, vy: bike.vy * 0.3 - 120 * size, r: 2.4 * size, color: '#27332b' },
    { ...toWorld(1, -20), vx: bike.vx * 0.7, vy: bike.vy * 0.4 - 170 * size, r: 2.6 * size, color: '#27332b' },
    { ...toWorld(4, -25), vx: bike.vx * 0.8 + 40 * size, vy: bike.vy * 0.5 - 230 * size, r: 3.2 * size, color: '#e1eadb' },
    { ...toWorld(13, -16), vx: bike.vx * 0.85 + 20 * size, vy: bike.vy * 0.5 - 210 * size, r: 1.6 * size, color: '#222d26' },
    { ...toWorld(-2, -8), vx: bike.vx * 0.6 - 20 * size, vy: bike.vy * 0.3 - 170 * size, r: 1.7 * size, color: '#1c2420' },
  ];
  const links = [
    [0, 1], [1, 2], [1, 3], [0, 4],
  ];
  return { parts, links, life: 1.8, track };
}

function updateRagdoll(ragdoll, dt) {
  ragdoll.life -= dt;
  for (const part of ragdoll.parts) {
    part.vy += 1500 * dt;
    part.vx *= Math.exp(-0.8 * dt);
    part.x += part.vx * dt;
    part.y += part.vy * dt;
    const hit = nearestOnSegment(ragdoll.track, part.x, part.y);
    if (hit && hit.dist < part.r) {
      part.x += hit.nx * (part.r - hit.dist);
      part.y += hit.ny * (part.r - hit.dist);
      part.vy *= -0.22;
      part.vx *= 0.72;
    }
  }
}

function drawRagdoll(ctx, ragdoll) {
  const alpha = clamp(ragdoll.life / 0.7, 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = 'rgba(206, 218, 195, 0.8)';
  ctx.lineWidth = 1.2;
  for (const [a, b] of ragdoll.links) {
    const pa = ragdoll.parts[a];
    const pb = ragdoll.parts[b];
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
  }
  for (const part of ragdoll.parts) {
    ctx.beginPath();
    ctx.arc(part.x, part.y, part.r, 0, TAU);
    ctx.fillStyle = part.color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(215, 229, 204, 0.55)';
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }
  ctx.restore();
}

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 1;
    this.height = 1;
    this.dpr = 1;
    this.track = null;
    this.bike = null;
    this.camera = { x: 0, y: 0, zoom: 1 };
    this.targetCamera = { x: 0, y: 0, zoom: 1 };
    this.time = 0;
    this.particles = new Particles();
    this.ragdoll = null;
    this.shakeUntil = 0;
    this.flash = 0;
    this.started = false;
    this.hero = false;
    this.resizeObserver = null;
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.skyCache = makeSkyCache(this.width, this.height, this.dpr, GAME_SKY_OPTIONS);
    const zoom = clamp(this.width / 215, 1.5, 2.3);
    this.camera.zoom = zoom;
    this.targetCamera.zoom = zoom;
  }

  setTrack(track, bike) {
    this.track = track;
    this.bike = bike;
    this.particles = new Particles();
    this.ragdoll = null;
    this.time = 0;
    this.flash = 0;
    this.shakeUntil = 0;
    this.resize();
    const zoom = this.camera.zoom;
    const lookAhead = 32;
    this.camera.x = track.startX + lookAhead;
    this.camera.y = track.startGroundY - 26;
    this.targetCamera.x = this.camera.x;
    this.targetCamera.y = this.camera.y;
    this.started = true;
  }

  stop() {
    this.started = false;
    this.ragdoll = null;
  }

  triggerShake(seconds = 0.3) {
    this.shakeUntil = this.time + seconds;
  }

  triggerFlash() {
    this.flash = 1;
  }

  addEvents(events) {
    for (const event of events) {
      if (event.type === 'dust') this.particles.addDust(event.x, event.y);
      else if (event.type === 'spark') this.particles.addSpark(event.x, event.y);
      else if (event.type === 'crash') {
        this.particles.addCrash(event.x, event.y, this.bike?.vx || 0, this.bike?.vy || 0);
        if (this.bike) this.ragdoll = createRagdoll(this.bike, this.track);
        this.triggerShake(0.34);
        this.triggerFlash();
      } else if (event.type === 'finish') {
        this.particles.addFinish(event.x, event.y);
        this.triggerShake(0.12);
      }
    }
  }

  update(dt, bike) {
    if (!this.started || !this.track) return;
    this.time += dt;
    this.bike = bike;
    this.particles.update(dt, this.track);
    if (this.ragdoll) updateRagdoll(this.ragdoll, dt);

    const ahead = clamp(bike.vx * 0.2, -14, 24);
    this.targetCamera.x = bike.x + ahead;
    const ground = pointAt(this.track, bike.x).y;
    const desiredY = bike.y - 18 + clamp((ground - bike.y) * 0.1, -20, 26);
    this.targetCamera.y = desiredY;
    const targetZoom = clamp(this.width / (bike.finished ? 240 : 215), 1.5, 2.3);
    this.targetCamera.zoom = targetZoom;

    const smooth = 1 - Math.exp(-7.5 * dt);
    this.camera.x += (this.targetCamera.x - this.camera.x) * smooth;
    this.camera.y += (this.targetCamera.y - this.camera.y) * (1 - Math.exp(-4.6 * dt));
    this.camera.zoom += (this.targetCamera.zoom - this.camera.zoom) * (1 - Math.exp(-4 * dt));
    this.flash = Math.max(0, this.flash - dt * 3.2);
  }

  drawShadow(ctx, bike) {
    const ground = pointAt(this.track, bike.x).y;
    const height = Math.max(0, ground - bike.y);
    const alpha = clamp(0.3 - height * 0.002, 0.06, 0.3);
    const scale = clamp(1 - height * 0.003, 0.45, 1);
    const segment = segmentAt(this.track, bike.x);
    const angle = segment ? Math.atan2(segment.dy, segment.dx) : 0;
    ctx.save();
    ctx.translate(bike.x, ground + 1.5);
    ctx.rotate(angle);
    ctx.scale(scale, 1);
    ctx.beginPath();
    ctx.ellipse(0, 0, bike.spec.wheelBase * 0.78, 2, 0, 0, TAU);
    ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
    ctx.fill();
    ctx.restore();
  }

  render(bike, options = {}) {
    if (!this.track || !bike) return;
    const ctx = this.ctx;
    const width = this.width;
    const height = this.height;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    let shakeX = 0;
    let shakeY = 0;
    if (options.paused) {
      ctx.save();
      ctx.globalAlpha = 0.72;
    }
    if (this.time < this.shakeUntil) {
      const strength = 3.2 * ((this.shakeUntil - this.time) / 0.34);
      shakeX = (Math.random() - 0.5) * strength;
      shakeY = (Math.random() - 0.5) * strength;
    }

    ctx.drawImage(this.skyCache, 0, 0, width, height);

    ctx.save();
    ctx.translate(width / 2 + shakeX, height * (this.viewAnchor || 0.65) + shakeY);
    ctx.scale(this.camera.zoom, this.camera.zoom);
    ctx.translate(-this.camera.x, -this.camera.y);

    drawTerrain(ctx, this.track, this.camera, width, height, this.time);
    this.drawShadow(ctx, bike);

    // A soft headlight pool on the ground ahead.
    if (!bike.crashed) {
      const aheadX = bike.x + Math.cos(bike.angle) * 48;
      const ground = pointAt(this.track, aheadX).y;
      const pool = ctx.createRadialGradient(aheadX, ground, 0, aheadX, ground, 36);
      pool.addColorStop(0, 'rgba(255, 217, 146, 0.11)');
      pool.addColorStop(1, 'rgba(255, 217, 146, 0)');
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = pool;
      ctx.beginPath();
      ctx.ellipse(aheadX, ground, 36, 12, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    if (!bike.crashed || !this.ragdoll) drawBike(ctx, bike, { rider: !this.ragdoll && !bike.crashed, air: !bike.onGround });
    else if (this.ragdoll) drawBike(ctx, bike, { rider: false, air: true });
    if (this.ragdoll) drawRagdoll(ctx, this.ragdoll);

    this.particles.draw(ctx);

    // Checkpoint light columns behind the finish line.
    this.drawFinishGlow(ctx);

    ctx.restore();

    // Screen-space speed streaks.
    const speed = Math.hypot(bike.vx, bike.vy);
    if (speed > 155 && !bike.crashed) {
      ctx.save();
      ctx.globalAlpha = clamp((speed - 155) / 120, 0, 0.26);
      ctx.strokeStyle = 'rgba(219, 255, 195, 0.7)';
      ctx.lineWidth = 0.7;
      for (let i = 0; i < 10; i += 1) {
        const y = ((i * 79 + this.time * 60) % height);
        const len = 16 + ((i * 37) % 42);
        ctx.beginPath();
        ctx.moveTo(width - ((i * 113 + this.time * 520) % width), y);
        ctx.lineTo(width - ((i * 113 + this.time * 520) % width) - len, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (this.flash > 0) {
      ctx.fillStyle = `rgba(240, 255, 218, ${this.flash * 0.28})`;
      ctx.fillRect(0, 0, width, height);
    }

    if (options.paused) ctx.restore();
  }

  drawFinishGlow(ctx) {
    const x = this.track.finishX;
    if (Math.abs(x - this.camera.x) > 300) return;
    const ground = pointAt(this.track, x).y;
    const glow = ctx.createLinearGradient(x, ground - 70, x, ground);
    glow.addColorStop(0, 'rgba(200, 255, 73, 0)');
    glow.addColorStop(0.5, 'rgba(200, 255, 73, 0.055)');
    glow.addColorStop(1, 'rgba(200, 255, 73, 0.16)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 15, ground - 70, 30, 70);
  }
}

export class HeroRenderer {
  constructor(canvas, track) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.track = track;
    this.width = 1;
    this.height = 1;
    this.dpr = 1;
    this.time = 0;
    this.path = [];
    this.resize();
  }

  setTrack(track) {
    this.track = track;
    this.buildPath();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.skyCache = makeSkyCache(this.width, this.height, this.dpr, HERO_SKY_OPTIONS);
    this.buildPath();
  }

  buildPath() {
    if (!this.track) return;
    const points = this.track.points;
    const minX = this.track.bounds.minX;
    const maxX = this.track.bounds.maxX;
    const minY = this.track.bounds.minY;
    const maxY = this.track.bounds.maxY;
    const padX = 22;
    const top = 62;
    const bottom = this.height - 32;
    const sx = (this.width - padX * 2) / Math.max(1, maxX - minX);
    const sy = Math.max(0.5, (bottom - top) / Math.max(1, maxY - minY));
    const scale = Math.min(sx, sy, 1.5);
    const contentH = (maxY - minY) * scale;
    const yOffset = top + (bottom - top - contentH) * 0.55;
    this.path = points.map((p) => ({
      x: padX + (p.x - minX) * scale,
      y: yOffset + (p.y - minY) * scale,
    }));
    this.scale = scale;
  }

  render(dt) {
    this.time += dt;
    if (!this.path.length) return;
    const ctx = this.ctx;
    const width = this.width;
    const height = this.height;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    ctx.drawImage(this.skyCache, 0, 0, width, height);

    // Atmospheric rings behind the route.
    ctx.save();
    ctx.globalAlpha = 0.2;
    ctx.strokeStyle = 'rgba(157, 221, 111, 0.16)';
    ctx.lineWidth = 0.7;
    for (let i = 1; i <= 4; i += 1) {
      ctx.beginPath();
      ctx.ellipse(width * 0.76, height * 0.42, i * 36, i * 13, -0.18, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();

    const last = this.path[this.path.length - 1];
    const first = this.path[0];

    // Track ribbon fill.
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    for (const p of this.path) ctx.lineTo(p.x, p.y);
    ctx.lineTo(last.x, height + 10);
    ctx.lineTo(first.x, height + 10);
    ctx.closePath();
    const fill = ctx.createLinearGradient(0, 70, 0, height);
    fill.addColorStop(0, 'rgba(19, 42, 27, 0.8)');
    fill.addColorStop(0.6, 'rgba(7, 16, 11, 0.93)');
    fill.addColorStop(1, 'rgba(3, 6, 4, 0.98)');
    ctx.fillStyle = fill;
    ctx.fill();

    // Depth copy.
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.strokeStyle = 'rgba(91, 166, 88, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    this.path.forEach((p, i) => {
      const x = p.x + 7;
      const y = p.y - 13;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();

    // Glow and edge.
    ctx.save();
    ctx.shadowColor = 'rgba(147, 255, 109, 0.55)';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    this.path.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.strokeStyle = '#8af56c';
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();

    // Route markers.
    ctx.save();
    ctx.setLineDash([2, 5]);
    ctx.strokeStyle = 'rgba(219, 255, 191, 0.15)';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < this.path.length; i += 9) {
      const p = this.path[i];
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x, p.y + 10);
      ctx.stroke();
    }
    ctx.restore();

    // Bike that patrols the profile.
    const total = this.path.length - 1;
    const t = (this.time * 0.075) % 1;
    const index = Math.min(total - 1, Math.floor(t * total));
    const localT = t * total - index;
    const p0 = this.path[index];
    const p1 = this.path[index + 1];
    const x = p0.x + (p1.x - p0.x) * localT;
    const y = p0.y + (p1.y - p0.y) * localT;
    const angle = Math.atan2(p1.y - p0.y, p1.x - p0.x);
    const bikeScale = clamp(this.scale * 2.4, 0.85, 1.5);
    const wheelBase = 32 * bikeScale * 0.72;
    const radius = 7 * bikeScale * 0.72;
    const bikeY = y - radius * 0.87;

    // Dust trail.
    for (let i = 0; i < 4; i += 1) {
      const trailX = x - 16 - i * 7;
      const trailY = y - 3 - Math.sin(this.time * 3 + i) * 1.5;
      ctx.beginPath();
      ctx.arc(trailX, trailY, 1.2 + i * 0.5, 0, TAU);
      ctx.fillStyle = `rgba(184, 218, 159, ${0.15 - i * 0.03})`;
      ctx.fill();
    }

    ctx.save();
    ctx.translate(x, bikeY);
    ctx.rotate(angle);
    ctx.scale(bikeScale * 0.72, bikeScale * 0.72);
    // Reuse a lightweight synthetic bike; the game draw function expects the
    // full state object, which is cheap to provide here.
    drawBike(ctx, {
      x: 0,
      y: 0,
      angle: 0,
      lean: Math.sin(this.time * 1.7) * 0.28,
      wheelAngle: this.time * 8,
      spec: {
        ...this.track.heroSpec,
        wheelBase: 32,
        wheelRadius: 7,
        color: '#c8ff49',
      },
    });
    ctx.restore();
  }
}

export { drawBike, drawSky, clamp };
