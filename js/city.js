// Buildings, landmarks, road surfaces, terrain. Lots are laid out once from a
// fixed seed, then turned into meshes chunk by chunk as you drive.
const CHUNK = 280, MATS = {}, SNOWR = { value: 0 }, WETR = { value: 0 };
const V3 = THREE.Vector3;

// ---------- geometry buckets ----------
class Bucket {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  quad(a, b, c, d, n, uv, col) {
    const k = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) { this.n.push(...n); this.c.push(...col); } this.u.push(...uv); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  tri(a, b, c, n, col, uv = [0, 0, 1, 0, .5, 1]) { const k = this.p.length / 3; this.p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) { this.n.push(...n); this.c.push(...col); } this.u.push(...uv); this.i.push(k, k + 1, k + 2); }
  geo() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g;
  }
}
const _col = new THREE.Color(), colCache = {};
const C = h => colCache[h] || (colCache[h] = (_col.set(h), [_col.r, _col.g, _col.b]));
class Builder {
  constructor() { this.b = {}; this.frame(0, 0, 0, 0, 1); }
  k(m) { return this.b[m] || (this.b[m] = new Bucket()); }
  // local frame: f = facing direction (local +z), origin on the ground
  frame(x, y, z, fx, fz) { this.o = [x, y, z]; this.f = [fx, fz]; this.r = [fz, -fx]; return this; }
  w(x, y, z) { return [this.o[0] + this.r[0] * x + this.f[0] * z, this.o[1] + y, this.o[2] + this.r[1] * x + this.f[1] * z]; }
  dir(x, y, z) { return [this.r[0] * x + this.f[0] * z, y, this.r[1] * x + this.f[1] * z]; }
  // box centred at x,z standing on y; tile = metres per texture repeat [w,h]
  box(m, x, y, z, w, h, d, col, tile, top = 'plain', topCol) {
    const k = this.k(m), c = C(col), a = w / 2, b = d / 2, T = tile || [4, 4], v0 = 0, v1 = h / T[1];
    const f = (p, q, n, l) => { const u = l / T[0]; k.quad(this.w(p[0], y, p[1]), this.w(q[0], y, q[1]), this.w(q[0], y + h, q[1]), this.w(p[0], y + h, p[1]), this.dir(...n), [0, v0, u, v0, u, v1, 0, v1], c); if (h > 2) { const q = k.c, e = q.length; for (let i = e - 12; i < e - 6; i++) q[i] *= .6; } }; // grime and shade gather at the foot of a wall
    f([x - a, z + b], [x + a, z + b], [0, 0, 1], w); f([x + a, z - b], [x - a, z - b], [0, 0, -1], w);
    f([x + a, z + b], [x + a, z - b], [1, 0, 0], d); f([x - a, z - b], [x - a, z + b], [-1, 0, 0], d);
    if (top) this.k(top).quad(this.w(x - a, y + h, z + b), this.w(x + a, y + h, z + b), this.w(x + a, y + h, z - b), this.w(x - a, y + h, z - b), [0, 1, 0], [0, 0, w / 4, 0, w / 4, d / 4, 0, d / 4], C(topCol || col));
  }
  // flat sign panel facing local +z (cell = [u0,v0,u1,v1])
  panel(m, x, y, z, w, h, uv, col = '#ffffff', back = false) {
    const a = w / 2; this.k(m).quad(this.w(x - a, y, z), this.w(x + a, y, z), this.w(x + a, y + h, z), this.w(x - a, y + h, z), this.dir(0, 0, 1), [uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]], C(col));
    if (back) this.k(m).quad(this.w(x + a, y, z), this.w(x - a, y, z), this.w(x - a, y + h, z), this.w(x + a, y + h, z), this.dir(0, 0, -1), [uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]], C(col));
  }
  gable(x, y, z, w, h, d, col, wall, over = .5) { // ridge along x
    const a = w / 2 + over, b = d / 2 + over, k = this.k('shingle'), c = C(col), L = Math.hypot(b, h), ny = b / L, nz = h / L, e = h * over / (d / 2);
    k.quad(this.w(x - a, y - e * .6, z + b), this.w(x + a, y - e * .6, z + b), this.w(x + a, y + h, z), this.w(x - a, y + h, z), this.dir(0, ny, nz), [0, 0, w / 3, 0, w / 3, L / 3, 0, L / 3], c);
    k.quad(this.w(x + a, y - e * .6, z - b), this.w(x - a, y - e * .6, z - b), this.w(x - a, y + h, z), this.w(x + a, y + h, z), this.dir(0, ny, -nz), [0, 0, w / 3, 0, w / 3, L / 3, 0, L / 3], c);
    const s = this.k('siding'), wc = C(wall), q = w / 2, r = d / 2;
    s.tri(this.w(x + q, y, z + r), this.w(x + q, y, z - r), this.w(x + q, y + h * .97, z), this.dir(1, 0, 0), wc, [0, 0, d / 4, 0, d / 8, h / 4]); s.tri(this.w(x - q, y, z - r), this.w(x - q, y, z + r), this.w(x - q, y + h * .97, z), this.dir(-1, 0, 0), wc, [0, 0, d / 4, 0, d / 8, h / 4]);
  }
  hip(x, y, z, w, h, d, col) { const a = w / 2 + .5, b = d / 2 + .5, r = Math.max(0, a - b), k = this.k('shingle'), c = C(col), L = Math.hypot(b, h);
    const n1 = this.dir(0, b / L, h / L), n2 = this.dir(0, b / L, -h / L), A = this.w(x - r, y + h, z), B = this.w(x + r, y + h, z);
    k.quad(this.w(x - a, y, z + b), this.w(x + a, y, z + b), B, A, n1, [0, 0, w / 3, 0, w / 3, 2, 0, 2], c); k.quad(this.w(x + a, y, z - b), this.w(x - a, y, z - b), A, B, n2, [0, 0, w / 3, 0, w / 3, 2, 0, 2], c);
    k.tri(this.w(x + a, y, z + b), this.w(x + a, y, z - b), B, this.dir(.7, .7, 0), c); k.tri(this.w(x - a, y, z - b), this.w(x - a, y, z + b), A, this.dir(-.7, .7, 0), c); }
  cyl(m, x, y, z, r0, r1, h, col, n = 10, cap = true, tile) {
    const k = this.k(m), c = C(col); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), T = tile || [4, 4], u0 = i / n * 6.283 * r0 / T[0], u1 = (i + 1) / n * 6.283 * r0 / T[0], v = h / T[1];
      const p0 = this.w(x + cb * r0, y, z + sb * r0), p1 = this.w(x + ca * r0, y, z + sa * r0), p2 = this.w(x + ca * r1, y + h, z + sa * r1), p3 = this.w(x + cb * r1, y + h, z + sb * r1), nn = this.dir((ca + cb) / 2, (r0 - r1) / h * .7, (sa + sb) / 2);
      k.quad(p0, p1, p2, p3, nn, [u1, 0, u0, 0, u0, v, u1, v], c); if (cap && r1 > .02) k.tri(p3, p2, this.w(x, y + h, z), [0, 1, 0], c); } }
  dome(m, x, y, z, r, col, n = 16, rows = 6, sq = 1) { const k = this.k(m), c = C(col); for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const P = (a, b) => { const t = a / n * 6.2832, q = b / rows * 1.5708; return [Math.cos(t) * Math.cos(q), Math.sin(q), Math.sin(t) * Math.cos(q)]; }, q = [P(i + 1, j), P(i, j), P(i, j + 1), P(i + 1, j + 1)], w = v => this.w(x + v[0] * r, y + v[1] * r * sq, z + v[2] * r), nn = P(i + .5, j + .5); k.quad(w(q[0]), w(q[1]), w(q[2]), w(q[3]), this.dir(...nn), [1, 0, 0, 0, 0, 1, 1, 1], c); } }
  // paved patch that hugs the hill
  patch(x, z, w, d, col, lift = -.1, m = 'plain', n = 5) { const k = this.k(m), c = C(col), g = (i, j) => { const p = this.w(x - w / 2 + w * i / n, 0, z + d / 2 - d * j / n); p[1] = H(p[0], p[2]) + lift; return p; }; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) k.quad(g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j + 1), [0, 1, 0], [i, j, i + 1, j, i + 1, j + 1, i, j + 1], c); }
  car(x, z, ang, col) {
    const p = this.w(x, 0, z), d = this.dir(-Math.sin(ang), 0, -Math.cos(ang)), y = H(p[0], p[2]) - .1, kind = ['sedan', 'hatch', 'suv', 'sedan', 'pickup'][Math.abs(Math.round(p[0] * 7 + p[2] * 3)) % 5], b = this.k('cars'), rx = -d[2], rz = d[0], cc = C(col); // nose points along d
    for (const [P4, N4, c] of parked(kind)) { const i = b.p.length / 3, q = c ? C(c) : cc; for (let k = 0; k < 4; k++) { const v = P4[k], n = N4[k]; b.p.push(p[0] + rx * v[0] - d[0] * v[2], y + v[1], p[2] + rz * v[0] - d[2] * v[2]); b.n.push(rx * n[0] - d[0] * n[2], n[1], rz * n[0] - d[2] * n[2]); b.c.push(...q); } b.u.push(0, 0, 1, 0, 1, 1, 0, 1); b.i.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  }
}

// ---------- layout ----------
const LOTS = [], occ = new Map(), RESERVED = [];
const OC = 40;
function fits(x, z, r, roadGap, road) {
  const h = nearRoad(x, z, -1, 2); if (h && h.edge < roadGap || sideGap(x, z) < r * .8 + 1.6) return false;
  for (const q of RESERVED) if (Math.hypot(q.x - x, q.z - z) < q.r + r) return false;
  const a = Math.floor(x / OC), b = Math.floor(z / OC); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const l of occ.get(cellKey(i, j)) || []) if (Math.hypot(l.x - x, l.z - z) < (l.r + r) * .86) return false;
  return true;
}
function addLot(l) { l.id = LOTS.length; LOTS.push(l); const k = cellKey(Math.floor(l.x / OC), Math.floor(l.z / OC)); let a = occ.get(k); if (!a) occ.set(k, a = []); a.push(l); return l; }

