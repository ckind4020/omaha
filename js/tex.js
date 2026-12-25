// Every texture in the game is painted here at load time.
const TEX = {};
function cnv(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
function tex(c, rep = true, srgb = true) {
  const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// surface photos-by-maths: made ahead of time, loaded as files, painted over here
const IMG = {}; async function loadImages(tick) { const L = ['asphalt.jpg', 'asphalt_n.jpg', 'cracks.jpg', 'grass.jpg', 'brick.jpg', 'brick_n.jpg', 'concrete.jpg', 'shingle.jpg', 'leaves.png']; let n = 0; await Promise.all(L.map(async f => { let b; try { b = await new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = no; i.src = 'img/' + f; }); } catch { const r = await fetch('img/' + f); if (!r.ok) throw new Error(f); b = await createImageBitmap(await r.blob()); } IMG[f.split('.')[0]] = cnv(b.width, b.height, g => g.drawImage(b, 0, 0)); tick(++n / L.length); })); }
const tiled = (g, im, w, h, tw, th = tw) => { for (let y = 0; y < h; y += th) for (let x = 0; x < w; x += tw) g.drawImage(im, x, y, tw + .5, th + .5); };
function speckle(g, w, h, n, cols, r, s = 1.6) { for (let i = 0; i < n; i++) { g.fillStyle = pick(r, cols); const q = r() * s + .4; g.fillRect(r() * w, r() * h, q, q); } }

