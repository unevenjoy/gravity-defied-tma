/**
 * Pure keyboard mapping for the classic Gravity Defied phone keypad and the
 * desktop-friendly arrows/WASD cluster. Kept separate from the DOM so the
 * combinations can be unit-tested.
 */
const CLASSIC_KEYS = {
  1: { gas: true, lean: -1 }, // gas + lean back
  2: { gas: true },
  3: { gas: true, lean: 1 }, // gas + lean forward
  4: { lean: -1 }, // lean back
  5: { brake: true },
  6: { lean: 1 }, // lean forward
  7: { brake: true, lean: -1 }, // brake + lean back
  9: { brake: true, lean: 1 }, // brake + lean forward
};

export function isClassicKeyCode(code) {
  return /^(?:Digit|Numpad)[1-9]$/.test(code);
}

/** Map held on-screen keypad digits ("1".."9") to the same actions. */
export function mapKeypadInput(digits) {
  let gas = false;
  let brake = false;
  let lean = 0;
  for (const digit of digits) {
    const action = CLASSIC_KEYS[String(digit)];
    if (!action) continue;
    if (action.gas) gas = true;
    if (action.brake) brake = true;
    if (action.lean) lean += action.lean;
  }
  return {
    throttle: gas ? 1 : 0,
    brake: brake ? 1 : 0,
    lean: Math.max(-1, Math.min(1, lean)),
  };
}

export function mapKeyboardInput(codes, classicKeys = true) {
  const has = (code) => codes.has(code);
  let gas = has('ArrowUp') || has('KeyW');
  let brake = has('ArrowDown') || has('KeyS');
  let lean = (has('ArrowRight') || has('KeyD') ? 1 : 0) - (has('ArrowLeft') || has('KeyA') ? 1 : 0);

  if (classicKeys) {
    for (const [number, action] of Object.entries(CLASSIC_KEYS)) {
      if (!has(`Digit${number}`) && !has(`Numpad${number}`)) continue;
      if (action.gas) gas = true;
      if (action.brake) brake = true;
      if (action.lean) lean += action.lean;
    }
  }

  lean = Math.max(-1, Math.min(1, lean));
  return {
    throttle: gas ? 1 : 0,
    brake: brake ? 1 : 0,
    lean,
  };
}

export { CLASSIC_KEYS };
