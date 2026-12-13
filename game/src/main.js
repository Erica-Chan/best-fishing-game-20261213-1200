// Moonjar Cove — game state and the cast → bite → reel → catch → log loop.
// The tide clock turns every 40 seconds; each window brings its own fish.
import {
  W, H, SCENE_W, SURFACE_Y, CAST_MIN_X, CAST_MAX_X, TIDES, BAITS, UPGRADES,
  CASTS_PER_DAY, DAYS, TIDE_SECONDS,
} from './config.js';
import { makeRng, clamp } from './random.js';
import { spawnFish, updateFish, pickBiter, rollCatch, depthY } from './cove.js';
import { startFight, updateFight } from './reel.js';
import { makeInput } from './input.js';
import { draw, panelButtons } from './render.js';
import { applyShot } from './shots.js';
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const rng = makeRng(seed);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function freshState() {
  return {
    mode: 'title', t: 0, day: 1,
    castsMax: CASTS_PER_DAY, castsLeft: CASTS_PER_DAY,
    coins: 30, totalEarned: 0, dayEarned: 0, caughtCount: 0, log: [],
    tideIdx: 1, tideT: TIDE_SECONDS, fish: [],
    aimX: 620, hookDepth: 0.45, power: 0, powerDir: 1, perfect: false,
    bobber: { x: 620, y: SURFACE_Y }, hook: { x: 620, y: depthY(0.45) },
    flyT: 0, flyFrom: { x: 0, y: 0 }, waitT: 0, bitesLeft: 2, biter: null,
    fight: null, lastCatch: null, baitIdx: 0,
    upgrades: { rod: 0, line: 0, basket: 0 },
    banner: null, message: '', messageT: 0, paused: false,
  };
}
let s = freshState();
s.fish = spawnFish(rng, TIDES[s.tideIdx].key);
const shot = params.get('shot');
if (shot) { applyShot(s, rng, shot); s.frozen = true; }

const input = makeInput(canvas, (e) => {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
});

function say(msg, secs = 2.2) { s.message = msg; s.messageT = secs; }
function banner(text, sub) { s.banner = { text, sub, t: 3.2 }; }

function turnTide() {
  s.tideIdx = (s.tideIdx + 1) % TIDES.length;
  s.tideT = TIDE_SECONDS;
  const tide = TIDES[s.tideIdx];
  banner(tide.label, tide.note);
  sfx.tide();
  if (s.mode !== 'reeling') s.fish = spawnFish(rng, tide.key);
}

function startDay(day) {
  s.day = day;
  s.castsMax = CASTS_PER_DAY + s.upgrades.basket * 3;
  s.castsLeft = s.castsMax;
  s.dayEarned = 0;
  s.mode = 'aim';
  banner(`DAY ${day}`, day === DAYS ? 'last day — mend that boat!' : 'the cove is awake');
}

function endCastToAim() {
  s.fight = null; s.biter = null;
  if (s.castsLeft <= 0) {
    s.mode = s.day >= DAYS ? 'gameover' : 'dayend';
    if (s.mode === 'gameover') sfx.catchFish();
  } else s.mode = 'aim';
}

function beginCast() {
  const bait = BAITS[s.baitIdx];
  if (s.coins < bait.cost) { s.baitIdx = 0; say('No coins for that bait — worm it is'); }
  else if (bait.cost) { s.coins -= bait.cost; }
  s.castsLeft--;
  s.mode = 'flying'; s.flyT = 0;
  s.flyFrom = { x: 316, y: 96 };
  s.bobber = { x: s.aimX, y: SURFACE_Y };
  sfx.cast();
}

function landBobber() {
  s.mode = 'waiting';
  s.bitesLeft = 2;
  s.waitT = 1.1 + rng() * 2.2 - BAITS[s.baitIdx].luck * 0.7;
  s.hook = { x: s.bobber.x - 14, y: depthY(s.hookDepth) };
  sfx.splash();
  if (s.perfect) say('PERFECT CAST! Big fish notice…');
}

function startBite() {
  const biter = pickBiter(rng, s.fish, s.hookDepth, BAITS[s.baitIdx], s.perfect);
  if (!biter) { s.waitT = 1.2; return; }
  s.biter = biter;
  biter.state = 'approach';
  biter.tx = s.hook.x + biter.sp.size * 0.4; biter.ty = s.hook.y;
  s.mode = 'bite'; s.waitT = 1.15; // strike window
  sfx.bite();
}

