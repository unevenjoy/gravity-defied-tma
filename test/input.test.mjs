import test from 'node:test';
import assert from 'node:assert/strict';
import { mapKeyboardInput, mapKeypadInput, isClassicKeyCode } from '../src/input.js';

const map = (keys, classicKeys = true) => mapKeyboardInput(new Set(keys), classicKeys);

test('classic phone keypad combinations match the requested scheme', () => {
  assert.deepEqual(map(['Digit1']), { throttle: 1, brake: 0, lean: -1 });
  assert.deepEqual(map(['Digit2']), { throttle: 1, brake: 0, lean: 0 });
  assert.deepEqual(map(['Digit3']), { throttle: 1, brake: 0, lean: 1 });
  assert.deepEqual(map(['Digit4']), { throttle: 0, brake: 0, lean: -1 });
  assert.deepEqual(map(['Digit5']), { throttle: 0, brake: 1, lean: 0 });
  assert.deepEqual(map(['Digit6']), { throttle: 0, brake: 0, lean: 1 });
  assert.deepEqual(map(['Digit7']), { throttle: 0, brake: 1, lean: -1 });
  assert.deepEqual(map(['Digit8']), { throttle: 0, brake: 0, lean: 0 });
  assert.deepEqual(map(['Digit9']), { throttle: 0, brake: 1, lean: 1 });
});

test('numpad keys and top-row digits are aliases', () => {
  assert.deepEqual(map(['Numpad1']), map(['Digit1']));
  assert.deepEqual(map(['Numpad9']), map(['Digit9']));
  assert.equal(isClassicKeyCode('Numpad5'), true);
  assert.equal(isClassicKeyCode('Digit5'), true);
  assert.equal(isClassicKeyCode('KeyW'), false);
});

test('arrows and WASD always work, even with classic keys disabled', () => {
  assert.deepEqual(map(['ArrowUp', 'ArrowLeft'], false), { throttle: 1, brake: 0, lean: -1 });
  assert.deepEqual(map(['KeyW', 'KeyD'], false), { throttle: 1, brake: 0, lean: 1 });
  assert.deepEqual(map(['ArrowDown', 'KeyS'], false), { throttle: 0, brake: 1, lean: 0 });
  assert.deepEqual(map(['Digit2'], false), { throttle: 0, brake: 0, lean: 0 });
});

test('simultaneous opposite leans cancel while combined controls still act', () => {
  assert.deepEqual(map(['Digit1', 'Digit3']), { throttle: 1, brake: 0, lean: 0 });
  assert.deepEqual(map(['ArrowRight', 'Digit6']), { throttle: 0, brake: 0, lean: 1 });
  assert.deepEqual(map(['ArrowRight', 'Digit4']), { throttle: 0, brake: 0, lean: 0 });
  assert.deepEqual(map(['ArrowUp', 'Digit5']), { throttle: 1, brake: 1, lean: 0 });
});


test('on-screen keypad digits produce the same combinations', () => {
  assert.deepEqual(mapKeypadInput(['1']), { throttle: 1, brake: 0, lean: -1 });
  assert.deepEqual(mapKeypadInput(['3']), { throttle: 1, brake: 0, lean: 1 });
  assert.deepEqual(mapKeypadInput(['4']), { throttle: 0, brake: 0, lean: -1 });
  assert.deepEqual(mapKeypadInput(['6']), { throttle: 0, brake: 0, lean: 1 });
  assert.deepEqual(mapKeypadInput(['5']), { throttle: 0, brake: 1, lean: 0 });
  assert.deepEqual(mapKeypadInput(['7']), { throttle: 0, brake: 1, lean: -1 });
  assert.deepEqual(mapKeypadInput(['9']), { throttle: 0, brake: 1, lean: 1 });
  assert.deepEqual(mapKeypadInput(['8']), { throttle: 0, brake: 0, lean: 0 });
  assert.deepEqual(mapKeypadInput(['2', '4']), { throttle: 1, brake: 0, lean: -1 });
  assert.deepEqual(mapKeypadInput(['2', '6']), { throttle: 1, brake: 0, lean: 1 });
});
