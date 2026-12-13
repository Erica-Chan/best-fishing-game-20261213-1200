// The cove's fish population. Only the current tide's species swim here,
// so the water itself tells you what the tide clock is doing.
import { SPECIES, SURFACE_Y, FLOOR_Y, SCENE_W, speciesForTide } from './config.js';
import { clamp } from './random.js';

export function depthY(depth) {
  return SURFACE_Y + 46 + depth * (FLOOR_Y - SURFACE_Y - 96);
}

export function spawnFish(rng, tideKey, count = 9) {
  const pool = speciesForTide(tideKey);
  const fish = [];
  for (let i = 0; i < count; i++) {
    // Rare fish are a rumour, not a resident: mostly common species.
    let sp = pool[Math.floor(rng() * pool.length)];
    if (sp.rare && rng() > 0.35) sp = pool.find((s) => !s.rare) || sp;
    fish.push({
      sp,
      x: 300 + rng() * (SCENE_W - 380),
      y: depthY(clamp(sp.depth + (rng() - 0.5) * 0.16, 0.04, 0.96)),
      dir: rng() < 0.5 ? -1 : 1,
      speed: 14 + rng() * 26,
      phase: rng() * Math.PI * 2,
      scale: 0.8 + rng() * 0.45,
      state: 'swim', // swim | approach | hooked | flee
      tx: 0, ty: 0,
    });
  }
  return fish;
}

export function updateFish(fish, dt, t) {
  for (const f of fish) {
    f.phase += dt * (f.state === 'hooked' ? 14 : 5);
    if (f.state === 'swim') {
      f.x += f.dir * f.speed * dt;
      f.y += Math.sin(t * 1.3 + f.phase) * 6 * dt;
      if (f.x < 262) { f.x = 262; f.dir = 1; }
      if (f.x > SCENE_W - 56) { f.x = SCENE_W - 56; f.dir = -1; }
      const home = depthY(f.sp.depth);
      f.y += (home - f.y) * dt * 0.25;
    } else if (f.state === 'approach') {
      const dx = f.tx - f.x, dy = f.ty - f.y;
      const d = Math.hypot(dx, dy) || 1;
      const sp = 150;
      f.x += (dx / d) * Math.min(sp * dt, d);
      f.y += (dy / d) * Math.min(sp * dt, d);
      f.dir = dx >= 0 ? 1 : -1;
    } else if (f.state === 'flee') {
      f.x += f.dir * 260 * dt;
      f.y += 40 * dt;
    }
    // hooked fish are positioned by the reel fight, not here
  }
  return fish.filter((f) => f.x > 180 && f.x < SCENE_W + 90);
}

// Which fish bites: depth match matters most, bait luck favours the valuable.
export function pickBiter(rng, fish, hookDepth, bait, perfectCast) {
  const candidates = fish.filter((f) => f.state === 'swim');
  if (!candidates.length) return null;
  let best = null, bestScore = -Infinity;
  for (const f of candidates) {
    const depthMatch = 1 - Math.abs(f.sp.depth - hookDepth);
    let score = depthMatch * 2 + rng() * 1.1;
    score += (f.sp.coins / 95) * (bait.luck + (perfectCast ? 0.3 : 0));
    if (f.sp.rare) score += bait.rareBoost * 3 - 0.55; // rare stays rare
    if (score > bestScore) { bestScore = score; best = f; }
  }
  return best;
}

export function rollCatch(rng, sp) {
  const kg = sp.kg[0] + rng() * (sp.kg[1] - sp.kg[0]);
  const sizeFrac = (kg - sp.kg[0]) / (sp.kg[1] - sp.kg[0] || 1);
  const coins = Math.max(2, Math.round(sp.coins * (0.7 + sizeFrac * 0.7)));
  return { sp, kg: Math.round(kg * 10) / 10, coins };
}

export { SPECIES };
