// Deterministic screenshot scenes (?shot=cover|reel|log|caught&seed=1):
// real game states staged through the same state the player reaches, so
// every screenshot is a true render of the game's own code.
import { SPECIES, SURFACE_Y } from './config.js';
import { spawnFish, depthY } from './cove.js';
import { startFight } from './reel.js';

function stageLog(s) {
  s.day = 2; s.castsLeft = 7; s.castsMax = 12;
  s.coins = 186; s.totalEarned = 248; s.dayEarned = 62; s.caughtCount = 7;
  s.log = [
    { name: 'Pebble Perch', kg: 0.8, coins: 12, day: 1 },
    { name: 'Copper Bream', kg: 1.7, coins: 24, day: 1 },
    { name: 'Coral Trout', kg: 2.1, coins: 31, day: 1 },
    { name: 'Star Puffer', kg: 1.0, coins: 20, day: 1 },
    { name: 'Ribbon Minnow', kg: 0.3, coins: 7, day: 2 },
    { name: 'Velvet Eel', kg: 2.6, coins: 38, day: 2 },
    { name: 'Glass Squid', kg: 1.4, coins: 41, day: 2 },
  ];
  s.upgrades = { rod: 1, line: 1, basket: 0 };
  s.baitIdx = 2;
}

function stageFight(s, rng, speciesId, x, depth, tension, surging) {
  const sp = SPECIES.find((v) => v.id === speciesId);
  const fish = { sp, x, y: depthY(depth), dir: -1, speed: 0, phase: 1.2, scale: 1.15, state: 'hooked', tx: 0, ty: 0 };
  s.fish = [...spawnFish(rng, ['EBB', 'FLOW', 'FLOOD', 'SLACK'][s.tideIdx], 8).filter((f) => f.sp.id !== speciesId), fish];
  s.fight = startFight(rng, fish, x);
  s.fight.tension = tension;
  s.fight.distance = 0.42;
  s.fight.stamina = sp.fight * 0.55;
  s.fight.surging = surging;
  s.hookDepth = depth;
  s.hook = { x: x - sp.size * 0.55, y: fish.y };
  s.bobber = { x: s.hook.x + 34, y: SURFACE_Y };
  s.mode = 'reeling';
}

export function applyShot(s, rng, name) {
  stageLog(s);
  if (name === 'cover') {
    s.tideIdx = 2; s.tideT = 14; // FLOOD: the lantern koi rises
    stageFight(s, rng, 'koi', 612, 0.34, 0.46, 0);
    s.message = 'LANTERN KOI ON THE LINE!'; s.messageT = 9;
  } else if (name === 'reel') {
    s.tideIdx = 3; s.tideT = 22; // SLACK: slow giants
    stageFight(s, rng, 'cat', 668, 0.7, 0.93, 0.8);
    s.message = 'MOON CATFISH — DEEP!'; s.messageT = 9;
  } else if (name === 'log') {
    s.tideIdx = 1; s.tideT = 18;
    s.day = 1; s.castsLeft = 0; s.dayEarned = 87; s.coins = 214; s.totalEarned = 87;
    s.caughtCount = 4;
    s.log = s.log.slice(0, 4);
    s.fish = spawnFish(rng, 'FLOW', 9);
    s.mode = 'dayend';
  } else if (name === 'caught') {
    s.tideIdx = 1; s.tideT = 26;
    s.fish = spawnFish(rng, 'FLOW', 9);
    s.caughtCount = 8; s.coins = 228; s.totalEarned = 290; s.dayEarned = 104;
    s.log.push({ name: 'Moon Catfish', kg: 4.2, coins: 42, day: 2 });
    s.lastCatch = { sp: SPECIES.find((v) => v.id === 'cat'), kg: 4.2, coins: 42 };
    s.bobber = { x: 560, y: SURFACE_Y }; s.hook = { x: 540, y: depthY(0.5) };
    s.mode = 'caught';
  }
  return s;
}
