// TIDEBORN ANGLER — a fishing game of tides and legends.
// Hook: every fish you release feeds the Tide; released fish return bigger
// as Tidebound legends, kept fish pay for the gear to land them.
// Loop: hold-release cast -> bobber & fish shadows -> bite tell -> hook
// window -> tension-zone reel fight (surges, lean counters) -> catch card
// (keep = coins, release = Tide) -> logbook / shop / almanac / quests.
// 6 spots, 48 species, 5 rarity tiers, 12 quests, day clock + weather.

import { SPECIES, SPOTS, RODS, LURES, LINES, QUESTS, WEATHERS, RARITIES } from './data.js';
import { drawScene, drawPier, drawFisher, drawFish, drawBobber, splash, panel, text, rr, rng } from './art.js';
import { initAudio, sfx } from './audio.js';

const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
const W = 1280, H = 800;
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
let seed = parseInt(params.get('seed') || '7', 10) || 7;
function rand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function pick(a) { return a[Math.floor(rand() * a.length)]; }

const S = {
  screen: 'title',          // title | play
  overlay: null,            // shop | almanac | log | spots | help
  phase: 'idle',            // idle charging flying waiting bite fight card
  t: 0, coins: 40, tide: 22, combo: 0, bestCombo: 0,
  spot: 0, unlocked: [true, false, false, false, false, false],
  rod: 0, lure: 0, line: 0,
  day: 1, clock: 6.2, weather: WEATHERS[0], weatherT: 0,
  caught: 0, released: 0, earned: 0, dayCaught: 0, dayEarned: 0, dayReleased: 0,
  log: [],                  // {name, rarity, cm, kg, value, kept}
  almanac: {},              // species name -> {count, bestCm}
  questsDone: {}, questMsg: '', questMsgT: 0,
  msg: '', msgT: 0,
  // cast / fight state
  charge: 0, chargeDir: 1, bobber: null, castTarget: null, flyT: 0,
  waitT: 0, biteAt: 0, biteT: 0, fish: null, shadows: [],
  tension: 0.5, zoneC: 0.5, fishHp: 1, fishDist: 1, surgeT: 0, surgeDir: 0,
  lean: 0, perfect: true, reelSpin: 0, card: null, rodAngle: -0.55,
  mouse: { x: 0, y: 0, down: false }, keys: {},
  hits: [], paused: false, shopTab: 'rod',
};
let lastTs = 0;

function spot() { return SPOTS[S.spot]; }
function setMsg(m, dur = 3.2) { S.msg = m; S.msgT = dur; }

function speciesPool() { return SPECIES.filter(f => f.spot === S.spot); }
function rollFish(castQuality) {
  const pool = speciesPool();
  const rareMul = LURES[S.lure].rare * S.weather.rare * (1 + S.tide / 100 * 1.6) * (0.7 + castQuality * 0.7);
  let total = 0; const weights = pool.map(f => {
    let w = RARITIES[f.rarity].weight;
    if (f.rarity >= 2) w *= rareMul;
    if (f.rarity === 4 && S.tide < 45) w *= 0.25;      // legends need a fed Tide
    total += w; return w;
  });
  let r = rand() * total, f = pool[0];
  for (let i = 0; i < pool.length; i++) { r -= weights[i]; if (r <= 0) { f = pool[i]; break; } }
  const sizeMul = 0.72 + rand() * 0.62 + S.tide / 100 * 0.22;
  const cm = Math.round(f.size * sizeMul);
  const kg = Math.max(0.1, Math.round(Math.pow(cm / 38, 2.6) * (0.7 + f.body * 0.12) * 10) / 10);
  const value = Math.max(2, Math.round(cm * 0.55 * RARITIES[f.rarity].value * (0.8 + rand() * 0.5)));
  return { sp: f, cm, kg, value, tidebound: S.tide >= 70 && rand() < 0.3 };
}

function newShadows() {
  S.shadows = [];
  const pool = speciesPool();
  for (let i = 0; i < 7; i++) {
    S.shadows.push({
      sp: pick(pool), x: 560 + rand() * 640, y: 520 + rand() * 210,
      dir: rand() < 0.5 ? -1 : 1, speed: 14 + rand() * 30, size: 46 + rand() * 70,
      ph: rand() * 9,
    });
  }
}
newShadows();

// ---------- quests ----------
function questProgress(q) {
  switch (q.kind) {
    case 'catch': return S.caught;
    case 'release': return S.released;
    case 'earn': return S.earned;
    case 'species': return Object.keys(S.almanac).length;
    case 'fine': return S.log.some(e => e.rarity >= 1) ? 1 : 0;
    case 'rare': return S.log.some(e => e.rarity >= 2) ? 1 : 0;
    case 'epic': return S.log.some(e => e.rarity >= 3) ? 1 : 0;
    case 'legend': return S.log.some(e => e.rarity >= 4) ? 1 : 0;
  }
  return 0;
}
function checkQuests() {
  for (const q of QUESTS) {
    if (!S.questsDone[q.id] && questProgress(q) >= q.goal) {
      S.questsDone[q.id] = true;
      S.coins += q.reward;
      S.questMsg = `Quest complete: ${q.text}  +${q.reward} coins`;
      S.questMsgT = 4.5;
      sfx.quest();
    }
  }
}
function nextQuest() { return QUESTS.find(q => !S.questsDone[q.id]); }

