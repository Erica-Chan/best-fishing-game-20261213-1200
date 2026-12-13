// All drawing: the cove scene (sky, pier, fisher, cross-section water with
// the fish in it), the line and bobber, and every overlay card.
import { W, H, SCENE_W, SURFACE_Y, FLOOR_Y, PIER_X, TIDES, GOAL_COINS, speciesForTide } from './config.js';
import { depthY } from './cove.js';
import { tensionZone } from './reel.js';
import { clamp, lerp } from './random.js';
import { drawPanel, panelButtons } from './panel.js';

export { panelButtons };

const INK = '#12303f';
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function text(ctx, s, x, y, size, color = '#fff', align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function outlined(ctx, s, x, y, size, color, align = 'center') {
  ctx.font = `900 ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 7); ctx.strokeStyle = 'rgba(10,35,50,.85)';
  ctx.strokeText(s, x, y); ctx.fillStyle = color; ctx.fillText(s, x, y);
}

// One fish, drawn facing +x, centred on (x, y). size = body length in px.
export function drawFish(ctx, sp, x, y, size, dir = 1, phase = 0, alpha = 1) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(dir, 1); ctx.globalAlpha = alpha;
  const L = size, Hh = size * 0.42;
  const wag = Math.sin(phase) * size * 0.10;
  if (sp.pattern === 'glow') {
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, L * 0.95);
    g.addColorStop(0, 'rgba(255,196,64,.55)'); g.addColorStop(1, 'rgba(255,196,64,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, L * 0.95, 0, 7); ctx.fill();
  }
  if (sp.pattern === 'eel') {
    ctx.strokeStyle = sp.body; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      ctx.lineWidth = Hh * (0.62 - i * 0.07);
      ctx.beginPath();
      const x0 = L * 0.42 - i * L * 0.17;
      ctx.moveTo(x0, Math.sin(phase - i * 0.9) * Hh * 0.35);
      ctx.lineTo(x0 - L * 0.18, Math.sin(phase - (i + 1) * 0.9) * Hh * 0.35);
      ctx.stroke();
    }
    ctx.fillStyle = sp.fin;
    ctx.beginPath(); ctx.arc(L * 0.44, -Hh * 0.12, Hh * 0.13, 0, 7); ctx.fill();
    ctx.restore(); return;
  }
  if (sp.pattern === 'squid') {
    ctx.fillStyle = sp.body;
    ctx.beginPath();
    ctx.moveTo(L * 0.5, 0); ctx.quadraticCurveTo(L * 0.1, -Hh * 0.75, -L * 0.28, -Hh * 0.3);
    ctx.quadraticCurveTo(-L * 0.4, 0, -L * 0.28, Hh * 0.3);
    ctx.quadraticCurveTo(L * 0.1, Hh * 0.75, L * 0.5, 0); ctx.fill();
    ctx.strokeStyle = sp.fin; ctx.lineWidth = Math.max(2, size * 0.05); ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(-L * 0.3, i * Hh * 0.14);
      ctx.quadraticCurveTo(-L * 0.55, i * Hh * 0.22 + wag * 0.5, -L * 0.72, i * Hh * 0.3 + wag);
      ctx.stroke();
    }
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(L * 0.3, -Hh * 0.1, Math.max(2, size * 0.055), 0, 7); ctx.fill();
    ctx.restore(); return;
  }
  // tail
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.34, 0);
  ctx.lineTo(-L * 0.62, -Hh * 0.62 + wag);
  ctx.lineTo(-L * 0.54, wag * 0.4);
  ctx.lineTo(-L * 0.62, Hh * 0.62 + wag);
  ctx.closePath(); ctx.fill();
  // body
  const round = sp.pattern === 'puffer' ? 0.72 : 0.5;
  ctx.fillStyle = sp.body;
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.quadraticCurveTo(L * 0.18, -Hh * round * 1.5, -L * 0.2, -Hh * round);
  ctx.quadraticCurveTo(-L * 0.44, 0, -L * 0.2, Hh * round);
  ctx.quadraticCurveTo(L * 0.18, Hh * round * 1.5, L * 0.5, 0);
  ctx.fill();
  // belly light
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath(); ctx.ellipse(L * 0.08, Hh * 0.24, L * 0.3, Hh * 0.3, 0, 0, 7); ctx.fill();
  // patterns
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, 0, L * 0.46, Hh * 0.62, 0, 0, 7); ctx.clip();
  if (sp.pattern === 'bars' || sp.pattern === 'stripe') {
    ctx.fillStyle = sp.fin;
    for (let i = 0; i < 4; i++) ctx.fillRect(-L * 0.3 + i * L * 0.19, -Hh, L * 0.08, Hh * 2);
  } else if (sp.pattern === 'spots' || sp.pattern === 'puffer' || sp.pattern === 'glow') {
    ctx.fillStyle = sp.fin;
    const dots = [[-0.25, -0.2], [-0.05, 0.15], [0.12, -0.25], [0.28, 0.1], [-0.15, 0.3], [0.05, -0.05]];
    for (const [dx, dy] of dots) { ctx.beginPath(); ctx.arc(dx * L, dy * Hh * 1.6, size * 0.07, 0, 7); ctx.fill(); }
  } else if (sp.pattern === 'scales') {
    ctx.strokeStyle = sp.fin; ctx.lineWidth = Math.max(1.5, size * 0.03);
    for (let rI = -1; rI <= 1; rI++) for (let cI = 0; cI < 4; cI++) {
      ctx.beginPath(); ctx.arc(-L * 0.28 + cI * L * 0.18, rI * Hh * 0.42, size * 0.11, 0.3, 2.8); ctx.stroke();
    }
  }
  ctx.restore();
  if (sp.pattern === 'puffer') {
    ctx.strokeStyle = sp.fin; ctx.lineWidth = Math.max(2, size * 0.04); ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * L * 0.4, Math.sin(a) * Hh * 0.68);
      ctx.lineTo(Math.cos(a) * L * 0.52, Math.sin(a) * Hh * 0.92);
      ctx.stroke();
    }
  }
  if (sp.pattern === 'whiskers' || sp.pattern === 'glow') {
    ctx.strokeStyle = sp.fin; ctx.lineWidth = Math.max(2, size * 0.04); ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(L * 0.46, s * Hh * 0.12);
      ctx.quadraticCurveTo(L * 0.66, s * Hh * 0.3, L * 0.78, s * Hh * 0.18 + wag * 0.4); ctx.stroke();
    }
  }
  // dorsal + pectoral fin, eye, mouth
  ctx.fillStyle = sp.fin;
  ctx.beginPath(); ctx.moveTo(-L * 0.05, -Hh * 0.52); ctx.lineTo(L * 0.14, -Hh * 0.95); ctx.lineTo(L * 0.26, -Hh * 0.45); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(L * 0.08, Hh * 0.3, L * 0.13, Hh * 0.2, 0.7, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(L * 0.33, -Hh * 0.18, Math.max(2.5, size * 0.075), 0, 7); ctx.fill();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(L * 0.36, -Hh * 0.18, Math.max(1.5, size * 0.042), 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(18,48,63,.6)'; ctx.lineWidth = Math.max(1.5, size * 0.03);
  ctx.beginPath(); ctx.arc(L * 0.44, Hh * 0.08, size * 0.07, 0.4, 2.4); ctx.stroke();
  ctx.restore();
}

function drawSky(ctx, s) {
  const tide = TIDES[s.tideIdx];
  const g = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  g.addColorStop(0, tide.sky[0]); g.addColorStop(1, tide.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, SCENE_W, SURFACE_Y);
  // sun / low moon travelling with the tide clock
  const sx = 140 + tide.sun * 620, sy = 196 - Math.sin(tide.sun * Math.PI) * 110;
  const dark = tide.key === 'FLOOD';
  const glow = ctx.createRadialGradient(sx, sy, 6, sx, sy, 110);
  glow.addColorStop(0, dark ? 'rgba(220,232,255,.8)' : 'rgba(255,236,170,.9)');
  glow.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sx, sy, 110, 0, 7); ctx.fill();
  ctx.fillStyle = dark ? '#eef3ff' : '#fff3c4';
  ctx.beginPath(); ctx.arc(sx, sy, dark ? 26 : 34, 0, 7); ctx.fill();
  if (dark) { // stars + crescent shadow
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 46; i++) {
      const x = ((i * 173) % SCENE_W), y = 66 + ((i * 97) % 150);
      ctx.fillRect(x, y, 2.4, 2.4);
    }
    ctx.fillStyle = tide.sky[0];
    ctx.beginPath(); ctx.arc(sx + 13, sy - 7, 23, 0, 7); ctx.fill();
  }
  // clouds
  ctx.fillStyle = dark ? 'rgba(30,42,84,.55)' : 'rgba(255,255,255,.75)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 263 + s.t * (5 + i * 2)) % (SCENE_W + 220)) - 110;
    const cy = 92 + i * 34;
    for (const [dx, r] of [[0, 30], [34, 22], [-36, 20], [12, 18]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy, r, 0, 7); ctx.fill();
    }
  }
  // headland hills + pines
  ctx.fillStyle = dark ? '#26355e' : '#5d8a72';
  ctx.beginPath(); ctx.moveTo(0, SURFACE_Y);
  ctx.quadraticCurveTo(180, 168, 420, 238); ctx.quadraticCurveTo(640, 292, SCENE_W, 226);
  ctx.lineTo(SCENE_W, SURFACE_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = dark ? '#1b2949' : '#47755e';
  ctx.beginPath(); ctx.moveTo(0, SURFACE_Y);
  ctx.quadraticCurveTo(300, 214, 560, 268); ctx.quadraticCurveTo(740, 300, SCENE_W, 262);
  ctx.lineTo(SCENE_W, SURFACE_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = dark ? '#14213d' : '#35604c';
  for (let i = 0; i < 16; i++) {
    const x = 330 + i * 36, y = 252 + Math.sin(i * 1.7) * 14, hgt = 30 + (i % 4) * 7;
    ctx.beginPath(); ctx.moveTo(x, y - hgt); ctx.lineTo(x - 9, y); ctx.lineTo(x + 9, y); ctx.closePath(); ctx.fill();
  }
  // the lantern boat you are saving for, anchored far right
  const bx = 776, by = SURFACE_Y - 20 + Math.sin(s.t * 1.4) * 3;
  ctx.fillStyle = '#4a3226';
  ctx.beginPath(); ctx.moveTo(bx - 52, by); ctx.lineTo(bx + 54, by); ctx.lineTo(bx + 36, by + 20); ctx.lineTo(bx - 34, by + 20); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#4a3226'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 74); ctx.stroke();
  ctx.fillStyle = dark ? '#ffe9a8' : '#fff6d8';
  ctx.beginPath(); ctx.arc(bx, by - 80, 11, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(bx, by - 80, 13, 0, 7); ctx.stroke();
  ctx.fillStyle = dark ? 'rgba(238,243,255,.9)' : 'rgba(255,250,235,.95)';
  ctx.beginPath(); ctx.moveTo(bx + 4, by - 70); ctx.lineTo(bx + 4, by - 8); ctx.lineTo(bx + 42, by - 8); ctx.closePath(); ctx.fill();
}

function drawWater(ctx, s) {
  const dark = TIDES[s.tideIdx].key === 'FLOOD';
  const g = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  g.addColorStop(0, dark ? '#1d4e6e' : '#2e8fb8');
  g.addColorStop(0.55, dark ? '#143a58' : '#1f6f9c');
  g.addColorStop(1, dark ? '#0b2740' : '#155173');
  ctx.fillStyle = g; ctx.fillRect(0, SURFACE_Y, SCENE_W, H - SURFACE_Y);
  // light rays
  if (!dark) {
    ctx.fillStyle = 'rgba(190,240,255,.10)';
    for (let i = 0; i < 5; i++) {
      const x = 300 + i * 130 + Math.sin(s.t * 0.4 + i) * 16;
      ctx.beginPath(); ctx.moveTo(x, SURFACE_Y); ctx.lineTo(x + 44, SURFACE_Y);
      ctx.lineTo(x + 110, FLOOR_Y); ctx.lineTo(x + 30, FLOOR_Y); ctx.closePath(); ctx.fill();
    }
  }
  // floor, rocks, seaweed
  ctx.fillStyle = dark ? '#0e2c42' : '#c9b183';
  ctx.beginPath(); ctx.moveTo(0, FLOOR_Y + 16);
  for (let x = 0; x <= SCENE_W; x += 44) ctx.lineTo(x, FLOOR_Y + 10 + Math.sin(x * 0.02) * 7);
  ctx.lineTo(SCENE_W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = dark ? '#16364e' : '#8d99a4';
  for (const [x, r] of [[330, 30], [520, 22], [700, 36], [812, 24], [430, 16]]) {
    ctx.beginPath(); ctx.ellipse(x, FLOOR_Y + 12, r, r * 0.55, 0, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = dark ? '#1e5c4a' : '#2e8f6a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const x = 286 + i * 52, sway = Math.sin(s.t * 1.2 + i * 1.3) * 12, hgt = 52 + (i % 4) * 20;
    ctx.beginPath(); ctx.moveTo(x, FLOOR_Y + 14);
    ctx.quadraticCurveTo(x + sway, FLOOR_Y - hgt * 0.5, x + sway * 1.6, FLOOR_Y - hgt); ctx.stroke();
  }
  // bubbles + plankton
  ctx.fillStyle = 'rgba(220,245,255,.5)';
  for (let i = 0; i < 26; i++) {
    const x = 270 + ((i * 211) % 580);
    const y = FLOOR_Y - ((s.t * (14 + (i % 5) * 6) + i * 67) % 340);
    ctx.beginPath(); ctx.arc(x + Math.sin(s.t * 2 + i) * 4, y, 2 + (i % 3), 0, 7); ctx.fill();
  }
  // surface wave line
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= SCENE_W; x += 14) {
    const y = SURFACE_Y + Math.sin(x * 0.045 + s.t * 2.6) * 3.2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawPierAndFisher(ctx, s) {
  const dark = TIDES[s.tideIdx].key === 'FLOOD';
  // pier deck + posts
  ctx.fillStyle = '#7a5233';
  ctx.fillRect(0, SURFACE_Y - 14, 252, 16);
  ctx.fillStyle = '#96683f';
  for (let x = 4; x < 248; x += 34) ctx.fillRect(x, SURFACE_Y - 14, 28, 5);
  ctx.fillStyle = '#5f3f27';
  for (const x of [26, 118, 216]) ctx.fillRect(x, SURFACE_Y, 15, 190);
  // moonjar lantern on a post — the cove's namesake
  ctx.fillStyle = '#5f3f27'; ctx.fillRect(44, SURFACE_Y - 104, 8, 92);
  const lg = ctx.createRadialGradient(48, SURFACE_Y - 118, 3, 48, SURFACE_Y - 118, 62);
  lg.addColorStop(0, 'rgba(255,224,150,.95)'); lg.addColorStop(1, 'rgba(255,224,150,0)');
  ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(48, SURFACE_Y - 118, 62, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.ellipse(48, SURFACE_Y - 118, 15, 18, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(48, SURFACE_Y - 118, 15, 18, 0, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(48, SURFACE_Y - 136); ctx.lineTo(48, SURFACE_Y - 104); ctx.stroke();
  // bucket of the day's catch
  ctx.fillStyle = '#3f7d8c';
  ctx.beginPath(); ctx.moveTo(96, SURFACE_Y - 44); ctx.lineTo(140, SURFACE_Y - 44);
  ctx.lineTo(134, SURFACE_Y - 14); ctx.lineTo(102, SURFACE_Y - 14); ctx.closePath(); ctx.fill();
  if (s.caughtCount > 0) {
    const sp = speciesForTide(TIDES[s.tideIdx].key)[0];
    drawFish(ctx, sp, 118, SURFACE_Y - 50, 44, 1, s.t * 6);
  }
  // fisher: boots, coat, hat, arm to the rod grip
  const fx = PIER_X, fy = SURFACE_Y - 14;
  const lean = s.mode === 'reeling' ? (s.fight ? s.fight.tension * 9 : 0) : s.mode === 'charging' ? -s.power * 7 : 0;
  ctx.fillStyle = '#33424f';
  ctx.fillRect(fx - 15, fy - 52, 12, 52); ctx.fillRect(fx + 4, fy - 52, 12, 52);
  ctx.fillStyle = '#22282e';
  ctx.fillRect(fx - 18, fy - 8, 19, 8); ctx.fillRect(fx + 2, fy - 8, 19, 8);
  ctx.fillStyle = '#d9552c'; // rust-red coat
  ctx.beginPath();
  ctx.moveTo(fx - 20, fy - 46); ctx.lineTo(fx - 15 + lean, fy - 108);
  ctx.lineTo(fx + 16 + lean, fy - 108); ctx.lineTo(fx + 21, fy - 46); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(fx + 2 + lean, fy - 124, 16, 0, 7); ctx.fill();
  ctx.fillStyle = '#f2c14e'; // sou'wester hat
  ctx.beginPath(); ctx.ellipse(fx + 2 + lean, fy - 136, 27, 8, -0.08, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(fx + 2 + lean, fy - 138, 16, Math.PI, 0); ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(fx + 10 + lean, fy - 124, 2.6, 0, 7); ctx.fill();
  // rod: grip at hands, tip bends with tension / cast charge
  const grip = { x: fx + 26 + lean, y: fy - 92 };
  const bend = s.mode === 'reeling' && s.fight ? s.fight.tension * 46 : s.mode === 'charging' ? -s.power * 34 : 6;
  const tip = { x: fx + 148, y: fy - 196 + bend };
  ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(fx + 6 + lean, fy - 80); ctx.lineTo(grip.x, grip.y); ctx.stroke(); // arm
  ctx.strokeStyle = '#5b3a1e'; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(grip.x - 22, grip.y + 14);
  ctx.quadraticCurveTo(fx + 92, fy - 168 + bend * 0.4, tip.x, tip.y); ctx.stroke();
  ctx.fillStyle = '#c9d4da'; ctx.beginPath(); ctx.arc(grip.x - 6, grip.y + 8, 8, 0, 7); ctx.fill();
  return tip;
}

function drawLineAndHook(ctx, s, tip) {
  const inWater = ['waiting', 'bite', 'reeling'].includes(s.mode);
  if (s.mode === 'aim' || s.mode === 'charging') {
    // aim marker + dotted cast arc + hook-depth ghost
    const ax = s.aimX;
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(ax, SURFACE_Y + 2, 26 + Math.sin(s.t * 5) * 4, 8, 0, 0, 7); ctx.stroke();
    ctx.setLineDash([4, 9]); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + ax) / 2, tip.y - 90, ax, SURFACE_Y); ctx.stroke();
    ctx.setLineDash([]);
    const hy = depthY(s.hookDepth);
    ctx.setLineDash([3, 7]); ctx.strokeStyle = 'rgba(255,233,168,.8)';
    ctx.beginPath(); ctx.moveTo(ax, SURFACE_Y); ctx.lineTo(ax, hy); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(ax, hy, 6, 0, 7); ctx.fill();
    outlined(ctx, 'hook depth', ax + 12, hy, 17, '#ffe9a8', 'left');
    return;
  }
  if (!inWater && s.mode !== 'flying') return;
  const b = s.bobber;
  ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  const sag = s.mode === 'reeling' && s.fight ? 8 - s.fight.tension * 10 : 34;
  ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.min(tip.y, b.y) + sag + 40, b.x, b.y);
  ctx.stroke();
  if (inWater) {
    // leader line down to the hook (and the fish on it)
    ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(s.hook.x, s.hook.y); ctx.stroke();
    // ripples around the bobber
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 2; i++) {
      const r = 16 + ((s.t * 26 + i * 22) % 44);
      ctx.globalAlpha = 1 - r / 62;
      ctx.beginPath(); ctx.ellipse(b.x, SURFACE_Y + 3, r, r * 0.3, 0, 0, 7); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // bobber: red top, white bottom
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, 11, 0, 7); ctx.fill();
  ctx.fillStyle = '#e23b3b'; ctx.beginPath(); ctx.arc(b.x, b.y, 11, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y, 11, 0, 7); ctx.stroke();
  if (s.mode === 'bite') {
    const bounce = Math.abs(Math.sin(s.t * 10)) * 12;
    outlined(ctx, '!', b.x, b.y - 52 - bounce, 64, '#ffd23e');
    outlined(ctx, 'HOOK IT!', b.x, b.y - 96 - bounce, 30, '#fff');
  }
}

function drawDepthGauge(ctx, s) {
  const x = SCENE_W - 46, y0 = depthY(0), y1 = depthY(1);
  ctx.fillStyle = 'rgba(8,32,48,.55)'; rr(ctx, x - 13, y0 - 26, 26, y1 - y0 + 52, 12); ctx.fill();
  text(ctx, 'DEEP', x, y1 + 34, 12, '#bfe3f2', 'center');
  text(ctx, 'SHALLOW', x, y0 - 36, 12, '#bfe3f2', 'center');
  for (const sp of speciesForTide(TIDES[s.tideIdx].key)) {
    ctx.fillStyle = sp.body;
    ctx.beginPath(); ctx.arc(x, depthY(sp.depth), sp.rare ? 7 : 5.5, 0, 7); ctx.fill();
  }
  const hy = depthY(s.hookDepth);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.moveTo(x - 18, hy); ctx.lineTo(x - 6, hy - 8); ctx.lineTo(x - 6, hy + 8); ctx.closePath(); ctx.fill();
}

function drawTopHud(ctx, s) {
  ctx.fillStyle = 'rgba(8,32,48,.72)'; ctx.fillRect(0, 0, SCENE_W, 60);
  text(ctx, 'MOONJAR COVE', 18, 31, 27, '#ffe9a8');
  text(ctx, `DAY ${s.day}/3`, 268, 31, 24, '#fff');
  // casts left as bobber pips
  for (let i = 0; i < s.castsMax; i++) {
    const x = 392 + i * 21;
    ctx.fillStyle = i < s.castsLeft ? '#e23b3b' : 'rgba(255,255,255,.22)';
    ctx.beginPath(); ctx.arc(x, 26, 7.5, Math.PI, 0); ctx.fill();
    ctx.fillStyle = i < s.castsLeft ? '#fff' : 'rgba(255,255,255,.22)';
    ctx.beginPath(); ctx.arc(x, 26, 7.5, 0, Math.PI); ctx.fill();
  }
  text(ctx, `${s.castsLeft} casts`, 392 + s.castsMax * 21 + 8, 31, 19, '#bfe3f2');
  // tide clock
  const tide = TIDES[s.tideIdx];
  const frac = 1 - s.tideT / 40;
  text(ctx, tide.label, SCENE_W - 18, 22, 23, '#ffd23e', 'right');
  ctx.fillStyle = 'rgba(255,255,255,.25)'; rr(ctx, SCENE_W - 188, 40, 170, 9, 5); ctx.fill();
  ctx.fillStyle = '#ffd23e'; rr(ctx, SCENE_W - 188, 40, 170 * clamp(frac, 0, 1), 9, 5); ctx.fill();
}

function drawFightHud(ctx, s) {
  if (s.mode !== 'reeling' || !s.fight) return;
  const f = s.fight;
  const x = 240, w = 556, y = 644;
  ctx.fillStyle = 'rgba(8,32,48,.78)'; rr(ctx, x - 16, y - 46, w + 32, 86, 14); ctx.fill();
  const surging = f.surging > 0;
  outlined(ctx, surging ? 'SURGE! EASE OFF!' : 'HOLD TO REEL', x + w / 2, y - 26, 26, surging ? '#ff8a7a' : '#fff');
  // tension bar with green / amber / red zones
  ctx.fillStyle = '#39c26d'; rr(ctx, x, y, w * 0.68, 17, 8); ctx.fill();
  ctx.fillStyle = '#f2b63c'; ctx.fillRect(x + w * 0.68, y, w * 0.22, 17);
  ctx.fillStyle = '#e23b3b'; rr(ctx, x + w * 0.9, y, w * 0.1, 17, 8); ctx.fill();
  const tx = x + clamp(f.tension, 0, 1) * w;
  ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(tx, y - 7); ctx.lineTo(tx - 9, y - 19); ctx.lineTo(tx + 9, y - 19); ctx.closePath();
  ctx.fill(); ctx.stroke();
  text(ctx, 'LINE TENSION', x, y + 30, 14, '#bfe3f2');
  // fish stamina + distance
  const stam = clamp(f.stamina / f.fish.sp.fight, 0, 1);
  text(ctx, `${f.fish.sp.name} stamina`, x + w, y + 32, 13, '#bfe3f2', 'right');
  ctx.fillStyle = 'rgba(255,255,255,.25)'; rr(ctx, x + w - 170, y + 20, 170, 7, 4); ctx.fill();
  ctx.fillStyle = '#7ad0f2'; rr(ctx, x + w - 170, y + 20, 170 * stam, 7, 4); ctx.fill();
}

function drawPowerHud(ctx, s) {
  if (s.mode !== 'charging') return;
  const x = 352, w = 384, y = 636;
  ctx.fillStyle = 'rgba(8,32,48,.78)'; rr(ctx, x - 16, y - 40, w + 32, 76, 14); ctx.fill();
  outlined(ctx, 'RELEASE IN THE GOLD!', x + w / 2, y - 20, 24, '#ffe9a8');
  ctx.fillStyle = 'rgba(255,255,255,.25)'; rr(ctx, x, y, w, 18, 9); ctx.fill();
  ctx.fillStyle = '#ffd23e'; ctx.fillRect(x + w * 0.65, y, w * 0.25, 18);
  ctx.fillStyle = '#39c26d'; rr(ctx, x, y, w * clamp(s.power, 0, 1), 18, 9); ctx.fill();
}

function promptFor(s) {
  switch (s.mode) {
    case 'aim': return 'Aim with mouse / A,D · W,S hook depth · HOLD to charge the cast';
    case 'waiting': return 'Watch the bobber… strike when it plunges!';
    case 'reeling': return '';
    case 'caught': return 'SPACE / click to cast again';
    default: return '';
  }
}

function drawCards(ctx, s) {
  if (s.banner && s.banner.t > 0) {
    const a = clamp(s.banner.t, 0, 1);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(8,32,48,.8)'; rr(ctx, 192, 78, 500, 86, 16); ctx.fill();
    outlined(ctx, s.banner.text, 442, 108, 38, '#ffd23e');
    text(ctx, s.banner.sub, 442, 142, 20, '#dff2fb', 'center');
    ctx.globalAlpha = 1;
  }
  if (s.mode === 'caught' && s.lastCatch) {
    const c = s.lastCatch;
    ctx.fillStyle = 'rgba(8,32,48,.86)'; rr(ctx, 252, 168, 380, 252, 20); ctx.fill();
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3; rr(ctx, 252, 168, 380, 252, 20); ctx.stroke();
    outlined(ctx, c.sp.rare ? 'RARE CATCH!' : 'CAUGHT!', 442, 204, 40, c.sp.rare ? '#ffd23e' : '#fff');
    drawFish(ctx, c.sp, 442, 278, Math.min(150, c.sp.size * 1.7), 1, s.t * 9);
    text(ctx, c.sp.name, 442, 340, 32, '#ffe9a8', 'center');
    text(ctx, `${c.kg.toFixed(1)} kg    +${c.coins} coins    catch #${s.caughtCount}`, 442, 380, 24, '#dff2fb', 'center');
  }
  if (s.mode === 'title') {
    ctx.fillStyle = 'rgba(8,32,48,.62)'; ctx.fillRect(0, 60, SCENE_W, H - 60);
    outlined(ctx, 'MOONJAR COVE', 442, 196, 72, '#ffe9a8');
    text(ctx, 'Fish the tide windows. Mend the lantern boat.', 442, 252, 27, '#fff', 'center');
    text(ctx, `Earn ${GOAL_COINS} coins in 3 days — each tide brings different fish.`, 442, 292, 22, '#dff2fb', 'center');
    text(ctx, 'AIM mouse/A,D · DEPTH W,S · HOLD+RELEASE cast · STRIKE on the plunge', 442, 348, 20, '#bfe3f2', 'center');
    text(ctx, 'HOLD to reel · ease off when it surges · shop in the log panel', 442, 380, 20, '#bfe3f2', 'center');
    const pulse = 1 + Math.sin(s.t * 4) * 0.04;
    ctx.save(); ctx.translate(442, 456); ctx.scale(pulse, pulse);
    ctx.fillStyle = '#e23b3b'; rr(ctx, -170, -32, 340, 64, 32); ctx.fill();
    text(ctx, 'START FISHING', 0, 2, 30, '#fff', 'center');
    ctx.restore();
  }
  if (s.mode === 'dayend' || s.mode === 'gameover') {
    const over = s.mode === 'gameover';
    ctx.fillStyle = 'rgba(8,32,48,.88)'; rr(ctx, 202, 128, 480, 400, 20); ctx.fill();
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3; rr(ctx, 202, 128, 480, 400, 20); ctx.stroke();
    outlined(ctx, over ? (s.totalEarned >= GOAL_COINS ? 'THE BOAT SAILS!' : 'THREE DAYS GONE') : `DAY ${s.day} — THE LOG`, 442, 172, 40, '#ffe9a8');
    const rows = s.log.filter((e) => e.day === s.day);
    let y = 224;
    if (!rows.length) { text(ctx, 'No fish today. The cove keeps its secrets.', 442, y, 22, '#dff2fb', 'center'); y += 36; }
    for (const e of rows.slice(-7)) {
      text(ctx, e.name, 252, y, 22, '#fff');
      text(ctx, `${e.kg.toFixed(1)} kg`, 500, y, 22, '#bfe3f2', 'right');
      text(ctx, `+${e.coins}c`, 632, y, 22, '#ffd23e', 'right');
      y += 34;
    }
    const dayTotal = rows.reduce((a, e) => a + e.coins, 0);
    ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.moveTo(252, y + 2); ctx.lineTo(632, y + 2); ctx.stroke();
    text(ctx, `Day ${s.day} worth`, 252, y + 28, 24, '#fff');
    text(ctx, `${dayTotal} coins`, 632, y + 28, 26, '#ffd23e', 'right');
    text(ctx, `Boat fund ${s.totalEarned} / ${GOAL_COINS} coins · ${s.caughtCount} fish caught`, 442, y + 66, 21, '#dff2fb', 'center');
    ctx.fillStyle = '#e23b3b'; rr(ctx, 312, 452, 260, 56, 28); ctx.fill();
    text(ctx, over ? 'FISH AGAIN (R)' : `START DAY ${s.day + 1}`, 442, 481, 26, '#fff', 'center');
  }
  if (s.paused) {
    ctx.fillStyle = 'rgba(8,32,48,.6)'; ctx.fillRect(0, 60, SCENE_W, H - 60);
    outlined(ctx, 'PAUSED — P to resume', 442, 380, 42, '#fff');
  }
}

