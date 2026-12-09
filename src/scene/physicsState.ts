import { BAUBLES, HotspotId } from './hotspots';

export interface Spring1D {
  value: number;
  velocity: number;
  target: number;
  stiffness: number;
  damping: number;
}

export interface Pendulum {
  angle: number;
  angularVelocity: number;
  stiffness: number;
  damping: number;
}

export interface Live2DRigState {
  time: number;

  // Smooth cursor / gyroscope look-at (-1..1)
  targetLookX: number;
  targetLookY: number;
  lookX: number;
  lookY: number;

  // Wind gust derived from cursor velocity + ambient breeze
  windX: number;
  windY: number;

  // Snowman rig
  snowmanBounce: Spring1D;
  snowmanWave: Spring1D;
  snowmanBlink: number; // 0 = open, 1 = closed
  snowmanBlinkTimer: number;
  snowmanBlush: number; // 0..1

  // Nutcracker rig
  nutcrackerBounce: Spring1D;
  drumImpulse: number; // 0..1 rapid vibration energy
  drumPhase: number;
  drumStreak: number;

  // 4 hanging glass baubles (independent pendulums!)
  baubles: Pendulum[];

  // Twin golden bells (coupled pendulums!)
  bellLeft: Pendulum;
  bellRight: Pendulum;

  // Lower props springs
  giftsBounce: Spring1D;
  candyBounce: Spring1D;
  gingerManBounce: Spring1D;
  gingerStarSpin: Spring1D;
  gingerHouseBounce: Spring1D;
  houseGlowBoost: number; // 0..1 extra candlelight when clicked
  stockingBounce: Spring1D;

  // Banner foil glint & celebration energy
  bannerPulse: number;
  celebration: number; // 0..1 decays smoothly

  // Beat pulse from Music Box (0..1)
  musicBeat: number;
  musicActive: boolean;

  // Hover state
  hoveredHotspot: HotspotId | null;
  hoveredBaubleIndex: number | null;
}

function createSpring(stiffness = 180, damping = 12): Spring1D {
  return { value: 0, velocity: 0, target: 0, stiffness, damping };
}

function stepSpring(s: Spring1D, dt: number): void {
  const force = (s.target - s.value) * s.stiffness;
  const accel = force - s.velocity * s.damping;
  s.velocity += accel * dt;
  s.value += s.velocity * dt;
  // Clamp extreme spikes
  if (Math.abs(s.value) > 4) s.value = Math.sign(s.value) * 4;
}

function stepPendulum(p: Pendulum, dt: number, externalTorque: number): void {
  const accel = -p.stiffness * Math.sin(p.angle) - p.damping * p.angularVelocity + externalTorque;
  p.angularVelocity += accel * dt;
  p.angle += p.angularVelocity * dt;
  const maxAngle = 0.52;
  if (p.angle > maxAngle) {
    p.angle = maxAngle;
    p.angularVelocity *= -0.35;
  } else if (p.angle < -maxAngle) {
    p.angle = -maxAngle;
    p.angularVelocity *= -0.35;
  }
}

export function createInitialRigState(): Live2DRigState {
  return {
    time: 0,
    targetLookX: 0,
    targetLookY: 0,
    lookX: 0,
    lookY: 0,
    windX: 0,
    windY: 0,

    snowmanBounce: createSpring(210, 11),
    snowmanWave: createSpring(140, 8),
    snowmanBlink: 0,
    snowmanBlinkTimer: 2.6,
    snowmanBlush: 0,

    nutcrackerBounce: createSpring(240, 13),
    drumImpulse: 0,
    drumPhase: 0,
    drumStreak: 0,

    baubles: BAUBLES.map((_, i) => ({
      angle: (i % 2 === 0 ? 1 : -1) * 0.02,
      angularVelocity: 0,
      stiffness: 19 + i * 2.2,
      damping: 1.35 + i * 0.08,
    })),

    bellLeft: { angle: 0, angularVelocity: 0, stiffness: 28, damping: 1.9 },
    bellRight: { angle: 0, angularVelocity: 0, stiffness: 26, damping: 1.85 },

    giftsBounce: createSpring(220, 12),
    candyBounce: createSpring(200, 10),
    gingerManBounce: createSpring(230, 10),
    gingerStarSpin: createSpring(120, 7),
    gingerHouseBounce: createSpring(190, 13),
    houseGlowBoost: 0.25,
    stockingBounce: createSpring(180, 10),

    bannerPulse: 0,
    celebration: 0,
    musicBeat: 0,
    musicActive: false,

    hoveredHotspot: null,
    hoveredBaubleIndex: null,
  };
}