// ---------- actions ----------
function startCharge() {
  if (S.phase !== 'idle' || S.overlay) return;
  S.phase = 'charging'; S.charge = 0; S.chargeDir = 1;
}
function releaseCast() {
  if (S.phase !== 'charging') return;
  const power = S.charge;
  const tx = 600 + power * 560;
  const ty = 545 + power * 130;
  S.castTarget = { x: tx, y: ty, power };
  S.phase = 'flying'; S.flyT = 0;
  sfx.cast();
}
function landBobber() {
  S.bobber = { x: S.castTarget.x, y: S.castTarget.y };
  S.phase = 'waiting';
  const biteMul = LURES[S.lure].bite * S.weather.bite;
  S.biteAt = (2.2 + rand() * 4.5) / biteMul;
  S.waitT = 0;
  sfx.plip();
  setMsg('Bobber down. Watch the shadows… press SPACE the instant it dips!', 3.6);
}
function startBite() {
  S.phase = 'bite'; S.biteT = 0;
  S.fish = rollFish(S.castTarget ? S.castTarget.power : 0.5);
  sfx.bite();
}
function hookFish() {
  if (S.phase === 'waiting') { setMsg('Too early — you yanked the bait away. Cast again.', 2.6); sfx.fail(); resetCast(); return; }
  if (S.phase !== 'bite') return;
  const f = S.fish;
  S.phase = 'fight';
  S.tension = 0.5; S.zoneC = 0.5; S.perfect = true;
  S.fishHp = 1; S.fishDist = 1; S.surgeT = 1.6; S.surgeDir = 0;
  sfx.hook();
  setMsg(`Hooked! Hold SPACE to reel — keep the needle in the green zone.`, 3.4);
}
function resetCast() {
  S.phase = 'idle'; S.bobber = null; S.fish = null; S.charge = 0;
}
function landFish() {
  const f = S.fish;
  if (f.tidebound) { f.cm = Math.round(f.cm * 1.35); f.value = Math.round(f.value * 1.8); }
  S.card = f;
  S.phase = 'card';
  S.combo = S.perfect ? S.combo + 1 : 0;
  S.bestCombo = Math.max(S.bestCombo, S.combo);
  sfx.catchFish(f.sp.rarity);
}
function resolveCard(keep) {
  const f = S.card; if (!f) return;
  S.caught++; S.dayCaught++;
  const a = S.almanac[f.sp.name] || { count: 0, bestCm: 0 };
  a.count++; a.bestCm = Math.max(a.bestCm, f.cm);
  S.almanac[f.sp.name] = a;
  if (keep) {
    const bonus = S.combo >= 2 ? Math.round(f.value * 0.15 * S.combo) : 0;
    S.coins += f.value + bonus; S.earned += f.value + bonus; S.dayEarned += f.value + bonus;
    S.log.unshift({ name: f.sp.name, rarity: f.sp.rarity, cm: f.cm, kg: f.kg, value: f.value + bonus, kept: true });
    setMsg(`Sold ${f.sp.name} for ${f.value + bonus} coins${bonus ? ` (combo bonus +${bonus})` : ''}.`, 3);
    sfx.coin();
  } else {
    const gain = 7 + f.sp.rarity * 5;
    S.tide = Math.min(100, S.tide + gain);
    S.released++; S.dayReleased++;
    S.log.unshift({ name: f.sp.name, rarity: f.sp.rarity, cm: f.cm, kg: f.kg, value: 0, kept: false });
    setMsg(`Released ${f.sp.name}. The Tide rises +${gain} — legends stir.`, 3.2);
    sfx.release();
  }
  S.card = null; S.fish = null; S.bobber = null; S.phase = 'idle';
  checkQuests();
}
function buy(kind, idx) {
  const table = kind === 'rod' ? RODS : kind === 'lure' ? LURES : LINES;
  const cur = kind === 'rod' ? S.rod : kind === 'lure' ? S.lure : S.line;
  if (idx <= cur) { setMsg('You already own gear this good.', 2.2); return; }
  const item = table[idx];
  if (S.coins < item.price) { setMsg(`Need ${item.price} coins for ${item.name}. Keep fishing!`, 2.6); sfx.fail(); return; }
  S.coins -= item.price;
  if (kind === 'rod') S.rod = idx; else if (kind === 'lure') S.lure = idx; else S.line = idx;
  setMsg(`Bought ${item.name}!`, 2.6); sfx.coin();
}
function travel(i) {
  if (!S.unlocked[i]) {
    if (S.coins >= SPOTS[i].unlock) {
      S.coins -= SPOTS[i].unlock; S.unlocked[i] = true;
      setMsg(`Unlocked ${SPOTS[i].name}!`, 3); sfx.quest();
    } else { setMsg(`${SPOTS[i].name} needs ${SPOTS[i].unlock} coins to reach.`, 2.8); sfx.fail(); return; }
  }
  S.spot = i; S.overlay = null; resetCast(); newShadows();
  setMsg(`${SPOTS[i].name} — ${SPOTS[i].blurb}`, 3.4); sfx.ui();
}