function zoneAt(x, z) {
  const mx = x / S, my = -z / S;
  if (mx > 4.42 && mx < 4.99 && my < -.2 && my > -.47) return 'oldmarket';
  if (mx > 4.1 && mx < 4.99 && my > -.75 && my < .75) return 'downtown';
  if (mx > 2.0 && mx < 4.1 && my > -.7 && my < .7) return 'midtown';
  if (Math.abs(mx - 1.75) < .14 && my > .2 && my < .5) return 'village';
  if (Math.abs(my - 1.75) < .1 && mx > .75 && mx < 1.5) return 'village';
  if (Math.abs(mx - 3.98) < .1 && my < -2.9) return 'southo';
  if (mx > .15 && mx < .62 && my < -.8 && my > -1.4) return 'midtown';
  if (Math.abs(mx - 4.35) < .4 && Math.abs(my + 1.85) < .16) return 'village'; // Vinton
  if (mx > -3.3 && mx < 1.6 && my < -2.62 && my > -3.12 || mx > -6.7 && mx < -5.1 && Math.abs(my + 2.4 + (mx + 6) * .95) < .13) return 'industry'; // F Street, Industrial Road
  if (mx > 4.3 && mx < 5.4 && my < -2.6) return 'industry';
  return mx < 1 ? 'suburb' : 'homes';
}
// ---------- which bits of road run through each square of town ----------
const ROADCH = new Map();
for (const r of ROADS) { let run = null, rk = null; for (let i = 0; i < r.n; i++) { const mx = (r.px[i] + r.px[i + 1]) / 2, mz = (r.pz[i] + r.pz[i + 1]) / 2, k = cellKey(Math.floor(mx / CHUNK), Math.floor(mz / CHUNK)); if (k !== rk) { let l = ROADCH.get(k); if (!l) ROADCH.set(k, l = []); l.push(run = { r, a: i, b: i }); rk = k; } run.b = i + 1; } }
const runsIn = (ci, cj) => ROADCH.get(cellKey(ci, cj)) || [];
// open country: hardly a street in sight
const RURAL = new Map();
function rural(x, z) { const ci = Math.floor(x / CHUNK), cj = Math.floor(z / CHUNK), k = cellKey(ci, cj); let v = RURAL.get(k); if (v === undefined) { v = SIDE.segs(x - 420, z - 420, x + 420, z + 420).size < 46 ? 1 : 0; RURAL.set(k, v); } return v; }
const ARTERIAL = new Set(['Dodge St', 'Center St', '72nd St', 'Maple St', 'L St', '84th St', '90th St', '144th St', 'Q St', 'Ames Ave', '168th St', '120th St', '132nd St', '108th St', '156th St', 'NW Radial Hwy', '30th St', '13th St', 'Saddle Creek Rd', 'West Dodge Rd', 'West Center Rd', 'West Maple Rd', '180th St']);

// ---------- landmarks stand where they really are, nudged off the pavement if the real street runs through the model ----------
const SPOTS = {};
function reserve(x, y, r, name) {
  let X = x * S, Z = -y * S, best = null; for (const k of [1, .85, .7]) { for (let d = 0; d < 130 && !best; d += 9) for (let a = 0; a < (d ? 14 : 1); a++) { const u = x * S + Math.cos(a / 14 * 6.2832) * d, v = -y * S + Math.sin(a / 14 * 6.2832) * d, h = nearRoad(u, v, -1, 3); if (h && h.edge < r * k + 3 || wet(u, v) || RESERVED.some(q => Math.hypot(q.x - u, q.z - v) < (q.r + r) * .8)) continue; const g = sideGap(u, v); if (k > .8 && g < r * .75) continue; best = [u, v]; break; } if (best) break; }
  if (best) [X, Z] = best; SPOTS[x + ',' + y] = [X, Z]; RESERVED.push({ x: X, z: Z, r, name, moved: Math.hypot(X - x * S, Z + y * S), ok: !!best });
}
function layoutCity() { // landmark clearings; ordinary lots are laid out square by square as you get near them
  [[4.59, -.068, 24], [4.59, .075, 26], [4.36, .075, 26], [4.33, -.215, 20], [4.23, .08, 26], [4.1, .085, 26], [5.1, .4, 62], [4.77, .74, 66], [5, -.64, 32], [4.85, -2.36, 56], [4.86, -2.63, 46], [-.15, .16, 74], [.72, -.14, 56], [1.13, .17, 58], [1.23, -.13, 22], [2.66, -.31, 46], [2.34, -.32, 42], [-2.33, .46, 82], [-5.7, .03, 80], [-5.75, -1.93, 68], [6.56, 2.62, 90], [3.14, -.31, 32], [5.13, -.14, 40], [.25, -.91, 40]].forEach(a => reserve(...a)); SIDE.prune();
}
const LAID = new Set();
function layChunk(ci, cj) { // every square works itself out alone, so the city is the same whichever way you came
  const key = cellKey(ci, cj); if (LAID.has(key)) return; LAID.add(key); const x0 = ci * CHUNK, z0 = cj * CHUNK, mine = [], inn = (x, z, r) => x - r >= x0 && x + r <= x0 + CHUNK && z - r >= z0 && z + r <= z0 + CHUNK, soft = (x, z, r) => { const h = landAtXZ(x, z); return h === 2 || shore(x, z, r + 8); };
  for (const { r, a, b } of runsIn(ci, cj)) { if (r.link || r.cls === 0 || r.round) continue; for (const side of [-1, 1]) {
    const q = rng(hash2(r.id * 97 + a, side * 13 + 500)), S0 = Math.max(a * r.step, 10), S1 = Math.min(b * r.step, r.len - 8); let s = S0; const kerb = side > 0 ? r.hw : -r.lo;
    while (s < S1) {
      const p = r.at(s); if (r.ph && r.hAt(s) > .3) { s += 12; continue; } const z = zoneAt(p.x, p.z), wild = rural(p.x, p.z), strip = (r.cls < 3 || ARTERIAL.has(bare(r.name))) && !wild && z !== 'downtown' && z !== 'midtown' && z !== 'oldmarket'; let l = { zone: z, seed: q() * 1e9 | 0 }; if (wild && q() < .9) { s += 24; continue; }
      if (z === 'downtown') Object.assign(l, { type: q() < .5 ? 'office' : 'brickblk', w: 20 + q() * 16, d: 20 + q() * 10, h: 12 + q() * q() * 62, set: 3.4 });
      else if (z === 'oldmarket') Object.assign(l, { type: 'brickblk', w: 14 + q() * 12, d: 18, h: 11 + q() * 9, set: 3.2, shop: 1 });
      else if (z === 'midtown') Object.assign(l, q() < .7 ? { type: 'brickblk', w: 15 + q() * 14, d: 16, h: 7.5 + q() * 14, set: 4, shop: q() < .7 } : { type: 'office', w: 24, d: 18, h: 14 + q() * 18, set: 6 });
      else if (z === 'village' || z === 'southo') Object.assign(l, { type: 'brickblk', w: 11 + q() * 9, d: 15, h: 5 + (q() < .45 ? 3.5 : 0), set: 3.1, shop: 1 });
      else if (z === 'industry') Object.assign(l, { type: 'shed', w: 26 + q() * 14, d: 22, h: 7 + q() * 3, set: 12 });
      else if (strip && q() < .62) { const k = q(); Object.assign(l, k < .55 ? { type: 'strip', w: 24 + q() * 18, d: 14, h: 5.2, set: 24, lot: 1 } : k < .72 ? { type: 'gas', w: 26, d: 24, h: 4, set: 11, lot: 1 } : k < .86 ? { type: 'bigbox', w: 40, d: 28, h: 9, set: 34, lot: 1 } : { type: 'office', w: 24, d: 18, h: 11 + q() * 14, set: 20, lot: 1 }); }
      else if (q() < .1 && !wild) Object.assign(l, { type: 'apart', w: 26, d: 14, h: 9.6, set: 13 });
      else if (q() < .025) Object.assign(l, { type: 'church', w: 12, d: 22, h: 8, set: 14 });
      else Object.assign(l, { type: 'house', w: 9 + q() * 4, d: 8 + q() * 2.5, h: q() < .5 ? 3.1 : 5.7, set: 9.5 + q() * 4 });
      const c = r.at(s + l.w / 2, side * (kerb + l.set + l.d / 2)), rad = Math.hypot(l.w, l.d) / 2; if (REAL.in(c.x, c.z)) { s += 12; continue; }
      const gap = l.type === 'house' ? 7 : l.set - .4, r2 = l.set < 6 ? Math.max(l.w, l.d) * .52 : Math.max(rad * .9 + (l.lot ? 3 : 0), l.lot ? l.w * .6 : 0), ok = inn(c.x, c.z, r2 * .86) && !soft(c.x, c.z, rad) && (l.set < 6 ? fits(c.x, c.z, Math.min(l.w, l.d) * .55 + Math.abs(l.w - l.d) * .3, Math.min(l.w, l.d) / 2 + 2.4) : fits(c.x, c.z, rad * .86, l.d / 2 + Math.min(gap, 7)));
      if (ok) {
        l.x = c.x; l.z = c.z; l.r = r2; l.fx = side * c.tz; l.fz = -side * c.tx;
        // corner clearance against cross streets
        let bad = false; for (const [a, b] of [[-.5, .5], [.5, .5], [-.5, -.5], [.5, -.5]]) { const h = nearRoad(l.x + l.fz * l.w * a + l.fx * l.d * b, l.z - l.fx * l.w * a + l.fz * l.d * b); if (h && h.edge < 2.7 || sideGap(l.x + l.fz * l.w * a + l.fx * l.d * b, l.z - l.fx * l.w * a + l.fz * l.d * b) < 1.6) bad = true; }
        if (l.lot) for (const a of [-.45, 0, .45]) if (sideGap(l.x + l.fz * l.w * a + l.fx * (l.d / 2 + l.set * .55), l.z - l.fx * l.w * a + l.fz * (l.d / 2 + l.set * .55)) < 1) bad = true;
        // the yard in front, with its parking, cars and tall sign, may not lie across another road (the far half of a divided street, say)
        if (!bad) yard: for (let f = l.d / 2 + 1; ; f += 5) { const g = Math.min(f, l.d / 2 + l.set - 1); for (let a = -.5; a <= .56; a += .175) { const u = l.x + l.fz * l.w * a + l.fx * g, v = l.z - l.fx * l.w * a + l.fz * g, h = nearRoad(u, v); if (h && h.edge < .5 || l.lot && sideGap(u, v) < .8) { bad = true; break yard; } } if (g < f) break; }
        if (!bad) { mine.push(addLot(l)); s += l.w + (l.set < 6 ? (q() < .15 ? 7 : .3) : l.type === 'house' ? 3 + q() * 3 : 6 + q() * 5); continue; }
      }
      s += 6;
    }
    // a second row of houses, so side yards don't look onto nothing
    const q2 = rng(hash2(r.id * 31 + a, side * 7 + 90)); for (let s = Math.max(S0, 20); s < S1; s += 17 + q2() * 6) { const back = 52 + q2() * 8, c = r.at(s, side * (kerb + back)), z = zoneAt(c.x, c.z), sd = q2(), w = 9 + q2() * 3, h = q2() < .5 ? 3.1 : 5.7, fl = q2() < .5 ? 1 : -1; if (REAL.in(c.x, c.z) || z === 'downtown' || z === 'oldmarket' || z === 'industry' || rural(c.x, c.z) || !inn(c.x, c.z, 6.5) || soft(c.x, c.z, 8)) continue; if (sideGap(c.x, c.z) > 60 && fits(c.x, c.z, 7.5, 12)) mine.push(addLot({ type: 'house', zone: z, seed: sd * 1e9 | 0, w, d: 9, h, x: c.x, z: c.z, r: 7.5, fx: side * c.tz * fl, fz: -side * c.tx * fl })); }
  } }
  chunkLots.set(key, mine); for (const l of mine) if (l.type === 'gas') solid(l.x - l.fx * 7, l.z - l.fz * 7, l.fx, l.fz, 16, 8); else solid(l.x, l.z, l.fx, l.fz, l.w, l.d);
}