function paintRoad(lanes, hw) {
  const W = 1024, Hh = 2048, len = 56, px = W / (2 * hw), py = Hh / len, r = rng(lanes * 77);
  return cnv(W, Hh, g => {
    g.fillStyle = '#85827b'; g.fillRect(0, 0, W, Hh); // grain, stones and cracks are added in the shader
    for (let i = 0; i < 30; i++) { const x = r() * W, y = r() * Hh, R2 = 90 + r() * 260, q = g.createRadialGradient(x, y, 0, x, y, R2), c = pick(r, ['52,52,54', '168,163,152', '62,61,60']), a = .06 + r() * .12; q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - R2, y - R2, 2 * R2, 2 * R2); }
    // wheel paths and oil line
    const cx = W / 2;
    for (const d of [-1, 1]) for (let l = 0; l < lanes; l++) {
      const c = cx + d * (lanes === 1 ? 2 : .25 + 3.5 * (l + .5)) * px;
      for (const o of [-.85, .85]) { const q = g.createLinearGradient(c + (o - .45) * px, 0, c + (o + .45) * px, 0); q.addColorStop(0, 'rgba(25,25,27,0)'); q.addColorStop(.5, 'rgba(40,40,42,.2)'); q.addColorStop(1, 'rgba(25,25,27,0)'); g.fillStyle = q; g.fillRect(c + (o - .45) * px, 0, .9 * px, Hh); }
      g.fillStyle = 'rgba(15,15,18,.12)'; g.fillRect(c - .15 * px, 0, .3 * px, Hh);
    }
    // utility cuts
    for (let i = 0; i < 9; i++) { const w = (1 + r() * 3) * px, h = (1.5 + r() * 5) * py, x = r() * (W - w), y = r() * (Hh - h); g.fillStyle = `rgba(${pick(r, ['92,90,87', '150,146,137', '104,102,98'])},.3)`; /* kept pale: only a pothole gets to be dark */ g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(70,69,67,.3)'; g.lineWidth = 2; g.strokeRect(x, y, w, h); }
    // sealed joints: hand-poured tar that mostly follows the lanes
    g.lineJoin = g.lineCap = 'round'; for (let i = 0; i < 15; i++) { const across = r() < .4; let x = r() * W, y = r() * Hh, w = 0; const n = 30 + r() * 60 | 0; g.strokeStyle = `rgba(34,33,34,${.5 + r() * .3})`; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < n; k++) { w = w * .82 + (r() - .5) * 2.2; if (across) { x += 7; y += w; } else { y += 11; x += w * .8; } g.lineTo(x, y); } g.lineWidth = 2.2 + r() * 1.8; g.stroke(); }
    // expansion joints across the slab
    for (let y = 0; y < Hh; y += Hh / 8) { g.fillStyle = 'rgba(40,39,40,.45)'; g.fillRect(0, y + 3, W, 2); }
    const dash = (x, w, col) => { g.fillStyle = col; for (let y = 0; y < Hh; y += Hh / 5) g.fillRect(x - w / 2, y + 30, w, 3.6 * py); };
    const line = (x, w, col) => { g.fillStyle = col; g.fillRect(x - w / 2, 0, w, Hh); };
    line(cx - .2 * px, .13 * px, '#d9a520'); line(cx + .2 * px, .13 * px, '#d9a520');
    for (const d of [-1, 1]) { for (let l = 1; l < lanes; l++) dash(cx + d * (.25 + 3.5 * l) * px, .14 * px, '#dedcd4'); if (lanes > 1) line(cx + d * (.25 + 3.5 * lanes - .05) * px, .1 * px, 'rgba(222,220,212,.75)'); }
    // worn paint
    g.globalCompositeOperation = 'source-over'; speckle(g, W, Hh, 24000, ['rgba(133,130,123,.8)', 'rgba(112,110,105,.7)'], r, 2.4);
    // gutters
    for (const x of [0, W - .55 * px]) { g.fillStyle = 'rgba(150,146,136,.75)'; g.fillRect(x, 0, .55 * px, Hh); g.fillStyle = 'rgba(40,34,26,.35)'; g.fillRect(x ? x - 8 : .55 * px, 0, 8, Hh); }
  });
}
// one-way roads: yellow line on the left, white on the right, every lane the same way
function paintOneWay(lanes, wide) {
  const W = 512, Hh = 2048, px = W / wide, py = Hh / 56, r = rng(lanes * 31 + 5), at = m => (m + .35) * px;
  return cnv(W, Hh, g => {
    g.fillStyle = '#85827b'; g.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 24; i++) { const x = r() * W, y = r() * Hh, R2 = 60 + r() * 200, q = g.createRadialGradient(x, y, 0, x, y, R2), c = pick(r, ['52,52,54', '168,163,152', '62,61,60']), a = .06 + r() * .12; q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - R2, y - R2, 2 * R2, 2 * R2); }
    for (let l = 0; l < lanes; l++) { const c = at(lanes === 1 ? 2.2 : .25 + 3.5 * (l + .5)); for (const o of [-.85, .85]) { const q = g.createLinearGradient(c + (o - .45) * px, 0, c + (o + .45) * px, 0); q.addColorStop(0, 'rgba(25,25,27,0)'); q.addColorStop(.5, 'rgba(40,40,42,.2)'); q.addColorStop(1, 'rgba(25,25,27,0)'); g.fillStyle = q; g.fillRect(c + (o - .45) * px, 0, .9 * px, Hh); } g.fillStyle = 'rgba(15,15,18,.12)'; g.fillRect(c - .15 * px, 0, .3 * px, Hh); }
    for (let i = 0; i < 7; i++) { const w = (1 + r() * 2.4) * px, h = (1.5 + r() * 5) * py, x = r() * (W - w), y = r() * (Hh - h); g.fillStyle = `rgba(${pick(r, ['92,90,87', '150,146,137', '104,102,98'])},.3)`; g.fillRect(x, y, w, h); }
    for (let y = 0; y < Hh; y += Hh / 8) { g.fillStyle = 'rgba(40,39,40,.45)'; g.fillRect(0, y + 3, W, 2); }
    const line = (m, col) => { g.fillStyle = col; g.fillRect(at(m) - .06 * px, 0, .13 * px, Hh); }; line(.1, '#d9a520'); line(lanes === 1 ? 4.2 : .25 + 3.5 * lanes, 'rgba(222,220,212,.8)');
    g.fillStyle = '#dedcd4'; for (let l = 1; l < lanes; l++) for (let y = 0; y < Hh; y += Hh / 5) g.fillRect(at(.25 + 3.5 * l) - .07 * px, y + 30, .14 * px, 3.6 * py);
    speckle(g, W, Hh, 12000, ['rgba(133,130,123,.8)', 'rgba(112,110,105,.7)'], r, 2.4);
  });
}
function paintBrickRoad() {
  const r = rng(5); return cnv(512, 1024, (g, W, h) => {
    g.fillStyle = '#4d3a33'; g.fillRect(0, 0, W, h);
    for (let y = 0, k = 0; y < h; y += 16, k++) for (let x = -(k % 2) * 16; x < W; x += 32) { const v = r(); g.fillStyle = `rgb(${105 + v * 45 | 0},${62 + v * 26 | 0},${50 + v * 20 | 0})`; g.fillRect(x + 1, y + 1, 30, 14); }
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(30,24,22,.16)'; g.beginPath(); g.ellipse(r() * W, r() * h, 30 + r() * 60, 30 + r() * 90, 0, 0, 7); g.fill(); }
  });
}
// 4x4 windows per tile; second canvas is the night glow
function facade(kind, seed) {
  const N = 512, r = rng(seed), lit = [];
  const day = cnv(2 * N, 2 * N, g => { g.scale(2, 2);
    const c = N / 4;
    if (kind === 'brick') tiled(g, IMG.brick, N, N, 256);
    else if (kind === 'office') { g.fillStyle = '#fff'; g.fillRect(0, 0, N, N); g.globalAlpha = .75; tiled(g, IMG.concrete, N, N, 128); g.globalAlpha = 1; g.fillStyle = 'rgba(60,56,50,.28)'; for (let k = 0; k <= 4; k++) { g.fillRect(k * c - .7, 0, 1.4, N); g.fillRect(0, k * c + 14, N, 1.6); } }
    else { g.fillStyle = '#9fb2bd'; g.fillRect(0, 0, N, N); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = i * c, y = j * c, on = r() < .36; let wx, wy, ww, wh;
      if (kind === 'brick') { wx = x + 34; wy = y + 24; ww = 60; wh = 82; g.fillStyle = '#d9d2c2'; g.fillRect(wx - 6, wy - 10, ww + 12, 10); g.fillRect(wx - 6, wy + wh, ww + 12, 7); g.fillStyle = '#2a2624'; g.fillRect(wx - 3, wy - 2, ww + 6, wh + 3); }
      else if (kind === 'office') { wx = x + 14; wy = y + 28; ww = 100; wh = 72; g.fillStyle = '#777'; g.fillRect(wx - 3, wy - 3, ww + 6, wh + 6); }
      else { wx = x + 3; wy = y + 5; ww = c - 6; wh = c - 18; }
      const q = g.createLinearGradient(wx, wy, wx + ww * .4, wy + wh), v = r() * 26 - 10;
      if (kind === 'glass') { q.addColorStop(0, `rgb(${96 + v},${138 + v},${165 + v})`); q.addColorStop(1, `rgb(${46 + v},${78 + v},${102 + v})`); }
      else { q.addColorStop(0, `rgb(${98 + v},${120 + v},${134 + v})`); q.addColorStop(1, `rgb(${32 + v / 2},${42 + v / 2},${52 + v / 2})`); }
      g.fillStyle = q; g.fillRect(wx, wy, ww, wh);
      if (kind !== 'glass') { g.fillStyle = 'rgba(235,230,220,.8)'; if (kind === 'brick') { g.fillRect(wx + ww / 2 - 2, wy, 4, wh); g.fillRect(wx, wy + wh / 2 - 2, ww, 4); } else g.fillRect(wx + ww / 2 - 1, wy, 2, wh); if (r() < .4) { g.fillStyle = 'rgba(225,220,205,.55)'; g.fillRect(wx, wy, ww, wh * (.2 + r() * .4)); } }
      if (kind !== 'glass') { const sh = g.createLinearGradient(0, wy, 0, wy + 16); sh.addColorStop(0, 'rgba(0,0,0,.55)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(wx, wy, ww, 16); g.fillStyle = 'rgba(30,24,18,.16)'; g.fillRect(wx + 2, wy + wh + (kind === 'brick' ? 7 : 3), ww - 4, 9); g.fillStyle = 'rgba(255,255,255,.10)'; g.beginPath(); g.moveTo(wx + ww * .15, wy + wh); g.lineTo(wx + ww * .5, wy); g.lineTo(wx + ww * .72, wy); g.lineTo(wx + ww * .37, wy + wh); g.fill(); }
      if (on) lit.push([wx, wy, ww, wh, pick(r, ['#ffd58a', '#ffe7b8', '#ffc56a', '#dbe9ff'])]);
    }
  });
  const night = cnv(N, N, g => { g.fillStyle = '#000'; g.fillRect(0, 0, N, N); for (const [x, y, w, h, c] of lit) { g.fillStyle = c; g.globalAlpha = .55 + r() * .45; g.fillRect(x, y, w, h); } });
  return [day, night];
}
function shopfront() { // real glass: a dim warm room behind it, things on display, a door, a bit of sky on top
  const seeds = [3, 11, 29, 47], cols = ['#c0392b', '#e8b83a', '#2f6db0', '#2f8f83', '#d9d4c7', '#8a5a9a'];
  const scene2 = (g, W, h, night) => {
    const r = rng(9); g.fillStyle = night ? '#000' : '#efece6'; g.fillRect(0, 0, W, h); if (!night) speckle(g, W, h, 4000, ['#e2ded6', '#fff'], r, 2);
    for (let i = 0; i < 4; i++) { const x = i * 256, q = rng(seeds[i]); if (!night) { g.fillStyle = '#26282b'; g.fillRect(x + 8, 34, 240, 196); g.fillStyle = '#8b857a'; g.fillRect(x + 8, 226, 240, 20); }
      const bay = (bx, w, door) => { const top = 42, bot = door ? 244 : 222, hh = bot - top; g.save(); g.beginPath(); g.rect(bx, top, w, hh); g.clip(); const b = g.createLinearGradient(0, top, 0, bot); if (night) { b.addColorStop(0, '#ffdca0'); b.addColorStop(.55, '#c98d4c'); b.addColorStop(1, '#5a3a1c'); } else { b.addColorStop(0, '#5a5348'); b.addColorStop(.5, '#3a342d'); b.addColorStop(1, '#1f1c1a'); } g.fillStyle = b; g.fillRect(bx, top, w, hh);
        const dim = night ? .55 : .75; if (!door) for (let s = 0; s < 2; s++) { const y = bot - 26 - s * 62; g.fillStyle = night ? '#6a4a28' : '#6b5c49'; g.fillRect(bx, y, w, 5); for (let k = 0; k < 5; k++) { const cw = 9 + q() * 12, ch = 14 + q() * 32; g.globalAlpha = dim; g.fillStyle = pick(q, cols); g.fillRect(bx + 5 + k * w / 5, y - ch, cw, ch); g.globalAlpha = 1; } } for (let k = 0; k < 3; k++) { g.fillStyle = night ? '#fff3d2' : 'rgba(255,226,170,.75)'; g.beginPath(); g.arc(bx + (k + .5) * w / 3, top + 16, 5, 0, 7); g.fill(); }
        if (!night) { const s = g.createLinearGradient(bx, top, bx + w, bot); s.addColorStop(0, 'rgba(176,205,222,.62)'); s.addColorStop(.45, 'rgba(150,182,202,.22)'); s.addColorStop(1, 'rgba(120,150,170,.10)'); g.fillStyle = s; g.fillRect(bx, top, w, hh); g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(bx - 10, bot); g.lineTo(bx + w * .45, top); g.lineTo(bx + w * .7, top); g.lineTo(bx + w * .2, bot); g.fill(); if (door) { g.fillStyle = '#d9d4c7'; g.fillRect(bx + w - 11, top + 96, 4, 34); } } g.restore(); if (!night) { g.strokeStyle = '#17181a'; g.lineWidth = 4; g.strokeRect(bx, top, w, hh); g.beginPath(); g.moveTo(bx, top + 34); g.lineTo(bx + w, top + 34); g.stroke(); } };
      bay(x + 16, 88); bay(x + 108, 42, true); bay(x + 154, 88); }
  };
  return [cnv(1024, 256, (g, W, h) => scene2(g, W, h, false)), cnv(1024, 256, (g, W, h) => scene2(g, W, h, true))];
}
const SHOPS = ["Pete's Tires", 'Alignment Barn', 'Bent Rim Bar', 'Rim Shot Coffee', 'Corn & Sons', 'Kolache Corner', 'Prairie Pawn', 'River City Rims', 'Reubens', 'Flat Fix 24 Hr', 'Midtown Mattress', 'Loess Hills Vape', 'Cornhole Supply', 'Tow & Go', 'Nebraska Nails', 'Steaks', 'Liquor', 'Laundromat', 'Donuts', 'Pho', 'Tacos', 'Shocks & Struts', 'Payday Loans', 'Used Cars', 'Bowling', 'Popcorn & Pop', 'Runoff Boats', 'Hubcap World', 'Dentist', 'Vacuums', 'Pizza', 'Gyros'];
const BOARDS = ['HIT ONE?|SO DID WE.|Alignment Barn', 'YOUR ROAD|YOUR PROBLEM', 'CAUTION|ROAD EVENTUALLY', 'NEW SHOCKS|YOU KNOW WHY|Shocks & Struts', 'WE FILLED IT|IT CAME BACK', 'STREETCAR COMING|CARS LEAVING', 'IS IT A LAKE?|NO. IT IS 72ND ST.', 'THE GOOD LIFE|THE BAD LANE'];
function signAtlas() {
  const r = rng(4), cols = [['#b3261e', '#fff'], ['#1f4f8f', '#fff'], ['#f3c51d', '#26201a'], ['#17614a', '#fff'], ['#f5f1e6', '#a32018'], ['#2b2b2e', '#ffcf5a'], ['#e06a1b', '#fff'], ['#f5f5f0', '#1f4f8f']];
  return cnv(2048, 1024, g => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    SHOPS.forEach((t, i) => { const x = (i % 4) * 512, y = (i >> 2) * 128, c = cols[(i * 5 + 3) % cols.length]; g.fillStyle = c[0]; g.fillRect(x, y, 512, 128); g.strokeStyle = c[1]; g.lineWidth = 5; g.strokeRect(x + 9, y + 9, 494, 110); g.fillStyle = c[1]; let f = 74; do { g.font = `${i % 3 ? 800 : 'italic 700'} ${f}px ${i % 3 ? 'Overpass,Arial' : 'Georgia,serif'}`; f -= 4; } while (g.measureText(t).width > 460); g.fillText(t, x + 256, y + 68); });
  });
}
function boardAtlas() {
  return cnv(1024, 2048, g => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    BOARDS.forEach((b, i) => { const x = (i % 2) * 512, y = (i >> 1) * 256, L = b.split('|'), c = [['#f3c51d', '#1c1a17'], ['#15396b', '#fff'], ['#e4631a', '#fff'], ['#f4efe2', '#a32018']][i % 4]; g.fillStyle = c[0]; g.fillRect(x, y, 512, 256); g.fillStyle = c[1]; L.forEach((t, k) => { let f = k === 2 ? 34 : 66; do { g.font = `900 ${f}px Overpass,Arial`; f -= 3; } while (g.measureText(t).width > 470); g.fillText(t, x + 256, y + (L.length === 3 ? [74, 146, 214][k] : [92, 170][k])); }); });
  });
}
// street-name blades: one cell per name, white on green like the real ones
const NAMEX = new Map(), NCELL = { w: 256, h: 44, W: 2048, H: 0 };
function nameAtlas() {
  const add = n => NAMEX.has(n) || NAMEX.set(n, NAMEX.size); for (const n of NODES) if (n.real) for (const a of n.arms) add(a.road.name); for (const r of ROADS) if (r.link) add(r.name); const o = NCELL, rows = Math.ceil(NAMEX.size / 8); o.H = rows * o.h; const z = G.lite ? .6 : 1;
  return cnv(o.W * z, Math.round(o.H * z), g => { g.scale(z, z); g.textBaseline = 'middle'; g.textAlign = 'center';
    for (const [n, i] of NAMEX) { const x = i % 8 * o.w, y = (i >> 3) * o.h; g.fillStyle = '#0b6b3f'; g.fillRect(x, y, o.w, o.h); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.strokeRect(x + 3.5, y + 3.5, o.w - 7, o.h - 7); g.fillStyle = '#fff'; let f = 31, t = n.replace(/^Ramp to /, ''); do { g.font = `700 ${f}px Overpass,Arial`; f -= 1.5; } while (g.measureText(t).width > o.w - 22); g.fillText(t, x + o.w / 2, y + o.h / 2 + 2); }
  });
}
const nameUV = n => { const i = NAMEX.get(n), o = NCELL; if (i === undefined) return null; const u = i % 8 / 8, v = 1 - ((i >> 3) + 1) * o.h / o.H; return [u, v, u + 1 / 8, v + o.h / o.H]; };
function workSign(lines, arrow) {
  return cnv(256, 256, g => {
    g.translate(128, 128); g.rotate(Math.PI / 4); g.fillStyle = '#f47b20'; g.beginPath(); g.roundRect(-88, -88, 176, 176, 12); g.fill(); g.strokeStyle = '#15130f'; g.lineWidth = 6; g.beginPath(); g.roundRect(-80, -80, 160, 160, 9); g.stroke(); g.rotate(-Math.PI / 4);
    g.fillStyle = '#15130f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 37px Overpass,Arial';
    if (arrow) { g.scale(arrow, 1); g.beginPath(); g.moveTo(-60, -16); g.lineTo(6, -16); g.lineTo(6, -46); g.lineTo(66, 0); g.lineTo(6, 46); g.lineTo(6, 16); g.lineTo(-60, 16); g.fill(); }
    else lines.forEach((t, i) => g.fillText(t, 0, (i - (lines.length - 1) / 2) * 40 + 3));
  });
}
function rectSign(lines, bg, fg, w = 512, h = 256) {
  return cnv(w, h, g => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 9; g.strokeRect(12, 12, w - 24, h - 24); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((t, i) => { let f = Math.min(110, (h - 50) / lines.length); do { g.font = `900 ${f}px Overpass,Arial`; f -= 4; } while (g.measureText(t).width > w - 60); g.fillText(t, w / 2, h * (i + .5) / lines.length * .82 + h * .1); }); });
}
function stripes(a, b, w = 256, h = 64) { return cnv(w, h, g => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let x = -h; x < w + h; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 32, h); g.lineTo(x + 32 + h, 0); g.lineTo(x + h, 0); g.fill(); } }); }