// ---------- update ----------
function update(dt) {
  S.t += dt;
  if (S.msgT > 0) S.msgT -= dt;
  if (S.questMsgT > 0) S.questMsgT -= dt;
  if (S.screen !== 'play' || S.paused) return;
  // clock & weather & tide drain
  S.clock += dt / 26;                       // ~26s per game hour
  if (S.clock >= 24) { S.clock -= 24; S.day++; S.dayCaught = 0; S.dayEarned = 0; S.dayReleased = 0; setMsg(`Day ${S.day} dawns on the water.`, 3); }
  S.weatherT += dt;
  if (S.weatherT > 75) { S.weatherT = 0; S.weather = pick(WEATHERS); setMsg(`Weather turns: ${S.weather.name}.`, 2.6); }
  S.tide = Math.max(0, S.tide - dt * 0.55);
  // shadows swim
  for (const sh of S.shadows) {
    sh.x += sh.dir * sh.speed * dt;
    sh.y += Math.sin(S.t * 1.4 + sh.ph) * 9 * dt;
    if (sh.x < 520) { sh.x = 520; sh.dir = 1; }
    if (sh.x > 1230) { sh.x = 1230; sh.dir = -1; }
    if (S.phase === 'waiting' && S.bobber) {  // curious fish drift to the bobber
      const dx = S.bobber.x - sh.x;
      if (Math.abs(dx) < 260) sh.x += Math.sign(dx) * 16 * dt;
    }
  }
  const reeling = S.keys['Space'] || S.mouse.down;
  switch (S.phase) {
    case 'charging':
      S.charge += S.chargeDir * dt * 0.85;
      if (S.charge >= 1) { S.charge = 1; S.chargeDir = -1; }
      if (S.charge <= 0) { S.charge = 0; S.chargeDir = 1; }
      S.rodAngle = -0.55 - S.charge * 0.75;
      break;
    case 'flying':
      S.flyT += dt * 1.7;
      S.rodAngle += (-0.95 - S.rodAngle) * dt * 10;
      if (S.flyT >= 1) landBobber();
      break;
    case 'waiting':
      S.rodAngle += (-0.62 - S.rodAngle) * dt * 4;
      S.waitT += dt;
      if (S.waitT >= S.biteAt) startBite();
      break;
    case 'bite':
      S.biteT += dt;
      if (S.biteT > 0.85) { setMsg('It stole the bait and vanished. Cast again.', 2.6); sfx.fail(); S.combo = 0; resetCast(); }
      break;
    case 'fight': {
      const f = S.fish, fight = f.sp.fight;
      // safe zone wanders; surges shove the needle
      S.zoneC += Math.sin(S.t * (0.9 + fight * 0.12)) * dt * 0.16;
      S.zoneC = Math.max(0.22, Math.min(0.78, S.zoneC));
      S.surgeT -= dt;
      if (S.surgeT <= 0) {
        S.surgeDir = rand() < 0.5 ? -1 : 1;
        S.surgeT = 1.5 + rand() * 1.6 - fight * 0.06;
        sfx.surge();
        setMsg(S.surgeDir < 0 ? 'It surges LEFT — hold → to counter!' : 'It surges RIGHT — hold ← to counter!', 1.5);
      }
      const leanIn = (S.keys['ArrowRight'] || S.keys['KeyD'] ? 1 : 0) - (S.keys['ArrowLeft'] || S.keys['KeyA'] ? 1 : 0);
      S.lean += (leanIn - S.lean) * dt * 8;
      const counter = (S.surgeDir !== 0 && Math.sign(leanIn) === -S.surgeDir) ? 0.30 : 0;
      const surgePush = S.surgeDir * (0.20 + fight * 0.022) * (counter ? 0.25 : 1);
      if (reeling) {
        S.tension += dt * (0.25 + fight * 0.014) / LINES[S.line].strength;
        S.reelSpin += dt * 14;
        if (Math.random() < 0.5) sfx.reel();
      } else {
        S.tension -= dt * 0.50;
      }
      S.tension += surgePush * dt - counter * dt * Math.sign(S.tension - 0.5 || 1);
      S.tension = Math.max(0, Math.min(1.06, S.tension));
      const zoneHalf = RODS[S.rod].zone / 2;
      const inZone = Math.abs(S.tension - S.zoneC) <= zoneHalf;
      if (inZone && reeling) {
        S.fishHp -= dt * 0.21 * RODS[S.rod].power / (0.55 + fight * 0.16);
        S.fishDist = Math.max(0.12, S.fishHp);
      }
      if (!inZone && reeling) S.perfect = false;
      if (S.tension >= 1.05) {
        setMsg('The line snapped! Ease off when the needle runs red.', 3);
        sfx.snap(); S.combo = 0; resetCast(); break;
      }
      if (S.tension <= 0.01 && !reeling) {
        S.fishHp += dt * 0.05;  // slack line lets it recover
        if (S.fishHp > 1.25) { setMsg('Too much slack — it shook the hook free.', 3); sfx.fail(); S.combo = 0; resetCast(); break; }
      }
      S.rodAngle = -0.72 - S.tension * 0.55;
      if (S.fishHp <= 0) landFish();
      break;
    }
    default:
      S.rodAngle += (-0.55 - S.rodAngle) * dt * 3;
  }
}