// ---------- solid things ----------
const SOLID = new Map();
function solid(x, z, fx, fz, w, d, h = 9) {
  const o = { x, z, fx, fz, hx: w / 2, hz: d / 2, h, top: w > 7 || d > 14 ? 1e4 : H(x, z) + 4 /* a digger under a bridge is not in the way up on it */ }, R = Math.hypot(w, d) / 2 + 1; for (let i = Math.floor((x - R) / 32); i <= Math.floor((x + R) / 32); i++) for (let j = Math.floor((z - R) / 32); j <= Math.floor((z + R) / 32); j++) { const k = cellKey(i, j); let a = SOLID.get(k); if (!a) SOLID.set(k, a = []); a.push(o); } return o;
}
function unsolid(o) { for (const a of SOLID.values()) { const i = a.indexOf(o); if (i >= 0) a.splice(i, 1); } }
// push a circle out of anything solid; returns hit normal
const _hit = { nx: 0, nz: 0, dep: 0 };
function hitSolid(x, z, r, y = 0) {
  const l = SOLID.get(cellKey(Math.floor(x / 32), Math.floor(z / 32))); if (!l) return null; let best = null;
  for (const o of l) { if (o.top < y) continue; const dx = x - o.x, dz = z - o.z, lx = dx * o.fz - dz * o.fx, lz = dx * o.fx + dz * o.fz, cx = clamp(lx, -o.hx, o.hx), cz = clamp(lz, -o.hz, o.hz); let ex = lx - cx, ez = lz - cz, d = Math.hypot(ex, ez), dep;
    if (d >= r) continue; if (d < 1e-4) { const px = o.hx - Math.abs(lx), pz = o.hz - Math.abs(lz); if (px < pz) { ex = Math.sign(lx) || 1; ez = 0; dep = px + r; } else { ex = 0; ez = Math.sign(lz) || 1; dep = pz + r; } } else { ex /= d; ez /= d; dep = r - d; }
    if (!best || dep > best.dep) { best = _hit; best.dep = dep; best.nx = ex * o.fz + ez * o.fx; best.nz = -ex * o.fx + ez * o.fz; } }
  return best;
}

// ---------- one lot into geometry ----------
const HOUSE = ['#e8e2d2', '#c9d3d6', '#d9c7a5', '#a9b7a4', '#f1efe8', '#b98d6e', '#8fa3b3', '#d8b9a0', '#cfcabd', '#9c5f4c', '#e6d9a8', '#7f8b86'], ROOF = ['#5b524c', '#6d5a4e', '#4a4d52', '#7a6a5c', '#5a4038'], BRICK = ['#9c5341', '#8a4636', '#b0654d', '#7d4a3c', '#c08a68', '#a3705a'], OFFC = ['#d5cdbd', '#b9b2a6', '#c9bda6', '#9b948a', '#e3ddd0'], CARS = ['#b32b25', '#2c4f82', '#e9e9e6', '#9da3a8', '#26282b', '#5a6b4a', '#c7a35a', '#7c1f24'];
function buildLot(B, l) {
  const r = rng(l.seed), y = H(l.x, l.z) - .1; B.frame(l.x, y, l.z, l.fx, l.fz); const { w, d, h } = l, F = d / 2;
  const sign = (x, yy, z, sw, sh) => { const i = Math.floor(r() * SHOPS.length), u = i % 4 / 4, v = 1 - ((i >> 2) + 1) / 8; B.panel('signs', x, yy, z, sw, sh, [u, v, u + .25, v + .125]); };
  if (l.type === 'house') {
    const c = pick(r, HOUSE), rc = pick(r, ROOF), br = r() < .22; B.box(br ? 'brick' : 'siding', 0, -2, 0, w, h + 2, d, br ? pick(r, BRICK) : c, br ? [40, 40] : [2, 4], null);
    if (r() < .65) B.gable(0, h, 0, w, 2.4 + r() * 1.4, d, rc, br ? '#cbb9a4' : c); else B.hip(0, h, 0, w, 2.3, d, rc);
    const win = (x, yy, ww = 1.1, wh = 1.35) => { B.panel('plain', x, yy - .1, F + .03, ww + .28, wh + .22, [0, 0, 1, 1], '#f4f2ec'); B.panel('win', x, yy, F + .05, ww, wh, [0, 0, 1, 1], '#ffffff'); };
    const fl = h > 4 ? 2 : 1; for (let k = 0; k < fl; k++) { win(-w * .3, .95 + k * 2.75, 1.7); win(w * .32, .95 + k * 2.75); if (k) win(0, .95 + k * 2.75, .9); }
    B.panel('plain', w * .02, .1, F + .04, 1.15, 2.2, [0, 0, 1, 1], pick(r, ['#8c2f26', '#2d4b63', '#33513c', '#6b4a2f', '#e9e4d6']));
    if (r() < .6) { B.box('plain', 0, -1, F + 1, w * .62, 1.15, 2, '#a9a294'); for (const s of [-1, 1]) B.box('plain', s * w * .28, .15, F + 1.8, .16, 2.4, .16, '#f2efe8'); B.box('shingle', 0, 2.5, F + 1, w * .66, .18, 2.4, rc); }
    B.box('brick', w * .3, h, -d * .15, .9, 3.4, .9, '#8a4a3a', [30, 30]);
    if (l.set) { B.patch(w * .5 + .4, F + l.set / 2 + .8, 2.8, l.set, '#b3aea2', -.18, 'plain', 3); if (r() < .7) B.car(w * .5 + .4, F + 3.6, r() < .5 ? 0 : 3.14, pick(r, CARS)); }
  } else if (l.type === 'brickblk') {
    const c = pick(r, BRICK), g = l.shop || r() < .5 ? 4 : 0; if (g) { B.box('shop', 0, -.4, 0, w, 4.4, d, pick(r, ['#c9b9a2', '#8f8779', '#6f5a4a', '#a59c8c']), [16, 4.4], null); if (h > g + 1) B.box('brick', 0, g, 0, w, h - g, d, c, [14, 14], 'plain', '#5c5852'); else B.box('plain', 0, g, 0, w, .8, d, c); } else B.box('brick', 0, -1, 0, w, h + 1, d, c, [14, 14], 'plain', '#5c5852');
    B.box('plain', 0, h - .1, 0, w + .5, .7, d + .5, pick(r, ['#d8cfbc', '#6d3a2e', '#4f4a44']), 0, 'plain', '#5c5852');
    if (g) { if (r() < .75) sign(0, 4.1, F + .3, Math.min(w * .7, 9), 1.5); if (r() < .6) { const a = pick(r, ['#8c2f26', '#1f4a3a', '#24406b', '#c98a2b']); B.k('plain').quad(B.w(-w * .45, 3, F + 1.7), B.w(w * .45, 3, F + 1.7), B.w(w * .45, 3.8, F), B.w(-w * .45, 3.8, F), B.dir(0, .8, .6), [0, 0, 1, 0, 1, 1, 0, 1], C(a)); } }
    if (h > 14 && r() < .5) { const x = w * .2; for (const s of [-1, 1]) for (const t of [-1, 1]) B.box('plain', x + s, h, t, .16, 3, .16, '#3c3a38'); B.cyl('plain', x, h + 3, 0, 1.7, 1.7, 3, '#7a5a42', 10, false); B.cyl('plain', x, h + 6, 0, 1.9, .05, 1.2, '#4a4643', 10, false); } else B.box('plain', -w * .2, h, -d * .1, 2.6, 1.4, 2, '#8d8a84');
  } else if (l.type === 'office') {
    const g = r() < .5; B.box(g ? 'glass' : 'office', 0, -2, 0, w, h + 2, d, g ? '#ffffff' : pick(r, OFFC), [15, 14], 'plain', '#6b6862'); B.box('plain', 0, h, 0, w * .5, 2.4, d * .5, '#8a867e'); B.box('plain', 0, 3, F + 1, 5.4, .35, 2.2, '#a9a59b'); B.panel('win', 0, 0, F + .06, 4.4, 3, [0, 0, 1, 1]);
    if (h > 34) B.box(g ? 'glass' : 'office', 0, h, 0, w * .7, 9, d * .7, g ? '#ffffff' : '#c9bda6', [15, 14], 'plain', '#6b6862');
  } else if (l.type === 'strip' || l.type === 'bigbox') {
    const big = l.type === 'bigbox', c = pick(r, big ? ['#d6cdbb', '#c4b59c', '#b9b3a8'] : ['#c9ad86', '#b88d6d', '#d3cbbb', '#9d8069']); B.box(big ? 'plain' : 'shop', 0, -1, 0, w, big ? h + 1 : 4.6, d, c, [16, 4.6], null); B.box('plain', 0, big ? h : 3.6, 0, w + .6, 1.4, d + .6, big ? pick(r, ['#8c2f26', '#24406b', '#3a5a40']) : pick(r, ['#8c2f26', '#6d5a4e', '#3f5f78', '#d9d2c2']), 0, 'plain', '#7c7871');
    if (big) { B.box('shop', 0, -.4, F + .4, w * .5, 4.4, 1, '#cfd3d4', [16, 4.4]); sign(0, 5, F + .1, 14, 3.5); } else for (let i = 0, n = Math.floor(w / 9); i < n; i++) sign((i + .5) / n * w - w / 2, 3.75, F + .34, 6.4, 1.15);
    B.patch(0, F + (l.set - 3) / 2 + .5, w * 1.02, l.set - 4, '#5d5c5a'); const n = Math.floor(w / 2.9); for (let i = 0; i < n; i++) { const x = (i + .5) / n * w - w / 2; B.patch(x - 1.4, F + 7, .12, 5, '#d8d5ca', -.06, 'plain', 1); if (r() < .5) B.car(x, F + 7, r() < .5 ? 0 : 3.14, pick(r, CARS)); if (big && r() < .4) B.car(x, F + 18, 0, pick(r, CARS)); }
    B.box('plain', w * .42, 0, F + l.set - 5, .35, 7, .35, '#55524d'); sign(w * .42, 5.4, F + l.set - 4.8, 5.6, 1.9); { const o = B.f; B.f = [-o[0], -o[1]]; B.r = [B.f[1], -B.f[0]]; sign(-w * .42, 5.4, -(F + l.set - 5.2), 5.6, 1.9); B.f = o; B.r = [o[1], -o[0]]; }
  } else if (l.type === 'gas') {
    B.box('shop', 0, -1, -7, 16, 5, 8, '#dcd6c8', [16, 5], null); B.box('plain', 0, 3.8, -7, 16.5, 1, 8.5, '#b3261e'); B.patch(0, 6, w, 24, '#6c6a66'); for (const s of [-6, 6]) B.box('plain', s, 0, 7, .4, 4.6, .4, '#e6e4dd'); B.box('plain', 0, 4.6, 7, 17, 1, 8, '#f2efe6', 0, 'plain'); B.box('plain', 0, 4.8, 7, 17.1, .5, 8.1, '#d3451e'); for (const s of [-4, 0, 4]) B.box('plain', s, 0, 7, .8, 1.7, .6, '#c9cdd0'); B.car(-4, 9.6, 1.57, pick(r, CARS)); B.box('plain', 11, 0, 14, .4, 7, .4, '#55524d'); sign(11, 5, 14.3, 5, 2);
  } else if (l.type === 'apart') {
    B.box('brick', 0, -2, 0, w, h + 2, d, pick(r, BRICK), [14, 13.2], null); B.hip(0, h, 0, w, 2.6, d, pick(r, ROOF)); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) B.box('plain', s * w * .25, k * 3.1 - .1, F + .7, 3.4, 1, 1.4, '#e2dccd');
  } else if (l.type === 'church') {
    B.box('brick', 0, -2, 0, w, h + 2, d, '#b08a68', [40, 40], null); { const f = B.f; const L = h; B.frame(l.x, y, l.z, l.fz, -l.fx); B.gable(0, L, 0, d, 5, w, '#4a4d52', '#b08a68'); B.frame(l.x, y, l.z, f[0], f[1]); } B.box('brick', 0, 0, F, 4, h + 7, 4, '#a87f5e', [40, 40], null); B.cyl('plain', 0, h + 7, F, 2.7, .05, 9, '#4b5a58', 4, false); B.box('plain', 0, h + 15.6, F, .16, 2.2, .16, '#e8d28a'); B.box('plain', 0, h + 16.7, F, 1.1, .16, .16, '#e8d28a'); B.panel('plain', 0, 0, F + 2.05, 1.8, 3, [0, 0, 1, 1], '#6b2f26');
  } else if (l.type === 'shed') { B.box('siding', 0, -2, 0, w, h + 2, d, pick(r, ['#9aa3a6', '#b0a48c', '#7d8a90', '#a86b4a']), [3, 200], null); B.gable(0, h, 0, w, 2, d, '#8b8f92', '#9aa3a6'); for (const s of [-.3, 0, .3]) B.panel('plain', s * w, 0, F + .05, 4, 4.6, [0, 0, 1, 1], '#d9d6cc'); }
}

