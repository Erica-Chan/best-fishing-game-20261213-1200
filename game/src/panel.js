// The right-hand panel: the day log and the shop. This is what shows
// "what the day was worth" — caught count, coins, boat fund, every catch,
// the tide chart, bait and upgrades, all readable at a glance.
import { SCENE_W, W, H, TIDES, BAITS, UPGRADES, GOAL_COINS, speciesForTide } from './config.js';
import { drawFish } from './render.js';
import { clamp } from './random.js';

const PX = SCENE_W;          // 884
const PW = W - SCENE_W;      // 396
const INK = '#17384a';

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function text(ctx, s, x, y, size, color = INK, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}

// Clickable shop rows; main.js hit-tests these, drawPanel paints them.
export function panelButtons(s) {
  const btns = [];
  UPGRADES.forEach((u, i) => btns.push({ id: `up:${u.id}`, x: PX + 16, y: 466 + i * 40, w: PW - 32, h: 36 }));
  BAITS.forEach((b, i) => btns.push({ id: `bait:${b.id}`, x: PX + 16, y: 606 + i * 32, w: PW - 32, h: 28 }));
  return btns;
}

export function drawPanel(ctx, s) {
  // parchment panel
  const g = ctx.createLinearGradient(PX, 0, W, 0);
  g.addColorStop(0, '#fdf3d8'); g.addColorStop(1, '#f7e3b8');
  ctx.fillStyle = g; ctx.fillRect(PX, 0, PW, H);
  ctx.fillStyle = '#8a5a30'; ctx.fillRect(PX, 0, 6, H);

  // headline counts: the catch, counted
  text(ctx, 'DAY LOG', PX + 20, 26, 24, '#8a5a30');
  text(ctx, `Day ${s.day} · ${TIDES[s.tideIdx].label}`, W - 18, 26, 17, '#8a5a30', 'right');
  const perch = speciesForTide(TIDES[s.tideIdx].key)[0];
  drawFish(ctx, perch, PX + 52, 70, 58, 1, s.t * 5);
  text(ctx, `CAUGHT ${s.caughtCount}`, PX + 96, 70, 38, INK);
  // coin
  ctx.fillStyle = '#f2b63c'; ctx.beginPath(); ctx.arc(PX + 44, 112, 16, 0, 7); ctx.fill();
  ctx.strokeStyle = '#c98a1e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(PX + 44, 112, 16, 0, 7); ctx.stroke();
  text(ctx, 'c', PX + 44, 113, 21, '#8a5a00', 'center', 900);
  text(ctx, `${s.coins} coins`, PX + 72, 112, 30, INK);
  text(ctx, `today +${s.dayEarned}c`, W - 18, 112, 19, '#2e8f6a', 'right');
  // boat fund meter
  text(ctx, `LANTERN BOAT FUND  ${s.totalEarned}/${GOAL_COINS}`, PX + 20, 142, 16, '#8a5a30');
  ctx.fillStyle = 'rgba(138,90,48,.25)'; rr(ctx, PX + 20, 156, PW - 40, 13, 7); ctx.fill();
  ctx.fillStyle = '#e8a33c'; rr(ctx, PX + 20, 156, (PW - 40) * clamp(s.totalEarned / GOAL_COINS, 0, 1), 13, 7); ctx.fill();

  // tide chart: which fish bite in this window, and how deep
  text(ctx, 'TIDE CHART — BITING NOW', PX + 20, 188, 17, '#8a5a30');
  TIDES.forEach((tide, i) => {
    const x = PX + 20 + i * 91, active = i === s.tideIdx;
    ctx.fillStyle = active ? '#17384a' : 'rgba(138,90,48,.18)';
    rr(ctx, x, 202, 84, 28, 9); ctx.fill();
    text(ctx, tide.key, x + 42, 217, 17, active ? '#ffd23e' : '#8a5a30', 'center', 900);
  });
  let y = 250;
  for (const sp of speciesForTide(TIDES[s.tideIdx].key)) {
    drawFish(ctx, sp, PX + 44, y, 42, 1, s.t * 5 + y);
    text(ctx, sp.name + (sp.rare ? ' ★' : ''), PX + 78, y, 20, INK);
    const band = sp.depth < 0.33 ? 'shallow' : sp.depth < 0.66 ? 'mid-water' : 'deep';
    text(ctx, `${band} · ${sp.coins}c`, W - 18, y, 17, '#8a5a30', 'right');
    y += 27;
  }

  // recent catches
  y += 2;
  text(ctx, 'RECENT CATCHES', PX + 20, y, 18, '#8a5a30'); y += 26;
  const recent = s.log.slice(-3).reverse();
  if (!recent.length) text(ctx, 'Nothing yet — cast into the gold!', PX + 20, y, 19, '#7a6a4a');
  for (const e of recent) {
    text(ctx, `${e.name}`, PX + 20, y, 20, INK);
    text(ctx, `${e.kg.toFixed(1)}kg  +${e.coins}c`, W - 18, y, 20, '#2e8f6a', 'right');
    y += 23;
  }

  // shop: upgrades, then bait for the next cast
  text(ctx, 'SHOP — UPGRADES (keys 4·5·6)', PX + 20, 452, 17, '#8a5a30');
  UPGRADES.forEach((u, i) => {
    const by = 466 + i * 40, lvl = s.upgrades[u.id];
    const afford = s.coins >= u.cost && lvl < u.max;
    ctx.fillStyle = afford ? '#fff8e6' : 'rgba(255,248,230,.55)';
    rr(ctx, PX + 16, by, PW - 32, 36, 10); ctx.fill();
    ctx.strokeStyle = afford ? '#c98a1e' : 'rgba(138,90,48,.4)'; ctx.lineWidth = 2;
    rr(ctx, PX + 16, by, PW - 32, 36, 10); ctx.stroke();
    text(ctx, `${i + 4} ${u.name}`, PX + 30, by + 18, 20, afford ? INK : '#9a8a6a');
    text(ctx, u.note, PX + 184, by + 18, 14, '#8a5a30');
    for (let p = 0; p < u.max; p++) {
      ctx.fillStyle = p < lvl ? '#e8a33c' : 'rgba(138,90,48,.25)';
      ctx.beginPath(); ctx.arc(W - 90 + p * 15, by + 18, 5, 0, 7); ctx.fill();
    }
    text(ctx, lvl >= u.max ? 'MAX' : `${u.cost}c`, W - 28, by + 18, 19, afford ? '#c98a1e' : '#9a8a6a', 'right', 900);
  });
  text(ctx, 'BAIT FOR NEXT CAST (keys 1·2·3)', PX + 20, 592, 17, '#8a5a30');
  BAITS.forEach((b, i) => {
    const by = 606 + i * 32, sel = s.baitIdx === i;
    ctx.fillStyle = sel ? '#17384a' : 'rgba(255,248,230,.7)';
    rr(ctx, PX + 16, by, PW - 32, 28, 9); ctx.fill();
    text(ctx, `${i + 1} ${b.name}`, PX + 30, by + 14, 18, sel ? '#ffd23e' : INK);
    text(ctx, b.note, W - 28, by + 14, 15, sel ? '#dff2fb' : '#8a5a30', 'right');
  });
}