function missBite() {
  if (s.biter) { s.biter.state = 'flee'; s.biter.dir = 1; s.biter = null; }
  s.bitesLeft--;
  if (s.bitesLeft > 0) { s.mode = 'waiting'; s.waitT = 1.4 + rng() * 1.6; say('It slipped the hook — wait for another…'); }
  else { say('The bait is gone. Cast again.'); endCastToAim(); }
}

function hookFish() {
  const f = s.biter; s.biter = null;
  f.state = 'hooked'; f.dir = -1;
  f.x = s.hook.x + f.sp.size * 0.5; f.y = s.hook.y;
  s.fight = startFight(rng, f, f.x);
  s.mode = 'reeling';
  say(`${f.sp.name} on the line!`);
  sfx.hook();
}

function landCatch() {
  const f = s.fight.fish;
  const c = rollCatch(rng, f.sp);
  s.lastCatch = c;
  s.caughtCount++;
  s.coins += c.coins; s.totalEarned += c.coins; s.dayEarned += c.coins;
  s.log.push({ name: c.sp.name, kg: c.kg, coins: c.coins, day: s.day });
  s.fish = s.fish.filter((v) => v !== f);
  s.fish.push(...spawnFish(rng, TIDES[s.tideIdx].key, 1));
  s.fight = null;
  s.mode = 'caught';
  sfx.catchFish(); setTimeout(() => sfx.coin(), 350);
}

function snapLine() {
  const f = s.fight.fish;
  f.state = 'flee'; f.dir = 1;
  s.fight = null;
  say(`SNAP! The ${f.sp.name} took your hook…`, 2.8);
  sfx.snap();
  endCastToAim();
}

function buyUpgrade(u) {
  const lvl = s.upgrades[u.id];
  if (lvl >= u.max) { say(`${u.name} is already the best`); return; }
  if (s.coins < u.cost) { say(`Need ${u.cost} coins for ${u.name}`); return; }
  s.coins -= u.cost; s.upgrades[u.id]++;
  if (u.id === 'basket') { s.castsMax += 3; s.castsLeft += 3; }
  say(`${u.name} upgraded!`); sfx.buy();
}

function handleClick(p) {
  for (const b of panelButtons(s)) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      if (b.id.startsWith('bait:')) {
        s.baitIdx = BAITS.findIndex((v) => `bait:${v.id}` === b.id);
        say(`Bait: ${BAITS[s.baitIdx].name}`);
      } else {
        buyUpgrade(UPGRADES.find((v) => `up:${v.id}` === b.id));
      }
      return true;
    }
  }
  return false;
}