// ---------- drawing ----------
function button(x, y, w, h, label, action, opts = {}) {
  const hover = S.mouse.x >= x && S.mouse.x <= x + w && S.mouse.y >= y && S.mouse.y <= y + h;
  ctx.save();
  if (opts.primary) {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, hover ? '#ffd98a' : '#ffc94d'); g.addColorStop(1, '#e08a2e');
    rr(ctx, x, y, w, h, 12); ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#8a5210'; ctx.stroke();
    text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 21, '#3c2408', 'center', true);
  } else {
    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = hover ? 'rgba(46,110,142,0.95)' : 'rgba(14,44,60,0.88)'; ctx.fill();
    ctx.lineWidth = 1.6; ctx.strokeStyle = opts.stroke || 'rgba(255,217,138,0.5)'; ctx.stroke();
    text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 18, opts.color || '#f4ead2', 'center', !!opts.bold);
  }
  ctx.restore();
  S.hits.push({ x, y, w, h, action });
}
function bar(ctx, x, y, w, h, frac, color, bg = 'rgba(0,0,0,0.45)') {
  rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = bg; ctx.fill();
  if (frac > 0) { rr(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2); ctx.fillStyle = color; ctx.fill(); }
  rr(ctx, x, y, w, h, h / 2); ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.stroke();
}
function clockStr() {
  const hh = Math.floor(S.clock), mm = Math.floor((S.clock - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function drawHUD() {
  // top bar
  panel(ctx, 14, 12, 1252, 58, 'rgba(8,28,38,0.82)');
  text(ctx, 'TIDEBORN ANGLER', 34, 42, 25, '#ffd98a', 'left', true);
  text(ctx, `${spot().name}  ·  Day ${S.day}  ${clockStr()}  ·  ${S.weather.name}`, 330, 42, 19, '#cfe4ea');
  // coins
  ctx.fillStyle = '#ffc94d'; ctx.beginPath(); ctx.arc(806, 41, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e08a2e'; ctx.beginPath(); ctx.arc(806, 41, 9.5, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'c', 806, 42, 15, '#fff3cf', 'center', true);
  text(ctx, `${S.coins}`, 828, 42, 23, '#ffe9a8', 'left', true);
  text(ctx, `caught ${S.caught}`, 928, 42, 18, '#cfe4ea');
  if (S.combo >= 2) text(ctx, `COMBO x${S.combo}`, 1046, 42, 19, '#ffb84d', 'left', true);
  // tide meter (right, under top bar)
  if (S.phase !== 'fight' && S.phase !== 'card' && !S.overlay) {
  panel(ctx, 952, 82, 314, 64, 'rgba(8,28,38,0.78)');
  text(ctx, S.tide >= 70 ? 'TIDEBOUND HOUR — legends near!' : 'THE TIDE', 968, 102, 16, S.tide >= 70 ? '#ffc94d' : '#9fd8e8', 'left', true);
  bar(ctx, 968, 116, 282, 16, S.tide / 100, S.tide >= 70 ? '#ffc94d' : '#3fa8c9');
  text(ctx, 'release fish to feed it', 968, 139, 13, '#8fb4c0');
  }
  // quest tracker
  const q = nextQuest();
  if (q && S.phase !== 'fight' && S.phase !== 'card' && !S.overlay) {
    panel(ctx, 14, 82, 330, 64, 'rgba(8,28,38,0.78)');
    text(ctx, 'QUEST', 30, 102, 15, '#ffd98a', 'left', true);
    text(ctx, q.text, 30, 126, 17.5, '#f4ead2');
    const p = Math.min(questProgress(q), q.goal);
    text(ctx, `${p} / ${q.goal}   ·   +${q.reward}c`, 328, 126, 16, '#9fd8e8', 'right', true);
  }
  // bottom action bar
  if (S.screen === 'play' && !S.overlay && S.phase !== 'card') {
    button(356, 726, 150, 52, 'Map  [M]', () => { S.overlay = 'spots'; sfx.ui(); });
    button(518, 726, 150, 52, 'Shop  [B]', () => { S.overlay = 'shop'; sfx.ui(); });
    button(680, 726, 170, 52, `Almanac ${Object.keys(S.almanac).length}/48  [C]`, () => { S.overlay = 'almanac'; sfx.ui(); }, { size: 17 });
    button(862, 726, 150, 52, 'Logbook  [L]', () => { S.overlay = 'log'; sfx.ui(); });
    button(1024, 726, 150, 52, 'Help  [H]', () => { S.overlay = 'help'; sfx.ui(); });
  }
  if (S.msgT > 0 && S.msg) {
    ctx.save();
    ctx.font = '600 20px Georgia, serif';
    const w = Math.min(1120, ctx.measureText(S.msg).width + 56);
    panel(ctx, (W - w) / 2, 640, w, 52, 'rgba(8,28,38,0.90)');
    text(ctx, S.msg, W / 2, 667, 20, '#fff3cf', 'center', true);
    ctx.restore();
  }
  if (S.questMsgT > 0) {
    panel(ctx, 340, 158, 600, 54, 'rgba(60,44,8,0.92)', '#ffc94d');
    text(ctx, S.questMsg, W / 2, 186, 21, '#ffe9a8', 'center', true);
  }
}

function drawPlay() {
  const horizon = drawScene(ctx, W, H, spot(), S.t, S.weather.name, S.tide / 100);
  // fish shadows under the surface
  for (const sh of S.shadows) {
    drawFish(ctx, sh.sp, sh.x, sh.y, sh.size, sh.dir < 0, 0.30, S.t * 6 + sh.ph);
  }
  const deckY = drawPier(ctx, W, H, horizon, S.t);
  const tip = drawFisher(ctx, 238, deckY, S.t, S.rodAngle, S.lean, S.reelSpin);
  // line + bobber / hooked fish
  if (S.phase === 'flying') {
    const p = S.flyT;
    const bx = tip.x + (S.castTarget.x - tip.x) * p;
    const by = tip.y + (S.castTarget.y - tip.y) * p - Math.sin(p * Math.PI) * 190;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + bx) / 2, Math.min(tip.y, by) - 60, bx, by); ctx.stroke();
    drawBobber(ctx, bx, by, S.t, 0);
  } else if ((S.phase === 'waiting' || S.phase === 'bite') && S.bobber) {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + S.bobber.x) / 2, tip.y + 90, S.bobber.x, S.bobber.y - 14); ctx.stroke();
    drawBobber(ctx, S.bobber.x, S.bobber.y, S.t, S.phase === 'bite' ? Math.min(1, S.biteT * 4) : 0);
    if (S.phase === 'bite') {
      const pulse = 1 + Math.sin(S.t * 18) * 0.14;
      ctx.save(); ctx.translate(S.bobber.x, S.bobber.y - 86); ctx.scale(pulse, pulse);
      ctx.fillStyle = '#e2543e'; ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#fff3cf'; ctx.stroke();
      text(ctx, '!', 0, 2, 38, '#ffffff', 'center', true);
      ctx.restore();
      splash(ctx, S.bobber.x, S.bobber.y + 6, S.t, 12, 40);
      panel(ctx, S.bobber.x - 150, S.bobber.y - 168, 300, 46, 'rgba(120,30,16,0.92)', '#ffb84d');
      text(ctx, 'BITE!  Press SPACE!', S.bobber.x, S.bobber.y - 144, 22, '#ffffff', 'center', true);
    }
  } else if (S.phase === 'fight' && S.fish) {
    const f = S.fish;
    const fx = 470 + S.fishDist * 560 + Math.sin(S.t * 2.6) * 26;
    const fy = 600 + Math.sin(S.t * 3.4) * 22 - (1 - S.fishDist) * 60;
    ctx.strokeStyle = S.tension > 0.82 ? 'rgba(255,120,90,0.95)' : 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + fx) / 2, tip.y + 120 - S.tension * 70, fx - 40, fy - 26); ctx.stroke();
    const leap = Math.max(0, Math.sin(S.t * 1.9)) ** 6;
    drawFish(ctx, f.sp, fx, fy - leap * 130, 120 + f.cm * 0.55, true, 1, S.t * 11);
    splash(ctx, fx, fy + 34, S.t, 18, 70);
    // fight panel: tension needle in wandering green zone
    panel(ctx, 330, 84, 620, 132, 'rgba(8,28,38,0.92)');
    text(ctx, `${f.sp.name}  ·  ${f.cm} cm  ·  ${RARITIES[f.sp.rarity].name}`, 640, 112, 23, RARITIES[f.sp.rarity].color, 'center', true);
    const bx = 372, bw = 536, by = 136;
    rr(ctx, bx, by, bw, 30, 15); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
    const zoneHalf = RODS[S.rod].zone / 2;
    rr(ctx, bx + (S.zoneC - zoneHalf) * bw, by + 3, zoneHalf * 2 * bw, 24, 12);
    ctx.fillStyle = 'rgba(84,214,130,0.85)'; ctx.fill();
    rr(ctx, bx + bw * 0.86, by + 3, bw * 0.14, 24, 12);
    ctx.fillStyle = 'rgba(226,84,62,0.75)'; ctx.fill();
    const nx = bx + S.tension * bw;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(nx, by - 8); ctx.lineTo(nx - 10, by - 24); ctx.lineTo(nx + 10, by - 24); ctx.closePath(); ctx.fill();
    ctx.fillRect(nx - 2.5, by - 6, 5, 42);
    text(ctx, 'slack', bx + 8, by + 44, 15, '#8fb4c0');
    text(ctx, 'HOLD SPACE to reel — keep the needle GREEN', 640, by + 44, 17, '#fff3cf', 'center', true);
    text(ctx, 'SNAP!', bx + bw - 8, by + 44, 15, '#ff9a7a', 'right', true);
    // fish stamina
    text(ctx, 'fish strength', bx, 200, 15, '#8fb4c0');
    bar(ctx, bx + 118, 192, 418, 15, Math.max(0, S.fishHp), RARITIES[f.sp.rarity].color);
  }
  // cast power meter
  if (S.phase === 'charging') {
    panel(ctx, 430, 556, 560, 104, 'rgba(8,28,38,0.90)');
    text(ctx, 'CAST POWER — release in the gold for deep water', 710, 584, 19, '#fff3cf', 'center', true);
    const bx = 470, bw = 480;
    rr(ctx, bx, 606, bw, 28, 14); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
    const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    grad.addColorStop(0, '#3fa8c9'); grad.addColorStop(0.62, '#54d682'); grad.addColorStop(0.85, '#ffc94d'); grad.addColorStop(1, '#e2543e');
    rr(ctx, bx, 606, Math.max(28, bw * S.charge), 28, 14); ctx.fillStyle = grad; ctx.fill();
    rr(ctx, bx + bw * 0.78, 602, bw * 0.14, 36, 8);
    ctx.lineWidth = 2.6; ctx.strokeStyle = '#ffd98a'; ctx.stroke();
    text(ctx, 'deep water: rarer fish', 710, 650, 15.5, '#9fd8e8', 'center');
  }
  if (S.phase === 'idle' && S.screen === 'play' && !S.overlay) {
    const pulse = 0.5 + 0.5 * Math.sin(S.t * 3.4);
    panel(ctx, 452, 560, 516, 76, `rgba(8,28,38,${0.82 + pulse * 0.12})`, '#ffc94d');
    text(ctx, 'HOLD SPACE (or mouse) to cast', 710, 588, 25, '#ffe9a8', 'center', true);
    text(ctx, 'release at gold power for the deep, rare water', 710, 616, 16.5, '#cfe4ea', 'center');
  }
  if (S.phase === 'card' && S.card) drawCard();
  drawHUD();
  if (S.overlay) drawOverlay();
}