// ---------- landmarks ----------
const LANDMARKS = new THREE.Group();
function at(B, x, y, fx = 0, fz = 1) { const [X, Z] = SPOTS[x + ',' + y] || [x * S, -y * S]; B.frame(X, H(X, Z), Z, fx, fz); return [X, Z]; }
function buildLandmarks() {
  const T = new Builder(), sd = (p, w, d) => solid(p[0], p[1], 0, 1, w, d); let p;
  // Tallest downtown tower: 44 floors of glass, the new tallest
  p = at(T, 4.59, -.068); T.box('glass', 0, -4, 0, 34, 14, 30, '#dfeaf0', [16, 16]); T.box('glass', 0, 10, 0, 26, 108, 22, '#d8ecf6', [16, 16], null); T.box('glass', 2, 118, 0, 22, 26, 22, '#d8ecf6', [16, 16], null); T.box('glass', 5, 144, 0, 16, 16, 22, '#e6f4fa', [16, 16], 'plain', '#cfd8dc'); T.box('plain', 13.2, 8, 0, .8, 154, 1.2, '#f4f7f8'); T.box('plain', -13.2, 8, 0, .8, 110, 1.2, '#f4f7f8'); sd(p, 34, 30);
  // Second tower: pale granite, stepped crown
  p = at(T, 4.36, .075); T.box('office', 0, -4, 0, 36, 18, 34, '#e2d5bf', [16, 16]); T.box('office', 0, 14, 0, 25, 96, 25, '#e6dac6', [12, 14], null); T.box('glass', 0, 14, 0, 10, 112, 25.8, '#cfe0ea', [12, 14], null); T.box('office', 0, 110, 0, 19, 24, 19, '#e6dac6', [12, 14], null); T.box('office', 0, 134, 0, 12, 12, 12, '#efe5d4', [12, 14]); T.cyl('plain', 0, 146, 0, .5, .1, 10, '#dddddd', 6); sd(p, 36, 34);
  // Third tower: dark slab with white fins and a lit cap
  p = at(T, 4.33, -.215); T.box('office', 0, -4, 0, 28, 10, 24, '#8d857a', [16, 16]); T.box('glass', 0, 6, 0, 21, 100, 17, '#5a646c', [14, 14], null); for (let i = 0; i <= 7; i++) for (const s of [-1, 1]) T.box('plain', -10.5 + i * 3, 6, s * 8.7, .7, 100, .5, '#e9e4d8', 0, null); for (let i = 0; i <= 5; i++) for (const s of [-1, 1]) T.box('plain', s * 10.7, 6, -8.5 + i * 3.4, .5, 100, .7, '#e9e4d8', 0, null); T.box('plain', 0, 106, 0, 22, 9, 18, '#efeade'); T.box('glow', 0, 108, 0, 22.2, 4, 18.2, '#ff5a3c', 0, null); sd(p, 28, 24);
  // Green block: green glass drum-fronted block
  p = at(T, 4.59, .075); T.box('glass', 0, -4, 0, 42, 66, 26, '#bfe3d8', [16, 14], 'plain', '#8fa59f'); T.cyl('glass', 0, -4, 13, 11, 11, 68, '#cdeee4', 14, true, [16, 14]); sd(p, 42, 34);
  // Joslyn: pink marble temple; Central High on the hill
  p = at(T, 4.1, .085); T.box('plain', 0, -3, 0, 40, 15, 28, '#e3bfae'); T.box('plain', 0, 12, 0, 34, 2, 24, '#d9b2a0'); for (let i = 0; i < 6; i++) T.box('plain', -7.5 + i * 3, 1, 14.4, 1.1, 9, 1, '#f0d2c3'); T.box('plain', 0, 0, 14.1, 15, 10, .2, '#5c4138'); T.box('plain', 0, -2, 18, 20, 2.4, 7, '#d9b2a0'); sd(p, 40, 30);
  p = at(T, 4.23, .08); T.box('office', 0, -3, 0, 40, 20, 30, '#ddd5c4', [16, 16]); for (let i = 0; i < 8; i++) T.cyl('plain', -9 + i * 2.6, 3, 15.8, .6, .5, 12, '#efe9dc', 8); T.box('plain', 0, 15, 15.4, 24, 1.8, 3, '#efe9dc'); T.dome('plain', 0, 17, 0, 6, '#8fa8a0', 12, 5); sd(p, 40, 33);
  // arena
  p = at(T, 5.1, .4); T.cyl('glass', 0, -2, 0, 46, 48, 17, '#cfe0e8', 28, false, [16, 16]); T.cyl('plain', 0, 15, 0, 50, 38, 6, '#d6dadb', 28); T.cyl('plain', 0, 21, 0, 38, 10, 4, '#e4e7e8', 28); sd(p, 80, 80);
  // ballpark: a bowl of seats, brick arcade, light towers
  p = at(T, 4.77, .74); for (let i = 0; i < 20; i++) { const a = 1.1 + i / 20 * 4.4, c = Math.cos(a), s = Math.sin(a), R = 52; T.frame(p[0] + c * R, H(...p), p[1] + s * R, c, s); T.box('brick', 0, -2, 4, 13, 10, 5, '#a8604a', [14, 12]); for (let k = 0; k < 4; k++) T.box('plain', 0, -1, -1 - k * 3.4, 12 - k, 9 - k * 2.2, 3.4, k % 2 ? '#2a4d7c' : '#355f95'); if (i % 5 === 2) { T.box('plain', 0, 0, 8, .8, 26, .8, '#d9dcdd'); T.box('glow', 0, 24, 7.4, 9, 4.5, .7, '#fff6da', 0); } } T.frame(p[0], H(...p), p[1], 0, 1); T.cyl('plain', 0, .1, 0, 38, 38, .15, '#4d8b3f', 24); T.cyl('plain', 6, .2, 8, 13, 13, .12, '#b0764a', 16); sd(p, 96, 96);
  // Union Station (the Durham): cream art deco
  p = at(T, 5, -.64, -1, 0); T.box('plain', 0, -3, 0, 44, 17, 24, '#ece3cc'); T.box('plain', 0, 14, 0, 26, 6, 20, '#ece3cc'); T.box('plain', 0, 20, 0, 18, 1.4, 16, '#d8ccb0'); for (let i = 0; i < 7; i++) T.box('win', -18 + i * 6, 2, 12.05, 2.3, 9, .2, '#ffffff', 0, null); T.box('plain', 0, 0, 12.6, 7, 11, 1.4, '#d8ccb0'); T.box('win', 0, 0, 13.3, 4.4, 9, .2, '#ffffff', 0, null); solid(p[0], p[1], -1, 0, 44, 26);
  // the Zoo: desert dome, jungle hall
  p = at(T, 4.85, -2.36); T.dome('dome', 0, -1, 0, 36, '#d3e6ea', 22, 9, .74); T.cyl('plain', 0, -2, 0, 37, 37, 3, '#b59a72', 22); sd(p, 60, 60); p = at(T, 4.86, -2.63); T.box('plain', 0, -2, 0, 50, 9, 26, '#a88c66'); T.cyl('dome', 0, 6, 0, 13, 9, 9, '#cfe2d8', 14); T.box('plain', 0, 0, 16, 16, 7, 6, '#7c5b3c'); sd(p, 50, 34);
  // Crossroads: still being built
  p = at(T, -.15, .16); T.patch(0, 0, 120, 110, '#b39a78', .05, 'floor', 8); for (const [bx, bz, n] of [[-18, 18, 4], [24, -14, 6]]) { for (let k = 0; k < n; k++) { for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) T.box('plain', bx + a * 11, k * 4 - 1, bz + b * 9, .5, 5, .5, '#8c3b2a', 0, null); if (k < n - 1) T.box('plain', bx, k * 4 + 3.6, bz, 23, .4, 19, '#a9a59b'); else for (const b of [-1, 0, 1]) T.box('plain', bx, k * 4 + 3.6, bz + b * 9, 23, .4, .4, '#8c3b2a'); } } crane(T, 4, 6, 46, .5); crane(T, -34, -26, 36, 2.4); for (let i = 0; i < 5; i++) T.cyl('plain', -46 + i * 9, 0, 44, 5, .4, 3.4, '#9c8058', 9); sd(p, 60, 56);
  // UNO: brick campus and the bell tower
  p = at(T, .72, -.14); T.box('brick', -30, -3, 6, 34, 15, 18, '#a35c45', [14, 14]); T.box('brick', 28, -3, 2, 36, 12, 20, '#b0654d', [14, 14]); T.box('office', 0, -3, -24, 40, 16, 14, '#d5cdbd', [15, 14]); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) T.box('plain', a * 2, -1, 14 + b * 2, 1.1, 34, 1.1, '#ece4d3'); for (const k of [9, 18, 26, 33]) T.box('plain', 0, k, 14, 5.4, .7, 5.4, '#ece4d3'); T.box('plain', 0, 27, 14, 2.2, 3, 2.2, '#4c4a45'); solid(p[0], p[1] + 14, 0, 1, 6, 6); solid(p[0] - 30, p[1] + 6, 0, 1, 34, 18); solid(p[0] + 28, p[1] + 2, 0, 1, 36, 20);
  // Memorial Park colonnade on its lawn
  p = at(T, 1.13, .17); T.patch(0, 26, 6, 66, '#c9c3b4', .02, 'plain', 6); for (let i = 0; i < 15; i++) { const a = -1.15 + i * .164 + Math.PI, x = Math.sin(a) * 24, z = Math.cos(a) * 24 + 8; T.cyl('plain', x, -1, z, .8, .7, 9.5, '#f2efe6', 8); T.box('plain', x, 8.4, z, 4.6, 1.5, 2.2, '#f2efe6'); } T.box('plain', 0, 0, -8, 5, 4, 1.6, '#e3ddd0'); T.cyl('plain', 0, 0, 30, .16, .1, 18, '#d8dadb', 6); T.box('plain', 1.9, 15, 30, 3.6, 2.2, .08, '#a92b2b'); T.box('plain', .9, 16.1, 30, 1.6, 1.1, .1, '#27406e');
  p = at(T, 1.23, -.13); T.cyl('plain', 0, -.6, 6, 16, 16, .7, '#5b8aa0', 18);
  // Med Center
  p = at(T, 2.66, -.31, -1, 0); T.box('office', 0, -4, 0, 46, 42, 22, '#d9d3c7', [16, 14]); T.box('glass', -14, 0, 10, 14, 48, 10, '#ffffff', [16, 14]); T.box('glow', 10, 32, 11.3, 6, 1.8, .4, '#e0342b'); T.box('glow', 10, 30, 11.3, 1.8, 6, .4, '#e0342b'); sd(p, 28, 48); p = at(T, 2.34, -.32, 1, 0); T.cyl('glass', 0, -4, 0, 17, 17, 46, '#ffffff', 18, true, [16, 14]); T.box('glass', 0, -4, -16, 40, 30, 14, '#ffffff', [16, 14]); sd(p, 36, 40);
  // office campus in midtown
  p = at(T, 3.14, -.31); T.box('office', 0, -4, 0, 40, 60, 20, '#e4e0d6', [15, 14]); T.dome('dome', 26, 0, 14, 9, '#d3e6ea', 12, 5); sd(p, 40, 20);
  // Westroads and Oakview: beige boxes, sea of parking
  for (const [x, y, w] of [[-2.33, .46, 110], [-5.75, -1.93, 92]]) { p = at(T, x, y, 0, y > 0 ? 1 : 1); T.box('plain', 0, -2, 0, w, 12, 44, '#d2c6b0', 0, 'plain', '#8b867c'); T.box('plain', -w * .3, -2, 4, 26, 17, 46, '#bfae92'); T.box('plain', w * .32, -2, 4, 24, 16, 46, '#c9bda6'); T.box('glass', 0, -2, 23, 18, 13, 8, '#ffffff', [16, 14]); const dz = y > 0 ? 50 : 48; T.patch(0, dz, w, 42, '#5d5c5a', -.05, 'plain', 8); const r = rng(w); for (let i = 0; i < 70; i++) T.car((i % 18 - 8.5) * w / 19, dz - 14 + Math.floor(i / 18) * 9, r() < .5 ? 0 : 3.14, pick(r, CARS)); sd(p, w, 48); }
  // Boys Town: spire and a cornfield
  p = at(T, -5.7, .03); T.box('brick', 0, -3, 0, 16, 15, 36, '#b88e6b', [40, 40], null); { const o = T.o.slice(); T.frame(o[0], o[1], o[2], 1, 0); T.gable(0, 12, 0, 36, 9, 16, '#5b6b68', '#b88e6b'); T.frame(o[0], o[1], o[2], 0, 1); } T.box('brick', 0, 0, -20, 8, 28, 8, '#b88e6b', [40, 40]); T.cyl('plain', 0, 28, -20, 4.6, .05, 15, '#5b7d74', 6, false); for (let i = 0; i < 14; i++) T.box('plain', -64 + i * 3.2, -1, 0, 1, 3, 70, i % 2 ? '#c2a14d' : '#b2923f'); sd(p, 16, 46);
  // riverfront fountain
  p = at(T, 5.13, -.14); T.cyl('plain', 0, -.5, 0, 34, 34, .7, '#4f86a0', 22); T.cyl('plain', 0, 0, 0, 1.4, .2, 26, '#eef7fb', 6); T.cyl('plain', 0, 0, 0, 4, .3, 12, '#dcecf3', 8); sd(p, 60, 60);
  // Eppley: terminal, tower, jets
  p = at(T, 6.56, 2.62, -1, 0); T.box('glass', 0, -1, 0, 120, 10, 20, '#ffffff', [16, 14]); T.box('plain', 0, 9, 2, 126, 1.6, 28, '#e6e8e8'); T.cyl('plain', 46, 0, -26, 3, 2.4, 34, '#dcd8cc', 10); T.cyl('glass', 46, 34, -26, 5, 6.5, 6, '#ffffff', 10); for (const x of [-40, 0, 34]) { T.box('plain', x, 1.6, -30, 3.6, 3.8, 30, '#f2f4f5'); T.box('plain', x, 2, -29, 30, .5, 5, '#c9cfd3'); T.box('plain', x, 5, -43, .5, 7, 5, '#a92b2b'); } solid(p[0], p[1], -1, 0, 126, 24);
  // Aksarben: the old keystone arch
  p = at(T, .25, -.91); T.box('brick', 0, -3, 0, 40, 18, 22, '#a3705a', [14, 14]); T.box('glass', 0, 0, 11, 14, 17, 2, '#ffffff', [16, 14]); sd(p, 40, 24);
  // Bob Kerrey bridge
  { const y0 = 7, X0 = 5.135 * S, Z0 = -.33 * S; const P = i => [X0 + i * 9, y0 + Math.sin(i / 30 * 3.14) * 5, Z0 + Math.sin(i / 30 * 6.28) * 26]; for (let i = 0; i < 30; i++) { const a = P(i), b = P(i + 1), l = Math.hypot(b[0] - a[0], b[2] - a[2]); T.frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, (b[0] - a[0]) / l, (b[2] - a[2]) / l); T.box('plain', 0, 0, 0, 5, .7, l + .4, '#dfe3e3'); for (const s of [-1, 1]) T.box('plain', s * 2.4, .7, 0, .1, 1.1, l + .4, '#aeb8bc'); } for (const i of [8, 22]) { const a = P(i); T.frame(a[0], 0, a[2], 1, 0); T.cyl('plain', 0, -8, 0, 1.6, .5, 72, '#eef1f1', 8); for (let k = 1; k < 8; k++) for (const s of [-1, 1]) { const b = P(clamp(i + s * k, 0, 30)), top = [a[0], 22 + k * 5, a[2]], n = 6; T.k('line').quad(top, [top[0], top[1] + .22, top[2]], [b[0], b[1] + .22, b[2]], b, [0, 0, 1], [0, 0, 1, 0, 1, 1, 0, 1], C('#f6f8f8')); } } }
  for (const m in T.b) { const g = T.b[m].geo(); const me = new THREE.Mesh(g, MATS['far_' + m] || MATS[m]); me.castShadow = m !== 'line'; me.receiveShadow = true; LANDMARKS.add(me); }
}
function crane(T, x, z, h, a) { T.box('plain', x, 0, z, 1.6, h, 1.6, '#e8a51c', 0, null); const o = T.w(x, h, z), f = T.f, r = T.r, oo = T.o; T.frame(o[0], o[1], o[2], Math.sin(a), Math.cos(a)); T.box('plain', 0, 0, 14, 1.3, 1.5, 46, '#e8a51c'); T.box('plain', 0, -1, -8, 3, 3, 4, '#77746d'); T.box('plain', 0, 1.5, 0, .5, 6, .5, '#e8a51c'); T.box('plain', 0, -14, 28, .12, 14, .12, '#333333', 0, null); T.box('plain', 0, -15.5, 28, 3, 1.5, 1.5, '#a9a59b'); T.o = oo; T.f = f; T.r = r; }

