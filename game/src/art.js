// TIDEBORN ANGLER — all art drawn in code: painted sky/water, a detailed
// fisher on the pier, and a fish painter that honours each species' body
// plan, palette and pattern. No emoji, no images, no network.

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function panel(ctx, x, y, w, h, fill = 'rgba(8,28,38,0.88)', stroke = 'rgba(255,217,138,0.55)') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  rr(ctx, x, y, w, h, 16); ctx.fillStyle = fill; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = 2; ctx.strokeStyle = stroke; ctx.stroke();
  rr(ctx, x + 5, y + 5, w - 10, h - 10, 12);
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.stroke();
  ctx.restore();
}
export function text(ctx, s, x, y, size = 20, color = '#f4ead2', align = 'left', bold = false, font = 'Georgia') {
  ctx.save();
  ctx.font = `${bold ? '700 ' : ''}${size}px ${font}, serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
  ctx.restore();
}
function lerp(a, b, t) { return a + (b - a) * t; }

// Deterministic pseudo-random from a seed (stable scenery between frames).
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function drawScene(ctx, W, H, spot, t, weather, tide01) {
  const horizon = H * 0.52;
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, spot.sky[2]); sky.addColorStop(0.55, spot.sky[1]); sky.addColorStop(1, spot.sky[0]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, horizon + 2);
  // sun / moon with halo
  const sx = W * 0.74, sy = H * spot.sunY;
  const halo = ctx.createRadialGradient(sx, sy, 8, sx, sy, 190);
  halo.addColorStop(0, spot.sun); halo.addColorStop(0.25, 'rgba(255,240,200,0.35)'); halo.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = halo; ctx.fillRect(sx - 200, sy - 200, 400, 400);
  ctx.beginPath(); ctx.arc(sx, sy, 40, 0, Math.PI * 2); ctx.fillStyle = spot.sun; ctx.fill();
  ctx.beginPath(); ctx.arc(sx - 14, sy - 10, 34, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
  // clouds (seeded, drifting)
  const cr = rng(spot.name.length * 977 + 13);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 7; i++) {
    const cx = ((cr() * W + t * (4 + i)) % (W + 260)) - 130;
    const cy = 36 + cr() * horizon * 0.5, s = 0.6 + cr() * 1.1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 38 * s, cy + 6 * s, 40 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 42 * s, cy + 5 * s, 44 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // birds
  ctx.strokeStyle = 'rgba(20,40,50,0.65)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 263 + t * 22) % (W + 120)) - 60;
    const by = 70 + i * 34 + Math.sin(t * 1.6 + i * 2) * 7;
    const flap = Math.sin(t * 7 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap); ctx.stroke();
  }
  // far hills + lighthouse silhouette
  const hr = rng(spot.name.length * 331 + 7);
  ctx.fillStyle = spot.hill;
  ctx.beginPath(); ctx.moveTo(0, horizon);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, horizon - 26 - hr() * 74 - Math.sin(x * 0.004 + spot.name.length) * 22);
  ctx.lineTo(W, horizon); ctx.closePath(); ctx.fill();
  // lighthouse on the right headland
  const lx = W * 0.905, ly = horizon - 96;
  ctx.fillStyle = spot.hill2;
  ctx.beginPath(); ctx.moveTo(lx - 90, horizon); ctx.quadraticCurveTo(lx, ly + 40, lx + 110, horizon); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2ead8';
  ctx.beginPath(); ctx.moveTo(lx - 13, ly + 62); ctx.lineTo(lx - 9, ly); ctx.lineTo(lx + 9, ly); ctx.lineTo(lx + 13, ly + 62); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c94f3d';
  ctx.fillRect(lx - 11.5, ly + 16, 23, 11); ctx.fillRect(lx - 12.5, ly + 40, 25, 11);
  ctx.fillStyle = '#24343e'; ctx.fillRect(lx - 10, ly - 12, 20, 12);
  ctx.beginPath(); ctx.moveTo(lx - 13, ly - 12); ctx.lineTo(lx, ly - 26); ctx.lineTo(lx + 13, ly - 12); ctx.closePath(); ctx.fill();
  const beam = 0.5 + 0.5 * Math.sin(t * 0.7);
  const bg = ctx.createRadialGradient(lx, ly - 6, 2, lx, ly - 6, 60);
  bg.addColorStop(0, `rgba(255,233,168,${0.55 + beam * 0.4})`); bg.addColorStop(1, 'rgba(255,233,168,0)');
  ctx.fillStyle = bg; ctx.fillRect(lx - 62, ly - 68, 124, 124);
  ctx.beginPath(); ctx.arc(lx, ly - 6, 5, 0, Math.PI * 2); ctx.fillStyle = '#ffe9a8'; ctx.fill();
  // near shore left
  ctx.fillStyle = spot.hill2;
  ctx.beginPath(); ctx.moveTo(0, horizon); ctx.quadraticCurveTo(W * 0.16, horizon - 64, W * 0.34, horizon);
  ctx.closePath(); ctx.fill();
  // water
  const wat = ctx.createLinearGradient(0, horizon, 0, H);
  wat.addColorStop(0, spot.water[0]); wat.addColorStop(0.45, spot.water[1]); wat.addColorStop(1, spot.water[2]);
  ctx.fillStyle = wat; ctx.fillRect(0, horizon, W, H - horizon);
  // sun glitter path
  const wr = rng(4242);
  for (let i = 0; i < 90; i++) {
    const gy = horizon + 8 + wr() * (H - horizon - 20);
    const spread = 26 + (gy - horizon) * 0.55;
    const gx = sx + (wr() - 0.5) * 2 * spread + Math.sin(t * 2 + i) * 6;
    const len = 12 + wr() * 42 * (0.4 + (gy - horizon) / (H - horizon));
    ctx.strokeStyle = `rgba(255,240,200,${0.10 + wr() * 0.30})`;
    ctx.lineWidth = 2 + wr() * 2;
    ctx.beginPath(); ctx.moveTo(gx - len / 2, gy); ctx.lineTo(gx + len / 2, gy); ctx.stroke();
  }
  // wavelets
  ctx.lineWidth = 2;
  for (let row = 0; row < 9; row++) {
    const wy = horizon + 26 + row * ((H - horizon - 40) / 9);
    ctx.strokeStyle = `rgba(255,255,255,${0.05 + row * 0.012})`;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 26) {
      const yy = wy + Math.sin(x * 0.018 + t * 1.7 + row * 1.9) * 3.2;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // golden tide sheen
  if (tide01 > 0.55) {
    const a = (tide01 - 0.55) / 0.45;
    const tg = ctx.createLinearGradient(0, horizon, 0, H);
    tg.addColorStop(0, `rgba(255,201,77,${0.16 * a})`); tg.addColorStop(1, `rgba(255,160,60,${0.05 * a})`);
    ctx.fillStyle = tg; ctx.fillRect(0, horizon, W, H - horizon);
  }
  // weather
  if (weather === 'Rain') {
    ctx.strokeStyle = 'rgba(210,230,245,0.5)'; ctx.lineWidth = 1.6;
    const r2 = rng(99);
    for (let i = 0; i < 130; i++) {
      const rx = (r2() * W + t * 260) % W, ry = (r2() * H + t * 620) % H;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 15); ctx.stroke();
    }
  } else if (weather === 'Fog') {
    for (let i = 0; i < 4; i++) {
      const fy = horizon - 30 + i * 56 + Math.sin(t * 0.4 + i) * 8;
      const fg = ctx.createLinearGradient(0, fy - 34, 0, fy + 34);
      fg.addColorStop(0, 'rgba(235,242,245,0)'); fg.addColorStop(0.5, 'rgba(235,242,245,0.34)'); fg.addColorStop(1, 'rgba(235,242,245,0)');
      ctx.fillStyle = fg; ctx.fillRect(0, fy - 34, W, 68);
    }
  }
  return horizon;
}

// Wooden pier from the left, with crates, bucket, lantern, gull.
export function drawPier(ctx, W, H, horizon, t) {
  const deckY = horizon + 118;
  // pilings
  ctx.fillStyle = '#4a3421';
  for (const px of [46, 168, 292, 414]) {
    ctx.fillRect(px, deckY, 20, H - deckY);
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(px + 3, deckY, 4, H - deckY);
    ctx.fillStyle = '#4a3421';
    ctx.beginPath(); ctx.ellipse(px + 10, deckY + 66 + Math.sin(t * 2 + px) * 3, 30, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.20)'; ctx.fill(); ctx.fillStyle = '#4a3421';
  }
  // deck planks with perspective edge
  const dg = ctx.createLinearGradient(0, deckY - 16, 0, deckY + 26);
  dg.addColorStop(0, '#9a6b40'); dg.addColorStop(1, '#6e4a28');
  ctx.fillStyle = dg;
  ctx.beginPath();
  ctx.moveTo(0, deckY - 14); ctx.lineTo(468, deckY - 14); ctx.lineTo(492, deckY + 22); ctx.lineTo(0, deckY + 22);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(40,24,10,0.55)'; ctx.lineWidth = 2;
  for (let x = 8; x < 470; x += 46) { ctx.beginPath(); ctx.moveTo(x, deckY - 13); ctx.lineTo(x + 8, deckY + 21); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,230,190,0.35)';
  ctx.beginPath(); ctx.moveTo(0, deckY - 14); ctx.lineTo(468, deckY - 14); ctx.stroke();
  // crates + bucket + coiled rope
  ctx.fillStyle = '#7a5636'; ctx.fillRect(36, deckY - 62, 52, 48);
  ctx.strokeStyle = '#4a3421'; ctx.lineWidth = 3; ctx.strokeRect(36, deckY - 62, 52, 48);
  ctx.beginPath(); ctx.moveTo(36, deckY - 62); ctx.lineTo(88, deckY - 14); ctx.moveTo(88, deckY - 62); ctx.lineTo(36, deckY - 14); ctx.stroke();
  ctx.fillStyle = '#8a6540'; ctx.fillRect(52, deckY - 102, 40, 40);
  ctx.strokeRect(52, deckY - 102, 40, 40);
  ctx.fillStyle = '#b8c4c9';
  ctx.beginPath(); ctx.moveTo(404, deckY - 46); ctx.lineTo(442, deckY - 46); ctx.lineTo(436, deckY - 14); ctx.lineTo(410, deckY - 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7fd0e8'; ctx.beginPath(); ctx.ellipse(423, deckY - 46, 19, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(330, deckY - 16 - i * 5, 30 - i * 6, 8 - i, 0, 0, Math.PI * 2); ctx.stroke(); }
  // lantern post
  ctx.fillStyle = '#3c2a18'; ctx.fillRect(118, deckY - 168, 9, 154);
  ctx.fillRect(118, deckY - 168, 44, 8);
  const flick = 0.75 + Math.sin(t * 9) * 0.12 + Math.sin(t * 23) * 0.08;
  const lg = ctx.createRadialGradient(156, deckY - 138, 4, 156, deckY - 138, 74);
  lg.addColorStop(0, `rgba(255,201,110,${0.75 * flick})`); lg.addColorStop(1, 'rgba(255,201,110,0)');
  ctx.fillStyle = lg; ctx.fillRect(80, deckY - 214, 152, 152);
  ctx.fillStyle = '#24343e'; rr(ctx, 144, deckY - 158, 24, 34, 4); ctx.fill();
  ctx.fillStyle = '#ffd98a'; rr(ctx, 148, deckY - 154, 16, 24, 3); ctx.fill();
  ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.ellipse(156, deckY - 140, 4.5, 8, 0, 0, Math.PI * 2); ctx.fill();
  // gull on a piling
  const gx = 452, gy = deckY - 34 + Math.sin(t * 2.2) * 1.5;
  ctx.fillStyle = '#5c4630'; ctx.fillRect(gx - 7, deckY - 26, 14, 26);
  ctx.fillStyle = '#f4f6f6';
  ctx.beginPath(); ctx.ellipse(gx, gy, 20, 12, -0.25, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gx + 17, gy - 11, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d8dee2';
  ctx.beginPath(); ctx.ellipse(gx - 3, gy - 2, 15, 7.5, -0.35, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f0a03c';
  ctx.beginPath(); ctx.moveTo(gx + 24, gy - 12); ctx.lineTo(gx + 36, gy - 9); ctx.lineTo(gx + 24, gy - 7); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1c2a32'; ctx.beginPath(); ctx.arc(gx + 19, gy - 13, 1.9, 0, Math.PI * 2); ctx.fill();
  return deckY;
}

// The fisher: hat, beard, waxed jacket, waders; rod angle + lean animate.
export function drawFisher(ctx, x, deckY, t, rodAngle, lean, reelSpin) {
  const hipY = deckY - 96, shY = deckY - 168;
  ctx.save();
  ctx.translate(x, deckY);
  ctx.rotate(lean * 0.06);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(6, -4, 52, 9, 0, 0, Math.PI * 2); ctx.fill();
  // legs / waders
  ctx.strokeStyle = '#33523e'; ctx.lineWidth = 19; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -96); ctx.lineTo(-20, -44); ctx.lineTo(-24, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -96); ctx.lineTo(26, -46); ctx.lineTo(38, -6); ctx.stroke();
  ctx.fillStyle = '#22382a';
  rr(ctx, -44, -14, 34, 13, 5); ctx.fill();
  rr(ctx, 24, -14, 36, 13, 5); ctx.fill();
  // jacket torso
  const jg = ctx.createLinearGradient(0, -190, 0, -88);
  jg.addColorStop(0, '#c9542e'); jg.addColorStop(1, '#9c3c1e');
  ctx.fillStyle = jg;
  ctx.beginPath();
  ctx.moveTo(-30, -92); ctx.quadraticCurveTo(-38, -150, -24, -182);
  ctx.quadraticCurveTo(0, -196, 26, -184); ctx.quadraticCurveTo(38, -146, 30, -92);
  ctx.quadraticCurveTo(0, -82, -30, -92); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(-3, -188, 6, 96);
  ctx.fillStyle = '#f2c94c';
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, -172 + i * 22, 3, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#8a3418'; rr(ctx, -28, -118, 22, 18, 4); ctx.fill(); rr(ctx, 8, -118, 22, 18, 4); ctx.fill();
  // scarf
  ctx.fillStyle = '#2e6e8e';
  ctx.beginPath(); ctx.ellipse(2, -186, 20, 9, 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-14, -182); ctx.quadraticCurveTo(-30, -150, -22, -128);
  ctx.lineTo(-8, -132); ctx.quadraticCurveTo(-12, -158, -4, -180); ctx.closePath(); ctx.fill();
  // head + beard + hat
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(4, -208, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(-12, -204); ctx.quadraticCurveTo(-8, -168, 6, -164);
  ctx.quadraticCurveTo(22, -168, 20, -204); ctx.quadraticCurveTo(6, -192, -12, -204);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b08a'; ctx.beginPath(); ctx.ellipse(7, -200, 8, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1c2a32'; ctx.beginPath(); ctx.arc(13, -212, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(8, -218); ctx.lineTo(18, -217); ctx.stroke();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath(); ctx.ellipse(3, -226, 36, 9, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-20, -226); ctx.quadraticCurveTo(-16, -252, 4, -254);
  ctx.quadraticCurveTo(24, -252, 26, -226); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b84a2e'; ctx.fillRect(-19, -234, 44, 8);
  // arms to rod grip (grip point rotates with rodAngle)
  const gripX = 58, gripY = -150 + Math.sin(rodAngle) * 10;
  ctx.strokeStyle = '#b84a2e'; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.moveTo(20, -176); ctx.quadraticCurveTo(44, -168, gripX, gripY); ctx.stroke();
  ctx.strokeStyle = '#9c3c1e';
  ctx.beginPath(); ctx.moveTo(14, -170); ctx.quadraticCurveTo(36, -140, gripX - 14, gripY + 16); ctx.stroke();
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(gripX, gripY, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gripX - 14, gripY + 16, 7.5, 0, Math.PI * 2); ctx.fill();
  // rod
  const rodLen = 330;
  const tipX = gripX + Math.cos(rodAngle) * rodLen;
  const tipY = gripY + Math.sin(rodAngle) * rodLen;
  const bend = Math.max(0, -Math.sin(rodAngle)) * 26;
  ctx.strokeStyle = '#5c3d22'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gripX - 34, gripY + 22); ctx.lineTo(gripX + 6, gripY - 2); ctx.stroke();
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(gripX, gripY);
  ctx.quadraticCurveTo(gripX + Math.cos(rodAngle) * rodLen * 0.55, gripY + Math.sin(rodAngle) * rodLen * 0.55 - bend * 0.3, tipX, tipY + bend);
  ctx.stroke();
  // reel
  ctx.save(); ctx.translate(gripX - 6, gripY + 14);
  ctx.fillStyle = '#24343e'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9d4d8'; ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(reelSpin) * 15, Math.sin(reelSpin) * 15); ctx.stroke();
  ctx.restore();
  ctx.restore();
  // rod tip in world coords (approx: ignore lean rotation for line anchor)
  return { x: x + 58 + Math.cos(rodAngle) * 330, y: deckY - 150 + Math.sin(rodAngle) * 10 + Math.sin(rodAngle) * 330 + Math.max(0, -Math.sin(rodAngle)) * 26 };
}

// Fish painter. size = body length px. flip=true faces left.
export function drawFish(ctx, f, x, y, size, flip = false, alpha = 1, wiggle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -1 : 1, 1);
  ctx.globalAlpha = alpha;
  const L = size;
  const depth = [0.32, 0.52, 0.22, 0.60, 0.44, 0.36][f.body] * L;
  const wob = Math.sin(wiggle) * L * 0.03;
  const tailH = Math.min(depth, L * 0.36);
  // glow halo for glow-pattern fish
  if (f.pattern === 'glow') {
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, L * 0.75);
    g.addColorStop(0, f.c2 + '55'); g.addColorStop(1, f.c2 + '00');
    ctx.fillStyle = g; ctx.fillRect(-L * 0.8, -L * 0.8, L * 1.6, L * 1.6);
  }
  // tail fin
  ctx.fillStyle = f.c2;
  ctx.globalAlpha = alpha * 0.92;
  ctx.beginPath();
  ctx.moveTo(-L * 0.40, -depth * 0.16);
  ctx.quadraticCurveTo(-L * 0.60, -tailH * 0.62 + wob, -L * 0.68, -tailH * 0.82 + wob);
  ctx.quadraticCurveTo(-L * 0.58, -depth * 0.18 + wob * 0.5, -L * 0.56, wob * 0.4);
  ctx.quadraticCurveTo(-L * 0.58, depth * 0.18 + wob * 0.5, -L * 0.68, tailH * 0.82 + wob);
  ctx.quadraticCurveTo(-L * 0.60, tailH * 0.62 + wob, -L * 0.40, depth * 0.16);
  ctx.closePath(); ctx.fill();
  // dorsal fin
  ctx.beginPath();
  ctx.moveTo(-L * 0.22, -depth * 0.42);
  ctx.quadraticCurveTo(L * 0.02, -depth * 0.95, L * 0.24, -depth * 0.40);
  ctx.quadraticCurveTo(0, -depth * 0.30, -L * 0.22, -depth * 0.42);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = alpha;
  // body
  const bg = ctx.createLinearGradient(0, -depth / 2, 0, depth / 2);
  bg.addColorStop(0, f.c1); bg.addColorStop(0.55, f.c1); bg.addColorStop(1, f.c2);
  ctx.fillStyle = bg;
  ctx.beginPath();
  if (f.body === 4) { // flat ray / sole: wide diamond
    ctx.moveTo(L * 0.5, 0);
    ctx.quadraticCurveTo(L * 0.1, -depth * 1.5, -L * 0.45, -depth * 0.5);
    ctx.quadraticCurveTo(-L * 0.55, 0, -L * 0.45, depth * 0.5);
    ctx.quadraticCurveTo(L * 0.1, depth * 1.5, L * 0.5, 0);
  } else {
    ctx.moveTo(L * 0.5, 0);
    ctx.quadraticCurveTo(L * 0.28, -depth * 0.62, -L * 0.08, -depth * 0.52);
    ctx.quadraticCurveTo(-L * 0.40, -depth * 0.34, -L * 0.48, 0);
    ctx.quadraticCurveTo(-L * 0.40, depth * 0.34, -L * 0.08, depth * 0.52);
    ctx.quadraticCurveTo(L * 0.28, depth * 0.62, L * 0.5, 0);
  }
  ctx.closePath(); ctx.fill();
  // patterns clipped to body
  ctx.save(); ctx.clip();
  if (f.pattern === 'stripes') {
    ctx.fillStyle = f.c2; ctx.globalAlpha = alpha * 0.75;
    for (let i = 0; i < 5; i++) {
      const sx2 = L * 0.30 - i * L * 0.17;
      ctx.beginPath();
      ctx.moveTo(sx2, -depth * 0.7); ctx.lineTo(sx2 + L * 0.07, -depth * 0.7);
      ctx.lineTo(sx2 - L * 0.03, depth * 0.7); ctx.lineTo(sx2 - L * 0.10, depth * 0.7);
      ctx.closePath(); ctx.fill();
    }
  } else if (f.pattern === 'bands') {
    ctx.fillStyle = f.c2; ctx.globalAlpha = alpha * 0.9;
    for (let i = 0; i < 3; i++) ctx.fillRect(L * 0.22 - i * L * 0.26, -depth, L * 0.11, depth * 2);
  } else if (f.pattern === 'spots') {
    ctx.fillStyle = f.c2; ctx.globalAlpha = alpha * 0.8;
    const r = rng(f.name.length * 131 + 5);
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      ctx.arc((r() - 0.45) * L * 0.85, (r() - 0.5) * depth * 0.8, L * (0.02 + r() * 0.035), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.pattern === 'saddle') {
    ctx.fillStyle = f.c2; ctx.globalAlpha = alpha * 0.85;
    ctx.beginPath(); ctx.ellipse(-L * 0.05, -depth * 0.28, L * 0.30, depth * 0.42, -0.15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(L * 0.34, depth * 0.10, L * 0.13, depth * 0.30, 0.3, 0, Math.PI * 2); ctx.fill();
  } else if (f.pattern === 'glow') {
    ctx.fillStyle = f.c2; ctx.globalAlpha = alpha;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(L * 0.34 - i * L * 0.15, depth * 0.16, Math.max(2, L * 0.028), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // belly sheen + scale arcs
  ctx.globalAlpha = alpha * 0.35; ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(L * 0.05, depth * 0.30, L * 0.36, depth * 0.22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = alpha * 0.16; ctx.strokeStyle = '#0c2432'; ctx.lineWidth = Math.max(1, L * 0.008);
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.arc(L * 0.26 - i * L * 0.13, 0, depth * 0.34, -1.1, 1.1); ctx.stroke();
  }
  ctx.restore();
  // pectoral fin
  ctx.fillStyle = f.c2; ctx.globalAlpha = alpha * 0.9;
  ctx.beginPath();
  ctx.moveTo(L * 0.16, depth * 0.14);
  ctx.quadraticCurveTo(L * 0.02, depth * 0.52 + wob, -L * 0.10, depth * 0.44 + wob);
  ctx.quadraticCurveTo(L * 0.04, depth * 0.18, L * 0.16, depth * 0.14);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = alpha;
  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(12,36,50,0.5)'; ctx.lineWidth = Math.max(1.4, L * 0.012);
  ctx.beginPath(); ctx.arc(L * 0.30, 0, depth * 0.36, -1.15, 1.15); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(L * 0.36, -depth * 0.14, Math.max(2.6, L * 0.045), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#12222c';
  ctx.beginPath(); ctx.arc(L * 0.375, -depth * 0.14, Math.max(1.6, L * 0.026), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(L * 0.385, -depth * 0.19, Math.max(0.9, L * 0.011), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(12,36,50,0.65)'; ctx.lineWidth = Math.max(1.4, L * 0.011);
  ctx.beginPath(); ctx.arc(L * 0.475, depth * 0.05, L * 0.045, 0.4, 2.4); ctx.stroke();
  // armour plates
  if (f.body === 5) {
    ctx.strokeStyle = f.c2; ctx.lineWidth = Math.max(2, L * 0.02); ctx.globalAlpha = alpha * 0.8;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(L * 0.30 - i * L * 0.16, -depth * 0.44);
      ctx.quadraticCurveTo(L * 0.34 - i * L * 0.16, 0, L * 0.30 - i * L * 0.16, depth * 0.44);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawBobber(ctx, x, y, t, dip) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const r = 12 + ((t * 26 + i * 15) % 45);
    ctx.globalAlpha = 0.5 * (1 - r / 58);
    ctx.beginPath(); ctx.ellipse(x, y + 4, r, r * 0.30, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const by = y + Math.sin(t * 3.2) * 3 + dip * 16;
  ctx.fillStyle = '#f4f6f6';
  ctx.beginPath(); ctx.arc(x, by, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e2543e';
  ctx.beginPath(); ctx.arc(x, by, 10, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - 1.6, by - 22, 3.2, 14);
  ctx.fillStyle = '#ffc94d'; ctx.beginPath(); ctx.arc(x, by - 24, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function splash(ctx, x, y, t, n = 14, spread = 46) {
  ctx.save();
  ctx.fillStyle = 'rgba(235,248,255,0.9)';
  const r = rng(Math.floor(x + y));
  for (let i = 0; i < n; i++) {
    const ph = (t * 1.4 + r()) % 1;
    const dx = (r() - 0.5) * 2 * spread * ph;
    const dy = -Math.sin(ph * Math.PI) * (22 + r() * 30);
    ctx.globalAlpha = 1 - ph;
    ctx.beginPath(); ctx.arc(x + dx, y + dy, 2 + r() * 3.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export { lerp };