function drawCard() {
  const f = S.card, r = RARITIES[f.sp.rarity];
  ctx.fillStyle = 'rgba(4,16,24,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 128, 600, 470, 'rgba(10,34,46,0.96)', r.color);
  text(ctx, f.tidebound ? 'TIDEBOUND CATCH!' : 'CAUGHT!', 640, 172, 30, '#ffd98a', 'center', true);
  // water disc behind fish
  const g = ctx.createRadialGradient(640, 300, 20, 640, 300, 215);
  g.addColorStop(0, 'rgba(63,168,201,0.55)'); g.addColorStop(1, 'rgba(63,168,201,0)');
  ctx.fillStyle = g; ctx.fillRect(410, 80, 460, 440);
  drawFish(ctx, f.sp, 640, 302 + Math.sin(S.t * 2.4) * 6, 330, false, 1, S.t * 7);
  splash(ctx, 640, 372, S.t, 16, 150);
  text(ctx, f.sp.name, 640, 428, 38, '#ffffff', 'center', true);
  text(ctx, `${r.name}  ·  ${f.cm} cm  ·  ${f.kg} kg  ·  worth ${f.value} coins`, 640, 466, 21, r.color, 'center', true);
  text(ctx, `"${f.sp.note}"`, 640, 498, 18, '#cfe4ea', 'center', false);
  if (S.perfect) text(ctx, `PERFECT REEL${S.combo >= 2 ? ` — combo x${S.combo}` : ''}`, 640, 528, 17, '#54d682', 'center', true);
  button(390, 614, 230, 60, `KEEP  +${f.value}c  [K]`, () => resolveCard(true), { primary: true, size: 21 });
  button(660, 614, 230, 60, `RELEASE  +${7 + f.sp.rarity * 5} Tide  [R]`, () => resolveCard(false), { size: 19, bold: true });
  text(ctx, 'Kept fish pay for gear. Released fish feed the Tide — and return as legends.', 640, 700, 16.5, '#8fb4c0', 'center');
}