// ---------- materials ----------
function buildMaterials() {
  const L = o => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  MATS.plain = L({}); MATS.siding = L({ map: TEX.siding }); MATS.shingle = L({ map: TEX.shingle }); MATS.line = L({ side: THREE.DoubleSide });
  for (const k of ['brick', 'office', 'glass', 'shop']) MATS[k] = L({ map: TEX[k], emissiveMap: TEX[k + 'N'], emissive: 0xffffff, emissiveIntensity: 0 });
  MATS.glass = new THREE.MeshStandardMaterial({ vertexColors: true, map: TEX.glass, emissiveMap: TEX.glassN, emissive: 0xffffff, emissiveIntensity: 0, roughness: .16, metalness: .55, envMapIntensity: 1 });
  MATS.cars = MATS.far_cars = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .25, envMapIntensity: .7 }); MATS.dome = new THREE.MeshStandardMaterial({ vertexColors: true, map: TEX.glass, roughness: .2, metalness: .3, emissive: 0xffc27a, emissiveIntensity: 0 });
  MATS.win = new THREE.MeshStandardMaterial({ color: 0x47586a, roughness: .15, metalness: .4, emissive: 0xffc977, emissiveIntensity: 0 });
  MATS.signs = L({ map: TEX.signs, emissiveMap: TEX.signs, emissive: 0xffffff, emissiveIntensity: .12 }); MATS.boards = L({ map: TEX.boards, emissiveMap: TEX.boards, emissive: 0xffffff, emissiveIntensity: .1 });
  MATS.names = new THREE.MeshLambertMaterial({ map: TEX.names, emissiveMap: TEX.names, emissive: 0xffffff, emissiveIntensity: .25 });
  MATS.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  workMats(); MATS.floor = L({ map: TEX.conc }); MATS.brick.color.setScalar(1.45); MATS.brick.normalMap = TEX.brickNrm; MATS.brick.normalScale = new THREE.Vector2(.8, .8);
  // ground: vertex colour carries [tint, pavement, snow]
  MATS.ground = new THREE.MeshLambertMaterial({ vertexColors: true, map: TEX.grass }); MATS.ground.onBeforeCompile = s => { s.uniforms.uConc = { value: TEX.conc }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uConc;').replace('#include <map_fragment>', 'vec3 g1=texture2D(map,vMapUv).rgb,g2=texture2D(map,vMapUv.yx*.137+.3).rgb,cc=texture2D(uConc,vMapUv*.8).rgb;float lm=dot(g2,vec3(.3,.6,.1))/.115;vec3 gr=g1*mix(1.,lm,.26)*vColor.r*1.45;gr=mix(vec3(dot(gr,vec3(.3,.6,.1))),gr,.86);vec3 sn=vec3(.80,.84,.90)*(.86+.14*lm);sn=mix(sn,gr*1.2,smoothstep(1.15,1.7,lm)*.55);float ur=smoothstep(.38,.62,vColor.g+(lm-1.)*.5);diffuseColor.rgb=mix(mix(gr,sn,vColor.b),mix(cc*vec3(.62,.60,.56),sn,vColor.b*.8),ur);').replace('#include <color_fragment>', ''); }; MATS.walk = L({ map: TEX.walk });
  // skyline stays readable through haze
  for (const k of ['plain', 'brick', 'office', 'glass', 'dome', 'win', 'glow', 'siding', 'shingle', 'line']) { const m = MATS['far_' + k] = MATS[k].clone(); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', 'float ff=smoothstep(fogNear,fogFar*2.4,vFogDepth);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,min(ff,.8)*step(vFogDepth,6000.));'); }; m.customProgramCacheKey = () => 'far' + k; }
  const R = (map, o = {}) => { // roads can hold snow: ruts stay dark, edges and centre pile up
    const { lanes: _, ...opt } = o, m = new THREE.MeshStandardMaterial({ map, roughness: .95, metalness: 0, envMapIntensity: .5, ...opt }), jt = map === TEX.joint;
    m.onBeforeCompile = s => { s.uniforms.uSnowR = SNOWR; s.uniforms.uDet = { value: TEX.det }; s.uniforms.uDetN = { value: TEX.detN }; s.uniforms.uCrk = { value: TEX.crk }; s.uniforms.uWetR = WETR; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;uniform float uSnowR,uWetR;uniform sampler2D uDet,uDetN,uCrk;float sh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float sn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh(i),sh(i+vec2(1,0)),f.x),mix(sh(i+vec2(0,1)),sh(i+vec2(1,1)),f.x),f.y);}').replace('#include <map_fragment>', '#include <map_fragment>\n{vec2 wp=vWp.xz;vec3 d1=texture2D(uDet,wp*.25).rgb,d2=texture2D(uDet,wp.yx*.071+.37).rgb;diffuseColor.rgb*=mix(vec3(1.),d1*2.,.9)*mix(vec3(1.),d2*2.,.55);float ck=texture2D(uCrk,wp*.078).r*.9+texture2D(uCrk,wp.yx*.031+.5).r*.55;diffuseColor.rgb*=1.-clamp(ck,0.,1.)*.72;diffuseColor.rgb*=1.-uWetR*.3;}\nif(uSnowR>.5){float n=sn(vWp.xz*.16)*.55+sn(vWp.xz*.9)*.3+sn(vWp.xz*4.)*.15;' + (jt ? 'float a=smoothstep(.42,.74,n)*.6;' : 'float e=abs(vMapUv.x*2.-1.);float rut=.5+.5*cos(e*' + (o.lanes || 3) + '.*12.566);float a=smoothstep(.4,.75,n*.75+smoothstep(.74,1.,e)*.5+rut*.2);') + 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.84,.89)*(.82+.18*n),a*.88);}').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec3 dn=texture2D(uDetN,vWp.xz*.25).xyz*2.-1.;normal=normalize(normal+(viewMatrix*vec4(dn.x,0.,-dn.y,0.)).xyz*.55*(1.-.6*uWetR));}'); }; m.customProgramCacheKey = () => 'road' + jt + (o.lanes || 3); return m; };
  MATS.road2 = R(TEX.road[2], { lanes: 2 }); MATS.road3 = R(TEX.road[3]); MATS.road1 = R(TEX.road1); MATS.roadB = R(TEX.road[1]); TEX.ow.forEach((t, i) => MATS['ow' + (i + 1)] = R(t, { lanes: i + 1 })); MATS.water = new THREE.MeshStandardMaterial({ color: 0x3f6a7d, roughness: .22, metalness: .1, envMapIntensity: .8 });
  MATS.side = new THREE.MeshStandardMaterial({ map: TEX.sideS, vertexColors: true, roughness: .95, envMapIntensity: .35, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
  MATS.joint = R(TEX.joint, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  MATS.cross = R(TEX.cross, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  { const cut = m => { m.clippingPlanes = [DECKCUT]; return m; }; for (const i of [1, 2, 3]) MATS['droad' + i] = cut(R(i === 1 ? TEX.road1 : TEX.road[i], i === 2 ? { lanes: 2 } : {})); TEX.ow.forEach((t, i) => MATS['dow' + (i + 1)] = cut(R(t, { lanes: i + 1 }))); MATS.djoint = cut(R(TEX.joint, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); MATS.deck = cut(MATS.plain.clone()); MATS.dside = cut(MATS.side.clone()); }
  MATS.rail = new THREE.MeshStandardMaterial({ color: 0x9a9da0, roughness: .35, metalness: .8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
}

// ---------- road surfaces, one square of town at a time ----------
const DECKCUT = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e5); // raised roads above this height are not drawn, so you can see your car beneath them
const roadMat = r => r.ow ? 'ow' + r.lanes : 'road' + r.lanes, FLAT = new Set(['ground', 'signs', 'glow', 'side', 'water', 'walk', 'joint', 'cross', 'rail', 'names', 'road1', 'road2', 'road3', 'ow1', 'ow2', 'ow3', 'ow4']);
function pave(B, ci, cj) {
  const W = C('#ffffff'), K = C('#cfcabd'), CONC = C('#b9b4a8'), UN = C('#8d897f'), BAR = C('#c9c5ba'), J = B.k('joint'), X = B.k('cross'), x0 = ci * CHUNK, z0 = cj * CHUNK;
  const nrm = (x, z) => { const a = H(x - 1.5, z) - H(x + 1.5, z), b = H(x, z - 1.5) - H(x, z + 1.5), l = Math.hypot(a, 3, b); return [a / l, 3 / l, b / l]; };
  const strip = (k, r, sa, sb, l0, l1, up, uv, cols = 6, n = Math.max(1, Math.round((sb - sa) / r.step))) => { const k0 = k.p.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= cols; j++) { const s = lerp(sa, sb, i / n), p = r.at(s, lerp(l0, l1, j / cols)); k.p.push(p.x, p.y + up, p.z); k.n.push(...nrm(p.x, p.z)); k.c.push(1, 1, 1); k.u.push(...uv(j / cols, s, p)); if (i < n && j < cols) { const q = k0 + i * (cols + 1) + j; k.i.push(q, q + 1, q + cols + 2, q, q + cols + 2, q + cols + 1); } } };
  for (const { r, a, b } of runsIn(ci, cj)) {
    const up = .04 - .005 * r.cls - .008 * r.link - .001 * (r.id % 5), st = r.step; for (let i = a, j; i < b; i = j) { const hi = r.hAt((i + .5) * st) > 3; for (j = i + 1; j < b && r.hAt((j + .5) * st) > 3 === hi;) j++; strip(B.k((hi ? 'd' : '') + roadMat(r)), r, i * st, j * st, r.lo, r.hw, up, (u, s) => [u, s / 56], 6, j - i); }
    const walk = r.cls > 1 && !r.link && !rural(r.px[a], r.pz[a]);
    for (let i = a; i < b; i++) {
      const s = i * st, s2 = s + st, sm = s + st / 2, h = r.hAt(sm), mid = r.at(sm, r.mid), high = h > .3 || wet(mid.x, mid.z), ga = h => H(h.x, h.z);
      if (high) { // a deck: rails, a slab, and either walls down to the grass or legs
        const dk = h > 3 ? 'deck' : 'plain', k = B.k(dk), low = h < 4.2 && !wet(mid.x, mid.z), foot = p => low ? ga(p) - .6 : p.y - 1.3;
        for (const sd of [-1, 1]) { const L = sd > 0 ? r.hw : r.lo, p = r.at(s, L), q = r.at(s2, L), n = [-p.tz * sd, 0, p.tx * sd], rl = railed(r, sm, sd), e = L + sd * .35, o1 = r.at(s, e), o2 = r.at(s2, e), t = rl ? .95 : .02, c = [[o1.x, foot(o1), o1.z], [o2.x, foot(o2), o2.z], [o2.x, o2.y + t, o2.z], [o1.x, o1.y + t, o1.z]]; if (sd < 0) c.reverse(); k.quad(...c, n, [0, 0, 1, 0, 1, 1, 0, 1], CONC);
          if (rl) { const i1 = [p.x, p.y, p.z], i2 = [q.x, q.y, q.z], j1 = [p.x, p.y + .95, p.z], j2 = [q.x, q.y + .95, q.z], T1 = [o1.x, o1.y + .95, o1.z], T2 = [o2.x, o2.y + .95, o2.z]; k.quad(...(sd < 0 ? [i1, i2, j2, j1] : [i2, i1, j1, j2]), n.map(v => -v), [0, 0, 1, 0, 1, 1, 0, 1], BAR); k.quad(...(sd < 0 ? [j1, j2, T2, T1] : [j2, j1, T1, T2]), [0, 1, 0], [0, 0, 1, 0, 1, 1, 0, 1], BAR); } }
        if (!low) { const u = (s, l) => { const p = r.at(s, l); return [p.x, p.y - 1.3, p.z]; }; k.quad(u(s, r.hw), u(s, r.lo), u(s2, r.lo), u(s2, r.hw), [0, -1, 0], [0, 0, 1, 0, 1, 1, 0, 1], UN);
          if (i % 4 === 0) for (const f of r.hw - r.lo > 9 ? [.2, .8] : [.5]) { const q = r.at(sm, lerp(r.lo, r.hw, f)), g = [0, 2, 4, 6].some(u => { const g = u < h - 2 && nearRoad(q.x, q.z, r.id, 1, H(q.x, q.z) + u); return g && g.edge < 2 && g.h < h - 1; }); if (g || sideGap(q.x, q.z) < 1.5) continue; const gy = ga(q), over = wet(q.x, q.z) ? 5 : 1; B.frame(q.x, gy, q.z, q.tx, q.tz); B.box('deck', 0, -over, 0, 1.5, q.y - gy + over - 1.2, 1.5, '#b0aba0', 0, null); if (!wet(q.x, q.z)) pillar(q.x, q.z, q.tx, q.tz, q.y - 1); } }
      } else if (railed(r, sm, -1)) { const k = B.k('plain'), p = r.at(s, r.lo), q = r.at(s2, r.lo), o1 = r.at(s, r.lo - .4), o2 = r.at(s2, r.lo - .4), y = (a, h) => [a.x, a.y + h, a.z]; k.quad(y(p, -.1), y(q, -.1), y(q, .9), y(p, .9), [-p.tz, 0, p.tx], [0, 0, 1, 0, 1, 1, 0, 1], BAR); k.quad(y(o2, -.3), y(o1, -.3), y(o1, .9), y(o2, .9), [p.tz, 0, -p.tx], [0, 0, 1, 0, 1, 1, 0, 1], CONC); k.quad(y(o1, .9), y(p, .9), y(q, .9), y(o2, .9), [0, 1, 0], [0, 0, 1, 0, 1, 1, 0, 1], BAR); }
      // sidewalks and kerbs
      if (walk && !high) for (const sd of [-1, 1]) {
        const e = sd > 0 ? r.hw : -r.lo, m = r.at(sm, sd * (e + 1.2)), n0 = nearRoad(m.x, m.z, r.id); if (n0 && n0.edge < 2.2 || sideGap(m.x, m.z) < .8) continue; if (r.ow && sd < 0) { const f = r.at(sm, r.lo - 7), g = nearRoad(f.x, f.z, r.id); if (g && g.edge < 2) continue; }
        const k = B.k('walk'), q = (ss, lat, u) => { const p = r.at(ss, sd * lat); return [p.x, p.y + u, p.z]; }, w0 = e, w1 = e + 2.5, A = [q(s, w0, .15), q(s2, w0, .15), q(s2, w1, .15), q(s, w1, .15)], v = [0, 0, st / 2, 0, st / 2, 1.2, 0, 1.2];
        if (sd > 0) k.quad(A[0], A[3], A[2], A[1], [0, 1, 0], [v[0], v[1], v[6], v[7], v[4], v[5], v[2], v[3]], W); else k.quad(A[0], A[1], A[2], A[3], [0, 1, 0], v, W);
        const t = r.at(s), n = [t.tz * sd, 0, -t.tx * sd], D = [q(s, w0, -.05), q(s2, w0, -.05)]; if (sd > 0) k.quad(D[0], A[0], A[1], D[1], n, [0, 0, 0, .1, 3, .1, 3, 0], K); else k.quad(D[1], A[1], A[0], D[0], n, [0, 0, 0, .1, 3, .1, 3, 0], K);
        const E = [q(s, w1, -.6), q(s2, w1, -.6)], n2 = [-n[0], 0, -n[2]]; if (sd > 0) k.quad(E[1], A[2], A[3], E[0], n2, [0, 0, 0, .1, 3, .1, 3, 0], K); else k.quad(E[0], A[3], A[2], E[1], n2, [0, 0, 0, .1, 3, .1, 3, 0], K);
      }
      if (r.o.rails && s > 4 && mid.x > r.o.rails[0] * S && mid.x < r.o.rails[1] * S) for (const lat of [-6.0, -4.55, 4.55, 6.0]) strip(B.k('rail'), r, s, s2, lat - .07, lat + .07, .055, (u, s) => [u, s], 1, 1);
    }
  }
  // junctions: one plain surface over the crossing, then crosswalks and stop bars where there are signals
  for (const n of nodesIn(ci, cj)) {
    if (n.arms.length < 2) continue; const cross = n.arms.some(a => a.f > a.half + .1 || a.b > a.half + .1); if (cross) for (const A of n.arms) { const r = A.road; if (r.link && r.stops.length < 3) continue; const s0 = Math.max(0, A.s - reachOf(A, -1) - .8), s1 = Math.min(r.len, A.s + reachOf(A, 1) + .8); if (s1 - s0 > 1) strip(r.hAt(A.s) > 3 ? B.k('djoint') : J, r, s0, s1, r.lo, r.hw, .05, (u, s, p) => [p.x / 14, p.z / 14], 4); }
    if (n.real) for (const A of n.arms) { const r = A.road; if (r.link || r.cls === 0) continue; for (const d of [-1, 1]) { const e0 = reachOf(A, d) + 1.8, s0 = A.s + d * e0, s1 = A.s + d * (e0 + 2.6); if (Math.min(s0, s1) < 4 || Math.max(s0, s1) > r.len - 4) continue; const m = r.at(s1, r.mid), h = nearRoad(m.x, m.z, r.id, 1, m.y); if (h && h.edge < 1) continue;
      const band = (sa, sb, l0, l1, uv) => strip(X, r, Math.min(sa, sb), Math.max(sa, sb), l0, l1, .065, uv ? (u, s) => [u * uv, (s - Math.min(sa, sb)) / 2.6] : () => [.08, .45], 4, 1);
      band(s0, s1, r.lo + .6, r.hw - .6, (r.hw - r.lo) / 7); if (r.ow && d > 0) continue; band(A.s + d * (e0 + 4), A.s + d * (e0 + 4.45), d > 0 ? -r.hw + .6 : r.ow ? .1 : .3, d > 0 ? -.3 : r.hw - .6, 0); } }
  }
  // exits: a green board on the shoulder where every ramp leaves the big road
  for (const { r, a, b } of runsIn(ci, cj)) if (r.link && a === 0 && r.stops[0] && r.stops[0].s === 0) { const from = r.stops[0].node.arms.find(q => !q.road.link && q.road.cls < 2 && q.s > 60); if (!from) continue; const M = from.road, s = from.s - 40, uv = nameUV(r.name); if (s < 5 || !uv) continue; const p = M.at(s, M.hw + 2.4), h = nearRoad(p.x, p.z, M.id, 1, p.y); if (h && h.edge < 1.4) continue; const hi = M.hAt(s) > .8, q = hi ? M.at(s, M.hw + .5) : p; if (overAt(q.x, q.z, q.y) < 8) continue; B.frame(q.x, q.y, q.z, -p.tx, -p.tz); for (const x of hi ? [0] : [-1.7, 1.7]) B.box('plain', x, hi ? -.5 : -1, -.1, .2, 6, .2, '#8b8f90', 0, null); B.panel('names', 0, 4.2, .05, 6.4, 1.25, uv, '#ffffff'); }
}
const PIL = new Set(); function pillar(x, z, fx, fz, top) { const k = Math.round(x * 4) + ',' + Math.round(z * 4); if (PIL.has(k)) return; PIL.add(k); solid(x, z, fx, fz, 1.5, 1.5).top = top; }
const NODECH = new Map(); for (const n of NODES) { const k = cellKey(Math.floor(n.x / CHUNK), Math.floor(n.z / CHUNK)); let l = NODECH.get(k); if (!l) NODECH.set(k, l = []); l.push(n); }
const nodesIn = (ci, cj) => NODECH.get(cellKey(ci, cj)) || [];

// ---------- chunk streaming ----------
const chunks = new Map(), chunkLots = new Map();
const GRASS = { spring: ['#7d9a55', '#8fa35e', '#a09a63'], snow: ['#eef2f5', '#e2e8ee', '#d9d6cc'] };
function buildChunk(ci, cj, season) { const j = chunkJob(ci, cj, season); let q; do q = j.next(); while (!q.done); return q.value; }
// the same work in small bites, so a new block never holds up a frame
function* chunkJob(ci, cj, season) {
  const B = new Builder(), grp = new THREE.Group(), x0 = ci * CHUNK, z0 = cj * CHUNK, r = rng(hash2(ci, cj)), trees = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { layChunk(ci + i, cj + j); yield; } pave(B, ci, cj); yield;
  for (const l of chunkLots.get(cellKey(ci, cj)) || []) { buildLot(B, l); yield; }
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = REAL.L.get(cellKey(ci + i, cj + j)); if (l && !l.done) { let n = 0; for (const b of l) if (!b.box) { REAL.prep(b); if (++n % 25 === 0) yield; } REAL.near(ci + i, cj + j); yield; } }
  { let n = 0; for (const b of REAL.near(ci, cj)) { REAL.one(B, b); if (++n % 6 === 0) yield; } }
  const boxes = SIDE.boxes = SIDE.build(B, ci, cj); yield;
  // terrain
  const LD = LAND.d, lx = Math.round((x0 - LAND.x0) / LD), lz = Math.round((z0 - LAND.z0) / LD), wetc = (i, j) => { const a = lx + i, b = lz + j; return a >= 0 && b >= 0 && a < LAND.w && b < LAND.h && LAND.a[b * LAND.w + a] === 1; }; let lake = false; for (let i = -1; i <= 28 && !lake; i++) for (let j = -1; j <= 28; j++) if (wetc(i, j)) { lake = true; break; }
  const N = lake ? 28 : 20, G = B.k('ground'), pal = GRASS[TOWN.now.base].map(C), gp = [], gc = [], farm = rural(x0 + CHUNK / 2, z0 + CHUNK / 2);
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const x = x0 + i * CHUNK / N, z = z0 + j * CHUNK / N, zn = zoneAt(x, z), urban = zn === 'downtown' || zn === 'oldmarket' ? .9 : zn === 'midtown' ? .35 : 0, v = farm ? hash2(Math.floor((x + 60) / 140), Math.floor(z / 140)) % 100 / 100 : .5 + .5 * Math.sin(x * .021 + Math.sin(z * .013) * 2), deep = lake && wetc(i, j) && wetc(i - 1, j) && wetc(i, j - 1) && wetc(i - 1, j - 1); gp.push([x, H(x, z) - (deep ? 4 : .3), z]); gc.push([.78 + .4 * v, urban, TOWN.now.base === 'winter' ? 1 : 0]); }
  const k0 = G.p.length / 3; for (let i = 0; i < gp.length; i++) { G.p.push(...gp[i]); const [x, , z] = gp[i], n = new V3(H(x - 2, z) - H(x + 2, z), 4, H(x, z - 2) - H(x, z + 2)).normalize(); G.n.push(n.x, n.y, n.z); G.u.push(x / 5, z / 5); G.c.push(...gc[i]); }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = k0 + i * (N + 1) + j; G.i.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1); }
  if (lake) { const W = B.k('water'), c = C('#ffffff'), p = (i, j) => { const x = x0 + i * LD, z = z0 + j * LD; return [x, H(x, z) - 1.3, z]; }; for (let i = 0; i < 28; i++) for (let j = 0; j < 28; j++) { let w = false; for (let u = -1; u <= 1 && !w; u++) for (let v = -1; v <= 1; v++) if (wetc(i + u, j + v)) { w = true; break; } if (w) W.quad(p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j), [0, 1, 0], [0, 0, 1, 0, 1, 1, 0, 1], c); } }
  // trees
  yield; for (let i = 0, n = REAL.in(x0 + CHUNK / 2, z0 + CHUNK / 2) ? 520 : 175; i < n; i++) { if (i % 20 === 19) yield; const x = x0 + r() * CHUNK, z = z0 + r() * CHUNK, zn = zoneAt(x, z), h = nearRoad(x, z); if ((zn === 'downtown' || zn === 'oldmarket' || zn === 'industry') && r() < .93) continue; if (shore(x, z, 8) || (h && h.edge < 4.2) || sideGap(x, z) < 1.8 || SIDE.hit(x, z, 2.2)) continue; if (farm && r() < .8) continue; let bad = false; for (const q of RESERVED) if (Math.hypot(q.x - x, q.z - z) < q.r * (q.r === 72 || q.r === 60 ? .5 : 1)) { bad = true; break; } if (bad) continue; const a = Math.floor(x / OC), b = Math.floor(z / OC); out: for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const l of occ.get(cellKey(a + u, b + v)) || []) { const dx = x - l.x, dz = z - l.z, lx = Math.abs(dx * l.fz - dz * l.fx), lz = dx * l.fx + dz * l.fz; if (lx < l.w / 2 + 2 && lz > -l.d / 2 - 2 && lz < l.d / 2 + (l.lot ? l.set : 2.5)) { bad = true; break out; } } if (bad) continue; trees.push({ x, z, y: H(x, z) - .4, s: .75 + r() * .7, k: r() < .2 ? 1 : 0, a: r() * 6.28, c: r() }); }
  // junction poles, mast arms, street names
  yield;
  for (const n of nodesIn(ci, cj)) if (n.real) buildSignals(B, n);
  // billboards
  for (const { r: rd, a, b } of runsIn(ci, cj)) if (rd.len > 900 && !rd.link) for (let s = 160 + rd.id * 17 % 120 + 430 * Math.max(0, Math.ceil((a * rd.step - 160 - rd.id * 17 % 120) / 430)); s < b * rd.step; s += 430) { const p = rd.at(s, rd.hw + 11); if (rd.hAt(s) > .3 || shore(p.x, p.z, 10)) continue; const zn = zoneAt(p.x, p.z); if (zn === 'downtown' || zn === 'oldmarket') continue; let bad = false; const h = nearRoad(p.x, p.z); if (h && h.edge < 8 || sideGap(p.x, p.z) < 7 || SIDE.hit(p.x, p.z, 7)) bad = true; if (!SIDE.free(p.x, p.z, 4)) bad = true; if (bad) continue; B.frame(p.x, H(p.x, p.z), p.z, -p.tx, -p.tz); for (const s2 of [-3, 3]) B.box('plain', s2, -1, -.3, .4, 7, .4, '#5b5650', 0, null); B.box('plain', 0, 5.4, -.25, 11.6, 5.8, .4, '#4a4641'); const i = (rd.id * 3 + Math.floor(s / 430)) % 8, u = i % 2 / 2, v = 1 - ((i >> 1) + 1) / 8; B.panel('boards', 0, 5.6, .02, 11, 5.4, [u, v, u + .5, v + .125]); }
  yield; TOWN.streets(B, ci, cj); yield;
  for (const m in B.b) { yield; const me = new THREE.Mesh(B.b[m].geo(), MATS[m]); me.castShadow = !FLAT.has(m); me.receiveShadow = true; if (m === 'joint') me.renderOrder = 1; if (m === 'cross') me.renderOrder = 2; grp.add(me); }
  grp.userData.trees = trees; grp.userData.boxes = boxes; return grp;
}
// mast arm per approach; lamp positions go to n.lamps for the live signals
function buildSignals(B, n) {
  n.lamps = [];
  for (const A of n.arms) for (const d of [-1, 1]) { // d: direction of travel through the junction
    const r = A.road; if (r.link || r.ow && d < 0) continue; const sFar = A.s + d * (reachOf(A, d) + 2.2); if (A.s - d * 30 < 0 || A.s - d * 30 > r.len) continue; const e = clamp(sFar, 0, r.len), p = r.at(e, d * (r.hw + 1.3)), fx = -d * p.tx, fz = -d * p.tz, over = Math.abs(sFar - e), px = p.x + d * p.tx * over, pz = p.z + d * p.tz * over, y = H(px, pz) + r.hAt(e); const nr = nearRoad(px, pz, -1, 1, y); if (nr && nr.edge < .3) continue;
    B.frame(px, y, pz, fx, fz); const L = r.hw * .92, lid = Math.min(...[0, .5, 1].map(f => overAt(px - fz * -L * f, pz + fx * -L * f, y)), overAt(px + fz * -L * .5, pz - fx * -L * .5, y)), low = Math.max(0, 9 - lid); /* shorter where a bridge passes over */ B.cyl('plain', 0, 0, 0, .17, .13, 7.4 - low, '#8b8f90', 8); B.box('plain', -L / 2, 6.6 - low, 0, L, .16, .16, '#8b8f90'); const other = n.arms.find(q => !q.road.link && Math.abs(q.tx * A.tz - q.tz * A.tx) > .5) || A, uv = nameUV(other.road.name); if (uv) B.panel('names', -L * .28, 5.72 - low, .12, 4, .72, uv, '#ffffff', true);
    for (let l = 0; l < Math.min(2, r.lanes); l++) { const lx = -(r.hw + 1.3 - Math.abs(r.laneLat(l, 1))); B.box('plain', lx, 5.75 - low, .05, .42, 1.25, .3, '#1c1d1c'); for (let k = 0; k < 3; k++) { const w = B.w(lx, 6.75 - low - k * .37, .24); n.lamps.push({ x: w[0], y: w[1], z: w[2], fx, fz, k, ew: A.ew }); } }
  }
}