export function stepRigState(
  state: Live2DRigState,
  rawDt: number,
  motionScale: number
): void {
  const dt = Math.min(rawDt, 0.05);
  state.time += dt;

  // Smooth cursor look-at interpolation (spring-like easing)
  const lookLerp = 1 - Math.exp(-7.5 * dt);
  state.lookX += (state.targetLookX - state.lookX) * lookLerp;
  state.lookY += (state.targetLookY - state.lookY) * lookLerp;

  // Decay cursor wind gust smoothly
  const windDecay = Math.exp(-3.8 * dt);
  state.windX *= windDecay;
  state.windY *= windDecay;

  // Decay energies
  state.drumImpulse = Math.max(0, state.drumImpulse - dt * 1.45);
  if (state.drumImpulse > 0.01) {
    state.drumPhase += dt * 44;
  }
  state.snowmanBlush = Math.max(0, state.snowmanBlush - dt * 0.35);
  state.houseGlowBoost = Math.max(0.18, state.houseGlowBoost - dt * 0.14);
  state.bannerPulse = Math.max(0, state.bannerPulse - dt * 0.55);
  state.celebration = Math.max(0, state.celebration - dt * 0.22);
  state.musicBeat = Math.max(0, state.musicBeat - dt * 3.8);

  // Natural snowman blinking cycle
  state.snowmanBlinkTimer -= dt;
  if (state.snowmanBlinkTimer <= 0) {
    state.snowmanBlink = 1;
    state.snowmanBlinkTimer = 2.8 + Math.random() * 3.4;
  } else if (state.snowmanBlink > 0) {
    state.snowmanBlink = Math.max(0, state.snowmanBlink - dt * 6.5);
  }

  // Music box subtle synchronized bobbing
  if (state.musicActive && state.musicBeat > 0.65 && motionScale > 0.2) {
    state.snowmanBounce.velocity += dt * 1.8 * motionScale;
    state.nutcrackerBounce.velocity += dt * 1.6 * motionScale;
  }

  // Celebration gentle ongoing dance
  if (state.celebration > 0.1 && motionScale > 0.2) {
    const pulse = Math.sin(state.time * 9.5) * state.celebration * 0.35;
    state.bellLeft.angularVelocity += pulse * dt * 8;
    state.bellRight.angularVelocity -= pulse * dt * 8;
  }

  // Step all 1D springs
  stepSpring(state.snowmanBounce, dt);
  stepSpring(state.snowmanWave, dt);
  stepSpring(state.nutcrackerBounce, dt);
  stepSpring(state.giftsBounce, dt);
  stepSpring(state.candyBounce, dt);
  stepSpring(state.gingerManBounce, dt);
  stepSpring(state.gingerStarSpin, dt);
  stepSpring(state.gingerHouseBounce, dt);
  stepSpring(state.stockingBounce, dt);

  // Step pendulum baubles with gentle ambient winter breeze + mouse wind
  const ambientWind = Math.sin(state.time * 1.15) * 0.22 + Math.sin(state.time * 2.7) * 0.08;
  for (let i = 0; i < state.baubles.length; i++) {
    const torque =
      (ambientWind * Math.cos(i * 1.3 + state.time * 0.4) + state.windX * 0.85) * motionScale;
    stepPendulum(state.baubles[i], dt, torque);
  }

  // Step golden bells with subtle opposing coupling
  const bellWind = (ambientWind * 0.7 + state.windX * 0.65) * motionScale;
  stepPendulum(state.bellLeft, dt, bellWind);
  stepPendulum(state.bellRight, dt, bellWind * 0.92);
}