function drawOverlay() {
  ctx.fillStyle = 'rgba(4,16,24,0.62)'; ctx.fillRect(0, 0, W, H);
  if (S.overlay === 'shop') drawShop();
  else if (S.overlay === 'almanac') drawAlmanac();
  else if (S.overlay === 'log') drawLog();
  else if (S.overlay === 'spots') drawSpots();
  else if (S.overlay === 'help') drawHelp();
}
function overlayHead(title, sub) {
  panel(ctx, 150, 86, 980, 628, 'rgba(10,34,46,0.97)');
  text(ctx, title, 190, 132, 34, '#ffd98a', 'left', true);
  text(ctx, sub, 190, 168, 18, '#cfe4ea');
  text(ctx, `${S.coins} coins`, 1090, 132, 24, '#ffe9a8', 'right', true);
  button(1010, 640, 120, 50, 'Close [Esc]', () => { S.overlay = null; sfx.ui(); }, { size: 17 });
}
function drawShop() {
  overlayHead('The Tackle Shop', 'Better gear lands rarer fish. Kept catches pay for it — released ones feed the Tide.');
  const tabs = [['rod', 'Rods'], ['lure', 'Lures'], ['line', 'Lines']];
  tabs.forEach(([id, label], i) => {
    button(190 + i * 170, 192, 150, 46, label, () => { S.shopTab = id; sfx.ui(); },
      S.shopTab === id ? { primary: true, size: 19 } : { size: 19 });
  });
  const table = S.shopTab === 'rod' ? RODS : S.shopTab === 'lure' ? LURES : LINES;
  const cur = S.shopTab === 'rod' ? S.rod : S.shopTab === 'lure' ? S.lure : S.line;
  table.forEach((item, i) => {
    const y = 262 + i * 92;
    const owned = i <= cur, isCur = i === cur;
    panel(ctx, 190, y, 900, 80, isCur ? 'rgba(46,80,52,0.9)' : 'rgba(14,44,60,0.85)', isCur ? '#54d682' : 'rgba(255,217,138,0.35)');
    // gear icon
    ctx.save(); ctx.translate(248, y + 40);
    if (S.shopTab === 'rod') {
      ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-26, 22); ctx.quadraticCurveTo(6, -6, 30, -26); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(30, -26); ctx.lineTo(30, 6); ctx.stroke();
      ctx.fillStyle = '#e2543e'; ctx.beginPath(); ctx.arc(30, 10, 5, 0, Math.PI * 2); ctx.fill();
    } else if (S.shopTab === 'lure') {
      drawFish(ctx, { name: item.name, body: 0, pattern: 'bands', c1: '#c9d4d8', c2: '#e2543e' }, 0, 0, 64, false, 1, 0);
    } else {
      ctx.strokeStyle = '#e8e2d4'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(14, 14); ctx.quadraticCurveTo(30, 22, 34, 8); ctx.stroke();
    }
    ctx.restore();
    text(ctx, item.name, 308, y + 28, 23, '#ffffff', 'left', true);
    text(ctx, item.blurb, 308, y + 56, 17, '#cfe4ea');
    const stat = S.shopTab === 'rod' ? `power x${item.power} · green zone ${Math.round(item.zone * 100)}%`
      : S.shopTab === 'lure' ? `rare odds x${item.rare} · bite speed x${item.bite}`
      : `line strength x${item.strength}`;
    text(ctx, stat, 700, y + 40, 17.5, '#9fd8e8');
    if (isCur) text(ctx, 'EQUIPPED', 1060, y + 40, 19, '#54d682', 'right', true);
    else if (owned) text(ctx, 'owned', 1060, y + 40, 17, '#8fb4c0', 'right');
    else button(920, y + 14, 150, 52, `Buy ${item.price}c`, () => buy(S.shopTab, i), { primary: S.coins >= item.price, size: 19 });
  });
}
function drawAlmanac() {
  const found = Object.keys(S.almanac).length;
  overlayHead(`The Almanac — ${found} / 48 species`, 'Every spot hides 8 species and one legend. Legends only rise when the Tide is fed (45+).');
  SPOTS.forEach((sp2, si) => {
    const colX = 190 + (si % 3) * 308, rowY = 196 + Math.floor(si / 3) * 222;
    text(ctx, sp2.name, colX, rowY, 19, '#ffd98a', 'left', true);
    SPECIES.filter(f => f.spot === si).forEach((f, i) => {
      const y = rowY + 30 + i * 24;
      const a = S.almanac[f.name];
      if (a) {
        drawFish(ctx, f, colX + 26, y, 44, false, 1, 0);
        text(ctx, f.name, colX + 58, y, 16.5, RARITIES[f.rarity].color);
        text(ctx, `x${a.count} · ${a.bestCm}cm`, colX + 292, y, 14.5, '#8fb4c0', 'right');
      } else {
        drawFish(ctx, f, colX + 26, y, 44, false, 0.16, 0);
        text(ctx, f.rarity === 4 ? '? ? ?  (legend)' : '? ? ?', colX + 58, y, 16.5, '#5c7a86');
      }
    });
  });
}
function drawLog() {
  overlayHead('Logbook — what the day was worth',
    `Day ${S.day}: ${S.dayCaught} caught · ${S.dayReleased} released · ${S.dayEarned} coins earned.   All time: ${S.caught} caught, ${S.earned} coins, best combo x${S.bestCombo}.`);
  if (!S.log.length) {
    text(ctx, 'No catches yet. Hold SPACE on the pier to make your first cast.', 640, 380, 22, '#cfe4ea', 'center');
    return;
  }
  S.log.slice(0, 11).forEach((e, i) => {
    const y = 226 + i * 42;
    const f = SPECIES.find(s2 => s2.name === e.name);
    if (f) drawFish(ctx, f, 248, y, 58, false, 1, 0);
    text(ctx, e.name, 296, y, 20, RARITIES[e.rarity].color, 'left', true);
    text(ctx, `${RARITIES[e.rarity].name} · ${e.cm} cm · ${e.kg} kg`, 560, y, 17.5, '#cfe4ea');
    text(ctx, e.kept ? `kept  +${e.value}c` : 'released  +Tide', 1060, y, 18, e.kept ? '#ffe9a8' : '#7fd0e8', 'right', true);
    if (i < 10) { ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(210, y + 21); ctx.lineTo(1070, y + 21); ctx.stroke(); }
  });
}
function drawSpots() {
  overlayHead('Fishing Spots', 'Six waters, 48 species, six legends. New spots cost coins to reach — once.');
  SPOTS.forEach((sp2, i) => {
    const x = 190 + (i % 3) * 308, y = 200 + Math.floor(i / 3) * 216;
    const here = S.spot === i, open = S.unlocked[i];
    panel(ctx, x, y, 292, 196, here ? 'rgba(46,80,52,0.92)' : 'rgba(14,44,60,0.88)', here ? '#54d682' : 'rgba(255,217,138,0.4)');
    // mini scene strip
    ctx.save(); rr(ctx, x + 12, y + 12, 268, 74, 10); ctx.clip();
    const g = ctx.createLinearGradient(0, y + 12, 0, y + 86);
    g.addColorStop(0, sp2.sky[1]); g.addColorStop(0.55, sp2.sky[0]); g.addColorStop(0.56, sp2.water[0]); g.addColorStop(1, sp2.water[2]);
    ctx.fillStyle = g; ctx.fillRect(x + 12, y + 12, 268, 74);
    ctx.fillStyle = sp2.sun; ctx.beginPath(); ctx.arc(x + 218, y + 36, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sp2.hill2;
    ctx.beginPath(); ctx.moveTo(x + 12, y + 54); ctx.quadraticCurveTo(x + 90, y + 26, x + 170, y + 54); ctx.lineTo(x + 170, y + 86); ctx.lineTo(x + 12, y + 86); ctx.closePath(); ctx.fill();
    const legend = SPECIES.find(f => f.spot === i && f.rarity === 4);
    if (legend) drawFish(ctx, legend, x + 96, y + 70, 92, false, open ? 0.95 : 0.35, S.t * 5 + i);
    ctx.restore();
    text(ctx, sp2.name, x + 146, y + 108, 21, '#ffffff', 'center', true);
    text(ctx, sp2.blurb, x + 146, y + 134, 14.5, '#cfe4ea', 'center');
    if (here) text(ctx, 'YOU ARE HERE', x + 146, y + 168, 17, '#54d682', 'center', true);
    else if (open) button(x + 66, y + 148, 160, 40, 'Travel here', () => travel(i), { size: 17 });
    else button(x + 56, y + 148, 180, 40, `Unlock ${sp2.unlock}c`, () => travel(i), { primary: S.coins >= sp2.unlock, size: 17 });
  });
}
function drawHelp() {
  overlayHead('How to fish', 'One loop, deep water: cast, wait, hook, fight, choose.');
  const rows = [
    ['1  CAST', 'Hold SPACE or mouse: the power meter sweeps. Release in the gold band to reach deep water, where rare fish live.'],
    ['2  WAIT', 'Fish shadows gather round your bobber. When it dips and the red ! flashes, press SPACE instantly to set the hook.'],
    ['3  FIGHT', 'Hold SPACE to reel. Keep the needle in the wandering GREEN zone: too far right snaps the line, slack lets it recover.'],
    ['4  SURGES', 'The fish lunges left or right — counter with the opposite arrow key (or A / D) to hold the needle steady.'],
    ['5  CHOOSE', 'KEEP a catch to sell it for coins (gear, new spots). RELEASE it to feed the Tide: rare odds and fish size grow,'],
    ['', 'and at Tide 45+ the six legends start to rise. At 70+ comes the Tidebound Hour — golden water, giant fish.'],
    ['KEYS', 'M map · B shop · C almanac · L logbook · H help · P pause · Esc close. Perfect reels build a combo coin bonus.'],
  ];
  rows.forEach(([k, v], i) => {
    const y = 236 + i * 56;
    text(ctx, k, 230, y, 20, '#ffd98a', 'left', true);
    text(ctx, v, 360, y, 18.5, '#f4ead2');
  });
}

function drawTitle() {
  const horizon = drawScene(ctx, W, H, spot(), S.t, S.weather.name, 0.8);
  for (const sh of S.shadows) drawFish(ctx, sh.sp, sh.x, sh.y, sh.size, sh.dir < 0, 0.32, S.t * 6 + sh.ph);
  const deckY = drawPier(ctx, W, H, horizon, S.t);
  const tip = drawFisher(ctx, 238, deckY, S.t, -0.78, 0, 0);
  // a legendary fish leaping on the line, centre-frame
  const legend = SPECIES.find(f => f.name === 'Sunrise Koi');
  const fx = 880, fy = 470 + Math.sin(S.t * 1.8) * 14;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + fx) / 2, tip.y + 60, fx - 70, fy - 30); ctx.stroke();
  drawFish(ctx, legend, fx, fy, 250, true, 1, S.t * 9);
  splash(ctx, fx, fy + 66, S.t, 20, 110);
  drawBobber(ctx, 700, 618, S.t, 0);
  // title block
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 5;
  text(ctx, 'TIDEBORN', 640, 108, 92, '#fff6dd', 'center', true);
  text(ctx, 'A N G L E R', 640, 176, 54, '#ffd98a', 'center', true);
  ctx.restore();
  panel(ctx, 322, 206, 636, 48, 'rgba(8,28,38,0.82)', '#ffc94d');
  text(ctx, 'Release fish to feed the Tide — they return as legends.', 640, 231, 21, '#fff3cf', 'center', true);
  panel(ctx, 292, 262, 696, 42, 'rgba(8,28,38,0.72)', 'rgba(255,217,138,0.35)');
  text(ctx, '6 spots  ·  48 species  ·  6 legends  ·  12 quests  ·  shop, almanac & logbook', 640, 284, 19, '#eaf6fa', 'center', true);
  // how-to strip
  const steps = [
    ['1  HOLD + RELEASE', 'cast into deep water'],
    ['2  WATCH THE BOBBER', 'press SPACE on the !'],
    ['3  REEL IN THE GREEN', 'counter the surges'],
    ['4  KEEP OR RELEASE', 'coins — or feed the Tide'],
  ];
  steps.forEach(([a, b], i) => {
    const x = 96 + i * 278;
    panel(ctx, x, 652, 262, 74, 'rgba(8,28,38,0.88)');
    text(ctx, a, x + 131, 678, 17.5, '#ffd98a', 'center', true);
    text(ctx, b, x + 131, 706, 15.5, '#cfe4ea', 'center');
  });
  const pulse = 0.5 + 0.5 * Math.sin(S.t * 3.6);
  button(490, 556, 300, 68, 'START FISHING', () => startGame(), { primary: true, size: 26 });
  text(ctx, 'or press ENTER', 640, 640, 16, `rgba(255,243,207,${0.55 + pulse * 0.45})`, 'center', true);
}
function startGame() {
  initAudio(); sfx.ui();
  S.screen = 'play';
  setMsg('Dawn Pier. Hold SPACE to charge your cast — release in the gold!', 4);
}