function buildTextures() {
  TEX.road = { 1: tex(paintBrickRoad()), 2: tex(paintRoad(2, 7.8)), 3: tex(paintRoad(3, 11.3)) }; TEX.road1 = tex(paintRoad(1, 6.2)); TEX.ow = [1, 2, 3, 4].map(n => tex(paintOneWay(n, (n === 1 ? 4.7 : n * 3.5 + .8) + .35)));
  const r = rng(21);
  TEX.sideS = tex(cnv(512, 512, g => { g.drawImage(IMG.concrete, 0, 0, 512, 512); g.fillStyle = 'rgba(74,72,70,.52)'; g.fillRect(0, 0, 512, 512); g.globalAlpha = .55; g.globalCompositeOperation = 'multiply'; g.drawImage(IMG.asphalt, 0, 0, 512, 512); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; const r = rng(91); g.strokeStyle = 'rgba(28,27,26,.6)'; g.lineWidth = 2.2; for (let i = 0; i < 5; i++) { let x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo(x += (r() - .5) * 70, y += (r() - .35) * 60); g.stroke(); } }));
  TEX.det = tex(IMG.asphalt, true, false); TEX.detN = tex(IMG.asphalt_n, true, false); TEX.crk = tex(IMG.cracks, true, false); TEX.grass = tex(IMG.grass); TEX.conc = tex(IMG.concrete); TEX.leaf = tex(IMG.leaves, false);
  TEX.brickNrm = tex(cnv(1024, 1024, g => { tiled(g, IMG.brick_n, 1024, 1024, 512); g.fillStyle = 'rgb(128,128,255)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.fillRect(i * 256 + 58, j * 256 + 28, 140, 200); }), true, false);
  TEX.joint = tex(cnv(512, 512, g => { g.fillStyle = '#7d7a74'; g.fillRect(0, 0, 512, 512); return; g.fillStyle = '#575755'; g.fillRect(0, 0, 512, 512); speckle(g, 512, 512, 16000, ['#4b4b4a', '#6b6a67', '#525250', '#77756f', '#3f3f3f'], r, 2.4); for (let i = 0; i < 16; i++) { let x = r() * 512, y = r() * 512, a = r() * 7; g.strokeStyle = 'rgba(14,14,16,.8)'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 14; k++) { a += (r() - .5); x += Math.cos(a) * 15; y += Math.sin(a) * 15; g.lineTo(x, y); } g.stroke(); } }));
  TEX.cross = tex(cnv(512, 64, g => { for (let x = 0; x < 512; x += 64) { g.fillStyle = 'rgba(226,224,216,.85)'; g.fillRect(x + 14, 2, 36, 60); } g.globalCompositeOperation = 'destination-out'; speckle(g, 512, 64, 2600, ['rgba(0,0,0,.6)'], r, 4); }));
  TEX.walk = tex(cnv(512, 512, g => { g.drawImage(IMG.concrete, 0, 0, 512, 512); g.fillStyle = 'rgba(66,62,54,.6)'; g.fillRect(0, 0, 512, 5); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, 5, 512, 3); }));
  TEX.ground = TEX.conc;
  for (const [k, s] of [['brick', 3], ['office', 12], ['glass', 31]]) { const [d, n] = facade(k, s); TEX[k] = tex(d); TEX[k + 'N'] = tex(n); }
  { const [d, n] = shopfront(); TEX.shop = tex(d); TEX.shopN = tex(n); }
  TEX.siding = tex(cnv(256, 256, (g, W2) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.globalAlpha = .4; g.drawImage(IMG.concrete, 0, 0, 1024, 90, 0, 0, 256, 256); g.globalAlpha = 1; for (let y = 0; y < 256; y += 32) { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, y, 256, 3); g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(0, y + 18, 256, 14); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(0, y + 4, 256, 2); } }));
  TEX.shingle = tex(IMG.shingle);
  TEX.signs = tex(signAtlas(), false); TEX.boards = tex(boardAtlas(), false); TEX.names = tex(nameAtlas(), false);
  TEX.work = tex(workSign(['ROAD', 'WORK']), false); TEX.arrowL = tex(workSign([], -1), false); TEX.arrowR = tex(workSign([], 1), false);
  TEX.closed = tex(rectSign(['ROAD', 'CLOSED'], '#f4f2ea', '#15130f'), false); TEX.detour = tex(rectSign(['DETOUR'], '#f47b20', '#15130f', 512, 160), false);
  TEX.stripe = tex(stripes('#f4f2ea', '#f06a16')); TEX.plate = tex(cnv(128, 128, g => { g.fillStyle = '#8b8f92'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 16) for (let x = 0; x < 128; x += 16) { g.save(); g.translate(x + 8, y + 8); g.rotate((x + y) % 32 ? .8 : -.8); g.fillStyle = '#b4b9bc'; g.fillRect(-5, -1.5, 10, 3); g.restore(); } g.fillStyle = 'rgba(120,70,30,.25)'; g.fillRect(0, 70, 128, 30); }));
}
