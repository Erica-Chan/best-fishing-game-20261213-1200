// The reel fight: hold to reel, ease off when the fish surges.
// Tension lives in three zones — green is safe, amber warns, red snaps.
import { clamp } from './random.js';

export function startFight(rng, fish, startX) {
  return {
    fish,
    distance: clamp((startX - 250) / 560, 0.35, 1), // 1 = far out, 0 = at the pier
    tension: 0.3,
    stamina: fish.sp.fight,        // drains while you reel in the green
    surgeIn: 1.6 + rng() * 1.8,    // seconds until the next surge
    surging: 0,                    // seconds left of the current surge
    redTime: 0,                    // time spent in the red zone
    rng,
  };
}

// Returns 'caught' | 'snapped' | null.
export function updateFight(fight, dt, reeling, rodLevel, lineLevel) {
  const f = fight;
  f.surgeIn -= dt;
  if (f.surgeIn <= 0 && f.surging <= 0) {
    f.surging = 0.85;
    f.surgeIn = 1.7 + f.rng() * 2.0;
  }
  if (f.surging > 0) f.surging -= dt;

  const rodPower = 1 + rodLevel * 0.35;
  const forgiveness = 1 + lineLevel * 0.3;
  if (reeling) {
    const tired = f.stamina <= 0 ? 1.9 : 1;
    f.distance -= dt * 0.16 * rodPower * tired;
    f.tension += dt * (f.surging > 0 ? 0.95 : 0.34) / forgiveness;
    if (f.tension < 0.68) f.stamina -= dt * 0.32 * rodPower;
  } else {
    f.tension -= dt * 0.85;
    f.distance += dt * (f.surging > 0 ? 0.055 : 0.012); // it takes line back
    f.stamina = Math.min(f.fish.sp.fight, f.stamina + dt * 0.05);
  }
  f.tension = clamp(f.tension, 0, 1.15);
  f.distance = clamp(f.distance, 0, 1);

  if (f.tension >= 0.9) { f.redTime += dt; } else { f.redTime = Math.max(0, f.redTime - dt * 2); }
  if (f.redTime > 0.65) return 'snapped';
  if (f.distance <= 0.01) return 'caught';
  return null;
}

export function tensionZone(tension) {
  if (tension >= 0.9) return 'red';
  if (tension >= 0.68) return 'amber';
  return 'green';
}