function draw() {
  S.hits = [];
  if (S.screen === 'title') drawTitle();
  else drawPlay();
  if (S.paused && S.screen === 'play') {
    ctx.fillStyle = 'rgba(4,16,24,0.6)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, 440, 320, 400, 160);
    text(ctx, 'PAUSED', 640, 378, 40, '#ffd98a', 'center', true);
    text(ctx, 'press P to keep fishing', 640, 428, 19, '#cfe4ea', 'center');
  }
}

// ---------- input ----------
function canvasPos(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
cv.addEventListener('pointermove', e => { const p = canvasPos(e); S.mouse.x = p.x; S.mouse.y = p.y; });
cv.addEventListener('pointerdown', e => {
  initAudio();
  const p = canvasPos(e); S.mouse.x = p.x; S.mouse.y = p.y; S.mouse.down = true;
  for (let i = S.hits.length - 1; i >= 0; i--) {
    const h = S.hits[i];
    if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) { h.action(); S.mouse.down = false; return; }
  }
  if (S.screen === 'play' && !S.overlay) {
    if (S.phase === 'idle') startCharge();
    else if (S.phase === 'waiting' || S.phase === 'bite') hookFish();
  }
});
window.addEventListener('pointerup', () => {
  if (S.mouse.down && S.phase === 'charging') releaseCast();
  S.mouse.down = false;
});
window.addEventListener('keydown', e => {
  if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  initAudio();
  if (e.repeat) return;
  S.keys[e.code] = true;
  if (S.screen === 'title') { if (e.code === 'Enter' || e.code === 'Space') startGame(); return; }
  if (e.code === 'KeyP') { S.paused = !S.paused; return; }
  if (e.code === 'Escape') { S.overlay = null; return; }
  if (S.overlay) return;
  if (e.code === 'KeyM') S.overlay = 'spots';
  else if (e.code === 'KeyB') S.overlay = 'shop';
  else if (e.code === 'KeyC') S.overlay = 'almanac';
  else if (e.code === 'KeyL') S.overlay = 'log';
  else if (e.code === 'KeyH') S.overlay = 'help';
  else if (S.phase === 'card' && e.code === 'KeyK') resolveCard(true);
  else if (S.phase === 'card' && e.code === 'KeyR') resolveCard(false);
  else if (e.code === 'Space') {
    if (S.phase === 'idle') startCharge();
    else if (S.phase === 'waiting' || S.phase === 'bite') hookFish();
  }
});
window.addEventListener('keyup', e => {
  S.keys[e.code] = false;
  if (e.code === 'Space' && S.phase === 'charging') releaseCast();
});