function update(dt) {
  s.t += dt;
  if (s.banner) s.banner.t -= dt;
  if (s.messageT > 0) s.messageT -= dt;
  if (s.frozen) { s.fish = updateFish(s.fish, dt, s.t); return; }
  if (input.consumePress('KeyM')) { setMuted(!isMuted()); say(isMuted() ? 'Muted' : 'Sound on'); }
  if (input.consumePress('KeyP') && s.mode !== 'title') s.paused = !s.paused;
  if (s.paused) return;
  // tide clock (frozen on title / day-end cards so the chart stays readable)
  if (['aim', 'charging', 'flying', 'waiting', 'bite', 'reeling', 'caught'].includes(s.mode)) {
    s.tideT -= dt;
    if (s.tideT <= 0) turnTide();
  }
  s.fish = updateFish(s.fish, dt, s.t);
  if (s.fish.filter((f) => f.state === 'swim').length < 6 && s.mode !== 'reeling') {
    s.fish.push(...spawnFish(rng, TIDES[s.tideIdx].key, 3));
  }

  // global keys
  if (input.consumePress('KeyR')) { const keep = s.mode; s = freshState(); s.fish = spawnFish(rng, TIDES[s.tideIdx].key); if (keep !== 'title') startDay(1); return; }
  for (let i = 0; i < 3; i++) if (input.consumePress(`Digit${i + 1}`)) s.baitIdx = i;
  for (let i = 0; i < 3; i++) if (input.consumePress(`Digit${i + 4}`)) buyUpgrade(UPGRADES[i]);
  if (input.clicked) { if (handleClick(input.clicked)) input.clicked = null; }

  const pressedAction = input.consumePress('Space') || input.consumePress('Enter') || !!input.clicked;
  if (input.clicked) input.clicked = null;

  switch (s.mode) {
    case 'title':
      if (pressedAction) { s.needRelease = true; startDay(1); }
      break;
    case 'aim': {
      if (input.mouseX < SCENE_W && input.mouseX > 240) s.aimX = clamp(input.mouseX, CAST_MIN_X, CAST_MAX_X);
      if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) s.aimX = clamp(s.aimX - 340 * dt, CAST_MIN_X, CAST_MAX_X);
      if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) s.aimX = clamp(s.aimX + 340 * dt, CAST_MIN_X, CAST_MAX_X);
      if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) s.hookDepth = clamp(s.hookDepth - 0.55 * dt, 0.03, 0.97);
      if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) s.hookDepth = clamp(s.hookDepth + 0.55 * dt, 0.03, 0.97);
      const holdToCharge = input.keys.has('Space') || (input.mouseDown && input.mouseX < SCENE_W);
      if (s.needRelease && !input.holding()) s.needRelease = false;
      if (holdToCharge && !s.needRelease) { s.mode = 'charging'; s.power = 0; s.powerDir = 1; }
      break;
    }
    case 'charging': {
      s.power += s.powerDir * dt * 1.15;
      if (s.power >= 1) { s.power = 1; s.powerDir = -1; }
      if (s.power <= 0) { s.power = 0; s.powerDir = 1; }
      if (!input.holding()) {
        s.perfect = s.power >= 0.65 && s.power <= 0.9;
        beginCast();
      }
      break;
    }
    case 'flying': {
      s.flyT += dt * 1.9;
      const t = clamp(s.flyT, 0, 1);
      const tx = s.aimX;
      s.bobber.x = s.flyFrom.x + (tx - s.flyFrom.x) * t;
      s.bobber.y = s.flyFrom.y + (SURFACE_Y - s.flyFrom.y) * t - Math.sin(t * Math.PI) * 130;
      if (t >= 1) { s.bobber = { x: tx, y: SURFACE_Y }; landBobber(); }
      break;
    }
    case 'waiting': {
      s.bobber.y = SURFACE_Y + Math.sin(s.t * 2.6) * 3;
      s.hook.x = s.bobber.x - 14 + Math.sin(s.t * 1.4) * 5;
      s.waitT -= dt;
      if (s.waitT <= 0) startBite();
      break;
    }
    case 'bite': {
      s.bobber.y = SURFACE_Y + 13 + Math.sin(s.t * 16) * 4; // plunged!
      s.waitT -= dt;
      if (pressedAction) hookFish();
      else if (s.waitT <= 0) missBite();
      break;
    }
    case 'reeling': {
      const f = s.fight;
      const result = updateFight(f, dt, input.holding(), s.upgrades.rod, s.upgrades.line);
      const fish = f.fish;
      const targetX = 268 + f.distance * 520;
      fish.x += (targetX - fish.x) * Math.min(1, dt * 3.2);
      fish.y += ((SURFACE_Y + 60 + fish.sp.depth * 250) - fish.y) * Math.min(1, dt * 1.6);
      fish.y += Math.sin(s.t * 11) * 26 * dt;
      fish.dir = -1;
      s.hook = { x: fish.x - fish.sp.size * 0.55, y: fish.y };
      s.bobber = { x: s.hook.x + 34, y: SURFACE_Y + Math.sin(s.t * 9) * 4 };
      if (input.holding() && Math.random() < dt * 9) sfx.reel();
      if (result === 'caught') landCatch();
      else if (result === 'snapped') snapLine();
      break;
    }
    case 'caught':
      if (pressedAction) { s.needRelease = true; endCastToAim(); }
      break;
    case 'dayend':
      if (pressedAction) { s.needRelease = true; startDay(s.day + 1); }
      break;
    case 'gameover':
      if (pressedAction) { s = freshState(); s.fish = spawnFish(rng, TIDES[s.tideIdx].key); startDay(1); }
      break;
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  input.endFrame();
  draw(ctx, s);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Playtest / screenshot harness hook.
window.__moonjar = () => ({
  mode: s.mode, day: s.day, castsLeft: s.castsLeft, coins: s.coins,
  totalEarned: s.totalEarned, caughtCount: s.caughtCount,
  tide: TIDES[s.tideIdx].key, logLength: s.log.length,
  fight: s.fight ? { tension: +s.fight.tension.toFixed(2), distance: +s.fight.distance.toFixed(2) } : null,
});