export function draw(ctx, s) {
  drawSky(ctx, s);
  drawWater(ctx, s);
  // fish in the water (hooked one drawn bigger, thrashing)
  for (const f of s.fish) {
    if (f.state === 'hooked') continue;
    drawFish(ctx, f.sp, f.x, f.y, f.sp.size * f.scale, f.dir, f.phase, 0.96);
  }
  if (s.fight && s.mode === 'reeling') {
    const f = s.fight.fish;
    drawFish(ctx, f.sp, f.x, f.y, f.sp.size * 1.25, f.dir, f.phase);
    // splash where the line meets the surface
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 7; i++) {
      const a = s.t * 9 + i * 1.7;
      ctx.beginPath();
      ctx.arc(s.bobber.x + Math.cos(a) * 20, SURFACE_Y - Math.abs(Math.sin(a)) * 22, 3.4, 0, 7);
      ctx.fill();
    }
  }
  const tip = drawPierAndFisher(ctx, s);
  drawLineAndHook(ctx, s, tip);
  drawDepthGauge(ctx, s);
  drawTopHud(ctx, s);
  drawFightHud(ctx, s);
  drawPowerHud(ctx, s);
  const prompt = promptFor(s);
  if (prompt && s.mode !== 'title') {
    ctx.fillStyle = 'rgba(8,32,48,.72)';
    const wdt = prompt.length * 10.6 + 44;
    rr(ctx, 442 - wdt / 2, 668, wdt, 38, 19); ctx.fill();
    text(ctx, prompt, 442, 688, 19, '#fff', 'center');
  }
  if (s.message && s.messageT > 0) outlined(ctx, s.message, 442, 150, 34, '#fff');
  drawCards(ctx, s);
  drawPanel(ctx, s);
}