// ---------- screenshot staging (real state, real rendering) ----------
function stageShot(kind) {
  seed = 1234567;
  S.screen = 'play';
  S.coins = 1860; S.tide = 78; S.caught = 23; S.released = 9; S.earned = 1420;
  S.dayCaught = 9; S.dayReleased = 4; S.dayEarned = 612; S.combo = 3; S.bestCombo = 5;
  S.rod = 2; S.lure = 2; S.line = 1;
  S.unlocked = [true, true, true, true, false, false];
  const demo = [
    ['Sunrise Koi', 71, 4.8, 486, true], ['Lantern Sardine', 19, 0.2, 64, false],
    ['Copper Bream', 37, 1.1, 58, true], ['Gullwing Mackerel', 44, 1.4, 72, true],
    ['Old Net Haddock', 58, 2.6, 148, false], ['Pier Perch', 29, 0.7, 24, true],
    ['Ember Minnow', 15, 0.1, 9, false], ['Sand Sole', 33, 0.8, 21, true],
    ['Mangrove Snapper', 46, 1.9, 86, true], ['Glass Eel', 63, 1.2, 132, false],
    ['Parrot Wrasse', 39, 1.3, 74, true], ['Silver Salmon', 68, 3.4, 118, true],
  ];
  S.log = demo.map(([name, cm, kg, value, kept]) => {
    const f = SPECIES.find(s2 => s2.name === name);
    return { name, rarity: f.rarity, cm, kg, value, kept };
  });
  for (const e of S.log) {
    const a = S.almanac[e.name] || { count: 0, bestCm: 0 };
    a.count += 2; a.bestCm = Math.max(a.bestCm, e.cm); S.almanac[e.name] = a;
  }
  for (const name of ['Mudskipper', 'Root Catfish', 'Green Archer', 'Clown Damsel', 'Blue Chromis', 'River Dace']) {
    S.almanac[name] = { count: 1, bestCm: 20 };
  }
  S.questsDone = { q1: true, q2: true, q3: true, q4: true, q5: true };
  S.msgT = 0; S.questMsgT = 0;
  if (kind === 'title') { S.screen = 'title'; }
  else if (kind === 'fight') {
    S.phase = 'fight';
    const f = SPECIES.find(s2 => s2.name === 'Sunrise Koi');
    S.fish = { sp: f, cm: 71, kg: 4.8, value: 486, tidebound: true };
    S.tension = 0.58; S.zoneC = 0.55; S.fishHp = 0.46; S.fishDist = 0.46;
    S.surgeDir = 1; S.lean = -0.7; S.rodAngle = -1.04;
    S.msg = 'It surges RIGHT — hold ← to counter!'; S.msgT = 99;
  } else if (kind === 'catch') {
    S.phase = 'card';
    const f = SPECIES.find(s2 => s2.name === 'Prism Angelfish');
    S.card = { sp: f, cm: 47, kg: 1.6, value: 512, tidebound: true };
    S.perfect = true;
  } else if (kind === 'shop') {
    S.overlay = 'shop'; S.shopTab = 'rod';
  } else if (kind === 'almanac') {
    S.overlay = 'almanac';
  } else if (kind === 'log') {
    S.overlay = 'log';
  }
}
if (SHOT) stageShot(SHOT);

// test/debug handle (used by the play-test script)
window.__tideborn = () => ({
  screen: S.screen, phase: S.phase, overlay: S.overlay, coins: S.coins,
  tide: Math.round(S.tide), caught: S.caught, released: S.released,
  species: Object.keys(S.almanac).length, spot: SPOTS[S.spot].name,
  fish: S.fish ? S.fish.sp.name : (S.card ? S.card.sp.name : null),
  log: S.log.length, tension: +S.tension.toFixed(3), zoneC: +S.zoneC.toFixed(3), fishHp: +S.fishHp.toFixed(3),
});

function frame(ts) {
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  if (!SHOT || SHOT === 'title') update(dt);
  else { S.t += dt; }   // staged shots: animate water/fish, freeze gameplay
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