/**
 * Triggers the Live2D physical impulse for an interacted hotspot.
 */
export function triggerHotspotImpulse(
  state: Live2DRigState,
  id: HotspotId,
  baubleIndex: number | null
): void {
  switch (id) {
    case 'snowman':
      state.snowmanBounce.velocity += 13.5;
      state.snowmanWave.velocity += 18.0;
      state.snowmanBlink = 1;
      state.snowmanBlush = 1;
      break;

    case 'nutcracker':
      state.nutcrackerBounce.velocity += 11.5;
      state.drumImpulse = 1.0;
      state.drumStreak += 1;
      break;

    case 'baubles': {
      const idx = baubleIndex ?? Math.floor(Math.random() * state.baubles.length);
      const dir = Math.random() > 0.5 ? 1 : -1;
      state.baubles[idx].angularVelocity += dir * 3.1;
      // Gently ripple neighbors
      for (let i = 0; i < state.baubles.length; i++) {
        if (i !== idx) {
          state.baubles[i].angularVelocity += -dir * 0.85;
        }
      }
      break;
    }

    case 'bells':
      state.bellLeft.angularVelocity -= 3.6;
      state.bellRight.angularVelocity += 3.6;
      break;

    case 'gifts':
      state.giftsBounce.velocity += 14.0;
      break;

    case 'candycane':
      state.candyBounce.velocity += 13.5;
      break;

    case 'gingerbread_man':
      state.gingerManBounce.velocity += 15.5;
      break;

    case 'gingerbread_star':
      state.gingerStarSpin.velocity += 14.5;
      break;

    case 'gingerbread_house':
      state.gingerHouseBounce.velocity += 10.5;
      state.houseGlowBoost = 1.0;
      break;

    case 'stocking':
      state.stockingBounce.velocity += 14.0;
      break;

    case 'banner':
      triggerCelebrationImpulse(state);
      break;
  }
}

export function triggerCelebrationImpulse(state: Live2DRigState): void {
  state.bannerPulse = 1.0;
  state.celebration = 1.0;
  state.snowmanBounce.velocity += 13;
  state.snowmanWave.velocity += 18;
  state.snowmanBlush = 1;
  state.nutcrackerBounce.velocity += 12;
  state.drumImpulse = 1.0;
  state.giftsBounce.velocity += 13;
  state.candyBounce.velocity += 11;
  state.gingerManBounce.velocity += 15;
  state.gingerStarSpin.velocity += 14;
  state.gingerHouseBounce.velocity += 10;
  state.houseGlowBoost = 1.0;
  state.stockingBounce.velocity += 12;
  state.bellLeft.angularVelocity -= 3.8;
  state.bellRight.angularVelocity += 3.8;
  state.baubles.forEach((b, i) => {
    b.angularVelocity += (i % 2 === 0 ? 1 : -1) * 2.8;
  });
}

/**
 * Applies soft cursor brush torque when pointer sweeps over baubles or bells.
 */
export function applyPointerBrush(
  state: Live2DRigState,
  u: number,
  v: number,
  velU: number,
  motionScale: number
): void {
  if (motionScale <= 0.05 || Math.abs(velU) < 0.0015) return;

  for (let i = 0; i < BAUBLES.length; i++) {
    const b = BAUBLES[i];
    const dx = u - b.x;
    const dy = v - b.y;
    if (dx * dx + dy * dy < b.radius * b.radius * 2.1) {
      state.baubles[i].angularVelocity += Math.max(-1.6, Math.min(1.6, velU * 26));
    }
  }

  // Brush twin bells
  const bdx = u - 0.855;
  const bdy = v - 0.775;
  if (bdx * bdx + bdy * bdy < 0.075 * 0.075) {
    const push = Math.max(-1.8, Math.min(1.8, velU * 28));
    state.bellLeft.angularVelocity += push;
    state.bellRight.angularVelocity += push * 0.85;
  }
}
