// Omaha, in real miles from 72nd & Dodge (x = miles east, y = miles north), squeezed so one map mile = S metres. The streets come from roads.js.
const S = 1000;

// ---------- small maths ----------
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrapAng = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash2 = (a, b) => (Math.imul(a + 1013, 374761393) ^ Math.imul(b + 7919, 668265263)) >>> 0;
const pick = (r, a) => a[Math.floor(r() * a.length)];

// ---------- hills: Omaha is not flat ----------
function H(x, z) {
  const e = smooth(-5.3 * S, -4.6 * S, x) * (1 - smooth(-2.1 * S, -1.5 * S, x)) * (1 - smooth(170, 430, Math.abs(z + 245))); // the Dodge valley floor is nearly level, so the expressway above it is too
  const m = (1 - smooth(3.7 * S, 4.7 * S, x)) * (1 - .82 * e);
  const base = 20 * (1 - smooth(3.0 * S, 5.0 * S, x));
  return base + m * (5.6 * Math.sin(x * .0137 + 1.2 * Math.sin(z * .0045)) * Math.cos(z * .0118 + .6)
    + 2.1 * Math.sin(x * .029 + z * .017) + 1.6 * Math.cos(z * .031 - x * .009))
    + .5 * Math.sin(x * .02) * Math.sin(z * .023);
}

// ---------- roads ----------
// Main roads carry the GPS, traffic, signals and roadwork. A one-way road is measured from its left edge, so lanes, cones and cars sit the same way on every road.
const ROADCLS = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'cut'], CW = [.8, .85, .95, 1, 1.25, 1.25];
const unpack = data => { const T = new Int16Array(128); [...MAP_ABC].forEach((c, i) => T[c.charCodeAt(0)] = i); let p = 0; const get = () => { let v = 0, m = 1; for (; ;) { const c = T[data.charCodeAt(p++)]; if (c < 43) { v += c * m; return v & 1 ? -(v + 1) / 2 : v / 2; } v += (c - 43) * m; m *= 43; } }; get.more = () => p < data.length; return get; };
class Road {
  constructor(id, d) {
    Object.assign(this, { id, o: {} }, d); if (this.cls === 5) this.o.cut = 1; const n = this.lanes;
    this.hw = this.ow ? n === 1 ? 4.7 : n * 3.5 + .8 : n === 1 ? 6.2 : n * 3.5 + .8; this.lo = this.ow ? -.35 : -this.hw; // the kerbs: lo on the left, hw on the right
    this.build();
  }
  build() {
    const r = this.raw, fine = [r[0]], mark = [0], hs = [r[0][2]]; let up = r[0][2] > .2; const g = i => r[clamp(i, 0, r.length - 1)];
    for (let i = 0; i < r.length - 1; i++) {
      const a = g(i - 1), b = r[i], c = r[i + 1], d = g(i + 2), L = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1e-6, n = r.length > 2 ? Math.max(1, Math.ceil(L / 5)) : 1, lab = Math.hypot(b[0] - a[0], b[1] - a[1]), lcd = Math.hypot(d[0] - c[0], d[1] - c[1]); if (c[2] > .2) up = true;
      const T = (p, q, r, u, v, j) => ((q[j] - p[j]) / u * v + (r[j] - q[j]) / v * u) / (u + v), ta = j => lab > .01 ? T(a, b, c, lab, L, j) : (c[j] - b[j]) / L, tb = j => lcd > .01 ? T(b, c, d, L, lcd, j) : (c[j] - b[j]) / L, a0 = ta(0), a1 = ta(1), b0 = tb(0), b1 = tb(1);
      for (let k = 1; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, w0 = 2 * t3 - 3 * t2 + 1, w1 = (t3 - 2 * t2 + t) * L, w2 = 3 * t2 - 2 * t3, w3 = (t3 - t2) * L; fine.push([w0 * b[0] + w1 * a0 + w2 * c[0] + w3 * b0, w0 * b[1] + w1 * a1 + w2 * c[1] + w3 * b1]); hs.push(lerp(b[2], c[2], t)); }
      mark.push(fine.length - 1);
    }
    let len = 0; const cum = [0]; for (let i = 1; i < fine.length; i++) cum.push(len += Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
    const n = Math.max(1, Math.round(len / 7)); this.len = len; this.step = len / n; this.n = n; this.at0 = mark.map(i => cum[i]); this.px = new Float32Array(n + 1); this.pz = new Float32Array(n + 1); this.ph = up ? new Float32Array(n + 1) : null; let j = 0;
    for (let i = 0; i <= n; i++) { const s = i * this.step; while (j < cum.length - 2 && cum[j + 1] < s) j++; const t = clamp((s - cum[j]) / (cum[j + 1] - cum[j] || 1), 0, 1); this.px[i] = lerp(fine[j][0], fine[j + 1][0], t); this.pz[i] = lerp(fine[j][1], fine[j + 1][1], t); if (up) this.ph[i] = lerp(hs[j], hs[j + 1], t); }
    if (up) { const q = this.ph.slice(); for (let i = 1; i < n; i++) this.ph[i] = (q[i - 1] + 2 * q[i] + q[i + 1]) / 4; } // no kink where a climb begins
  }
  hAt(s) { if (!this.ph) return 0; const f = clamp(s / this.step, 0, this.n), i = Math.min(this.n - 1, Math.floor(f)); return lerp(this.ph[i], this.ph[i + 1], f - i); } // how far the road stands above the ground
  // point at distance s, offset `lat` metres to the right of the +s direction; y is the road surface there
  at(s, lat = 0, out = {}) {
    s = clamp(s, 0, this.len); const f = s / this.step, i = Math.min(this.n - 1, Math.floor(f)), t = f - i;
    let tx = this.px[i + 1] - this.px[i], tz = this.pz[i + 1] - this.pz[i]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    out.x = this.px[i] + tx * t * l - tz * lat; out.z = this.pz[i] + tz * t * l + tx * lat; out.tx = tx; out.tz = tz; out.y = H(out.x, out.z) + (this.ph ? lerp(this.ph[i], this.ph[i + 1], t) : 0); return out;
  }
  laneLat(lane, dir) { return this.ow ? this.lanes === 1 ? 2.2 : .25 + 3.5 * (lane + .5) : dir * (this.lanes === 1 ? 2 : .25 + 3.5 * (lane + .5)); }
  get mid() { return (this.lo + this.hw) / 2; }
  get hl() { return (this.hw - this.lo) / 2; } // half the width, kerb to kerb
  flat(a, b) { if (!this.ph) return true; for (let s = a; s < b + 7; s += 7) if (this.hAt(s) > .05) return false; return true; }
}
const ROADS = []; let RAWN = 0;
{ const get = unpack(MAIN_DATA); let x = 0, z = 0; while (get.more()) { const name = MAP_NAMES[get()], f = get(), lanes = get(), n = get(), raw = []; for (let i = 0; i < n; i++) { x += get(); z += get(); const v = get(), nd = v & 1 ? get() : 0; RAWN = Math.max(RAWN, nd); raw.push([x / 4, z / 4, (v >> 1) / 4, nd]); } const r = new Road(ROADS.length, { name: name || 'Unnamed road', cls: f >> 3, link: f >> 2 & 1, ow: f >> 1 & 1, round: f & 1, lanes, raw }); if (r.len > 3) ROADS.push(r); } }
for (const r of ROADS) if (r.name === 'Farnam St' && !r.ow) r.o.rails = [2.6, 4.95];
const roadNamed = (name, x, y) => { let b = null, bd = 1e18; for (const r of ROADS) if (r.name === name) for (let i = 0; i <= r.n; i++) { const d = (r.px[i] - x * S) ** 2 + (r.pz[i] + y * S) ** 2; if (d < bd) { bd = d; b = { road: r, s: i * r.step }; } } return b; };

// ---------- spatial hash of road pieces ----------
const CELL = 48, segHash = new Map(), HIGH = new Set();
const cellKey = (i, j) => i * 100003 + j;
const markHigh = (x, z) => { const a = Math.floor(x / CELL), b = Math.floor(z / CELL); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) HIGH.add(cellKey(a + i, b + j)); };
for (const r of ROADS) for (let i = 0; i < r.n; i++) { const mx = (r.px[i] + r.px[i + 1]) / 2, mz = (r.pz[i] + r.pz[i + 1]) / 2, k = cellKey(Math.floor(mx / CELL), Math.floor(mz / CELL)); let l = segHash.get(k); if (!l) segHash.set(k, l = []); l.push(r.id, i); if (r.ph && r.ph[i] + r.ph[i + 1] > .3) markHigh(mx, mz); }
// nearest road surface: d is distance to centre line, edge is distance beyond the kerb. Give a height y to count only roads on that level.
function nearRoad(x, z, skip = -1, reach = 1, y) {
  const a = Math.floor(x / CELL), b = Math.floor(z / CELL), lev = y !== undefined && HIGH.has(cellKey(a, b)), y0 = lev ? y - H(x, z) : 0; let br = null, be = 1e9, bn, bt, bx, bz, bL;
  for (let i = a - reach; i <= a + reach; i++) for (let j = b - reach; j <= b + reach; j++) {
    const l = segHash.get(cellKey(i, j)); if (!l) continue;
    for (let q = 0; q < l.length; q += 2) {
      if (l[q] === skip) continue; const r = ROADS[l[q]], n = l[q + 1];
      const ax = r.px[n], az = r.pz[n], dx = r.px[n + 1] - ax, dz = r.pz[n + 1] - az, L = dx * dx + dz * dz || 1e-9;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / L, 0, 1), ex = x - ax - dx * t, ez = z - az - dz * t, d = Math.hypot(ex, ez), e = d - (r.ow && dx * ez - dz * ex < 0 ? .35 : r.hw);
      if (e < be) { if (lev) { const h = r.ph ? lerp(r.ph[n], r.ph[n + 1], t) : 0; if (h > y0 + 1.5 || h < y0 - 4.4) continue; } be = e; br = r; bn = n; bt = t; bx = ex; bz = ez; bL = Math.sqrt(L); }
    }
  }
  if (!br) return null; const tx = (br.px[bn + 1] - br.px[bn]) / bL, tz = (br.pz[bn + 1] - br.pz[bn]) / bL;
  return { road: br, s: (bn + bt) * br.step, d: Math.hypot(bx, bz), edge: be, lat: -tz * bx + tx * bz, tx, tz, h: br.ph ? lerp(br.ph[bn], br.ph[bn + 1], bt) : 0 };
}
// height of the deck under a point, for something at height y. Decks further up do not count: you are beneath them.
let sideDeck = () => 0;
function deckAt(x, z, y) {
  const a = Math.floor(x / CELL), b = Math.floor(z / CELL); if (!HIGH.has(cellKey(a, b))) return 0; const lim = y - H(x, z) + .9; let m = 0, m2 = 0;
  for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const l = segHash.get(cellKey(i, j)); if (l) for (let q = 0; q < l.length; q += 2) { const r = ROADS[l[q]]; if (!r.ph) continue; const n = l[q + 1]; if (r.ph[n] <= m && r.ph[n + 1] <= m) continue; const ax = r.px[n], az = r.pz[n], dx = r.px[n + 1] - ax, dz = r.pz[n + 1] - az, L = dx * dx + dz * dz || 1e-9, f = ((x - ax) * dx + (z - az) * dz) / L; if (f < -.15 || f > 1.15) continue; const t = clamp(f, 0, 1), lat = (dx * (z - az) - dz * (x - ax)) / Math.sqrt(L); if (lat > r.hw + .5 || lat < r.lo - .5) continue; const h = lerp(r.ph[n], r.ph[n + 1], t); if (h > lim) continue; if (f < 0 || f > 1) { if (h > m2) m2 = h; } else if (h > m) m = h; } }
  /* a piece only counts past its own end to close the gap on the outside of a bend, or the car would bump at every seam */ return Math.max(!m || m2 > m + 1 ? m2 : m, sideDeck(x, z, lim));
}
// is there a rail along this side of the road here? Only where you would fall off, or into oncoming interstate traffic
// no rail where another road at the same height carries on past the edge
function openSide(r, s, sd) { for (const [ds, o] of [[0, .3], [0, 2.5], [-3, 1], [3, 1]]) { const p = r.at(clamp(s + ds, 0, r.len), (sd > 0 ? r.hw : r.lo) + sd * o), g = nearRoad(p.x, p.z, r.id, 1, p.y + .2); if (g && g.edge < .2 && Math.abs(g.h - (p.y - H(p.x, p.z))) < 1.6) return true; } return false; }
function railed(r, s, sd) {
  const k = Math.round(clamp(s / r.step, 0, r.n)) * 2 + (sd > 0 ? 1 : 0); if (!r.rl) r.rl = new Uint8Array(2 * r.n + 2); if (r.rl[k]) return r.rl[k] === 2;
  const S0 = (k >> 1) * r.step, h = r.hAt(S0), p = r.at(S0, sd > 0 ? r.hw + 1.2 : r.lo - 1.2), one = r.cls === 0 && r.ow && !r.link && sd < 0; let v = h > .9 || one || wet(p.x, p.z) && wet(p.x - p.tz * sd * 5, p.z + p.tx * sd * 5);
  if (v) { const q = nearRoad(p.x, p.z, r.id, 1, p.y + .2); if (q && q.edge < .4 && Math.abs(q.h - h) < 1.1 && !(one && q.road.ow && q.tx * p.tx + q.tz * p.tz < 0)) v = false; if (v && S0 < 1 || S0 > r.len - 1) { const j = r.stops.find(t => Math.abs(t.s - S0) < 2); if (j && j.node.arms.length > 1) v = false; } }
  r.rl[k] = v ? 2 : 1; return !!v;
}
// how far above y the lowest bridge over this spot is (99 when there is only sky)
function overAt(x, z, y) { if (!HIGH.has(cellKey(Math.floor(x / CELL), Math.floor(z / CELL)))) return 99; const y0 = y - H(x, z); for (const u of [4, 6.5, 9, 11.5]) { const g = nearRoad(x, z, -1, 1, y + u); if (g && g.edge < 1.2 && g.h - y0 > 2.6) return g.h - y0; } return 99; }
// the side of a ramp or low deck: too high to drive onto, too low to drive under
function wallAt(x, z, y) {
  const a = Math.floor(x / CELL), b = Math.floor(z / CELL); if (!HIGH.has(cellKey(a, b))) return null; const y0 = y - H(x, z);
  for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const l = segHash.get(cellKey(i, j)); if (l) for (let q = 0; q < l.length; q += 2) { const r = ROADS[l[q]]; if (!r.ph) continue; const n = l[q + 1], ax = r.px[n], az = r.pz[n], dx = r.px[n + 1] - ax, dz = r.pz[n + 1] - az, L = dx * dx + dz * dz || 1e-9, t = ((x - ax) * dx + (z - az) * dz) / L; if (t < 0 || t > 1) continue; const h = lerp(r.ph[n], r.ph[n + 1], t); if (h < y0 + .9 || h > y0 + 3.8) continue; const w = Math.sqrt(L), lat = (dx * (z - az) - dz * (x - ax)) / w; if (lat > r.hw + 1.1 || lat < r.lo - 1.1) continue; const sd = lat > r.mid ? 1 : -1; return { nx: -dz / w * sd, nz: dx / w * sd, dep: sd > 0 ? r.hw + 1.1 - lat : lat - r.lo + 1.1 }; } }
  return null;
}
const roofAt = (x, z, y) => { const a = Math.floor(x / CELL), b = Math.floor(z / CELL); if (!HIGH.has(cellKey(a, b))) return false; const y0 = y - H(x, z); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const l = segHash.get(cellKey(i, j)); if (l) for (let q = 0; q < l.length; q += 2) { const r = ROADS[l[q]], n = l[q + 1]; if (r.ph && r.ph[n] > y0 + 3.4 && Math.hypot(r.px[n] - x, r.pz[n] - z) < r.hw + 14) return true; } } const h = sideAt(x, z); return !!h && h.edge < 12 && h.h > y0 + 3.4; }; // something overhead
// where a point falls on one particular road, looking only near `hint`
function onRoad(r, x, z, hint, span = 90) { let b = null, bd = 1e18; for (let i = Math.max(0, Math.floor((hint - span) / r.step)); i < Math.min(r.n, (hint + span) / r.step); i++) { const ax = r.px[i], az = r.pz[i], dx = r.px[i + 1] - ax, dz = r.pz[i + 1] - az, L = dx * dx + dz * dz || 1e-9, t = clamp(((x - ax) * dx + (z - az) * dz) / L, 0, 1), ex = x - ax - dx * t, ez = z - az - dz * t, d = ex * ex + ez * ez; if (d < bd) { bd = d; const w = Math.sqrt(L); b = { s: (i + t) * r.step, lat: (dx * ez - dz * ex) / w, tx: dx / w, tz: dz / w, d: Math.sqrt(d) }; } } return b; }
const surf = (x, z, y) => H(x, z) + deckAt(x, z, y); // what a thing at height y is standing on
const Hp = (x, z) => surf(x, z, typeof P !== 'undefined' && P ? P.y + .2 : 0); // the same, on the player's level

// ---------- junctions: only where the map says two roads meet, so a bridge never joins what is under it ----------
const NODES = [], EDGES = [];
{ // corners of one crossing (a divided road makes four) count as a single junction
  const own = Int32Array.from({ length: RAWN + 1 }, (_, i) => i), pos = [], find = i => { while (own[i] !== i) i = own[i] = own[own[i]]; return i; };
  for (const r of ROADS) r.raw.forEach(p => { if (p[3]) pos[p[3]] = pos[p[3]] || [p[0], p[1]]; });
  for (const r of ROADS) { if (r.link || r.cls === 0) continue; let q = -1; r.raw.forEach((p, i) => { if (!p[3]) return; if (q >= 0 && r.at0[i] - r.at0[q] < 27 && Math.abs(p[2] - r.raw[q][2]) < 2) { const a = find(r.raw[q][3]), b = find(p[3]); if (a !== b && Math.hypot(pos[a][0] - pos[b][0], pos[a][1] - pos[b][1]) < 46) own[Math.max(a, b)] = Math.min(a, b); } q = i; }); }
  const by = new Map(); for (const r of ROADS) {
    r.stops = []; let last = null; r.raw.forEach((p, i) => { if (!p[3]) return; const c = find(p[3]), s = r.at0[i]; if (last && last.c === c) { last.s1 = s; return; } r.stops.push(last = { c, s0: s, s1: s }); });
    for (const t of r.stops) { t.s = t.s0 === 0 ? 0 : t.s1 >= r.len - .01 ? r.len : (t.s0 + t.s1) / 2; t.half = Math.max(t.s - t.s0, t.s1 - t.s); let n = by.get(t.c); if (!n) { by.set(t.c, n = { id: NODES.length, x: 0, z: 0, arms: [], edges: [] }); NODES.push(n); } t.node = n; n.arms.push(t.arm = { road: r, s: t.s, half: t.half }); }
  }
  for (const n of NODES) { let w = 0; for (const a of n.arms) { const p = a.road.at(a.s, a.road.ow ? 0 : 0); n.x += p.x; n.z += p.z; w++; } n.x /= w; n.z /= w; n.h = Math.max(...n.arms.map(a => a.road.hAt(a.s))); }
  for (const r of ROADS) { r.edges = []; for (let i = 0; i < r.stops.length - 1; i++) { const a = r.stops[i], b = r.stops[i + 1], e = { id: EDGES.length, road: r, s0: a.s, s1: b.s, a: a.node, b: b.node, len: b.s - a.s }; EDGES.push(e); r.edges.push(e); a.node.edges.push(e); if (b.node !== a.node) b.node.edges.push(e); } }
  for (const n of NODES) {
    for (const a of n.arms) { const p = a.road.at(a.s); a.ew = Math.abs(p.tx) > Math.abs(p.tz); a.tx = p.tx; a.tz = p.tz; a.x = p.x; a.z = p.z; } let cross = 0;
    for (const a of n.arms) { a.f = a.b = a.half; for (const b of n.arms) if (b !== a && b.road !== a.road) { const sn = Math.abs(a.tx * b.tz - a.tz * b.tx); if (sn > .5) { { const q = b.road.at(b.s), u = [b.road.lo, b.road.hw].map(l => ((q.x - q.tz * l) - a.x) * a.tx + ((q.z + q.tx * l) - a.z) * a.tz), w = (a.road.hw - a.road.lo) / 2 * Math.sqrt(1 - Math.min(1, sn * sn)) / sn; a.f = Math.max(a.f, ...u.map(v => v + w)); a.b = Math.max(a.b, ...u.map(v => w - v)); } if (!a.road.link && !b.road.link) cross = 1; } } }
    n.cross = cross; n.r = Math.max(...n.arms.map(a => Math.hypot(a.road.at(a.s).x - n.x, a.road.at(a.s).z - n.z) + a.road.hw)) + 1; const surfRoads = n.arms.filter(a => !a.road.link && a.road.cls > 0);
    n.real = !!cross && n.edges.length > 2 && !n.arms.some(a => a.road.cls === 0 && !a.road.link || a.road.round) && surfRoads.some(a => a.road.cls < 4); // has signals
  }
}
const NGRID = new Map(); for (const n of NODES) { const k = cellKey(Math.floor(n.x / 100), Math.floor(n.z / 100)); let l = NGRID.get(k); if (!l) NGRID.set(k, l = []); l.push(n); }
const reachOf = (a, d) => Math.min(30, d > 0 ? a.f : a.b); // from an arm's middle to the far side of what it crosses, in direction d
const nodesNear = (x, z) => { const o = [], a = Math.floor(x / 100), b = Math.floor(z / 100); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const l = NGRID.get(cellKey(i, j)); if (l) o.push(...l); } return o; };
const edgeAt = (road, s) => road.edges.find(e => s >= e.s0 - .01 && s <= e.s1 + .01);

// ---------- signals: 0 green, 1 yellow, 2 red ----------
function signal(node, ew, t) {
  const c = (t + node.id * 5.3) % 20, p = ew ? c : (c + 10) % 20;
  return p < 7.6 ? 0 : p < 9.2 ? 1 : 2;
}

// ---------- the way the GPS sends you: big streets only, never the wrong way up a one-way ----------
let SCOUT = false; // true: count the cut-throughs too
const bare = n => n.replace(/^[NSEW] /, ''); // N 72nd and S 72nd are one street to a driver
// a place on a divided road has a stop on both sides: take the pair that makes the shortest, most natural trip
function findPath(from, to, closed = new Set()) {
  if (!from.alt && !to.alt) return findWay(from, to, closed); let b = null, bc = 1e9;
  for (const f of from.alt ? [from, from.alt] : [from]) for (const t of to.alt ? [to, to.alt] : [to]) { const p = findWay(f, t, closed); if (!p) continue; const c = p.len + 400 * p.turns.filter(q => Math.abs(q.ang) > 2.5).length; if (c < bc) { bc = c; b = p; } }
  return b;
}
// which side a ramp peels off to: compare it with where the big road goes
function exitSide(a, g) { const n = g.dir > 0 ? g.edge.a : g.edge.b, e = n && n.edges.find(e => e !== g.edge && e !== a.edge && !e.road.link && e.a === n && e.road.cls === a.road.cls); if (!e) return 1; const d = Math.min(60, e.len, Math.abs(g.s1 - g.s0)), u = e.road.at(e.s0 + d, e.road.mid), v = g.road.at(g.s0 + g.dir * d, g.road.mid), t = a.road.at(a.s1); return ((v.x - u.x) * -t.tz + (v.z - u.z) * t.tx) * a.dir < 0 ? -1 : 1; }
function findWay(from, to, closed = new Set()) {
  // from/to: {road,s}; from.dir = +1/-1 prefers carrying on ahead
  const dist = new Map(), prev = new Map(), done = new Set(), q = [], e0 = edgeAt(from.road, from.s), e1 = edgeAt(to.road, to.s); if (!e0 || !e1) return null;
  const push = (d, n) => { let i = q.length; q.push([d, n]); while (i) { const p = i - 1 >> 1; if (q[p][0] <= q[i][0]) break;[q[p], q[i]] = [q[i], q[p]]; i = p; } }, pop = () => { const t = q[0], l = q.pop(); if (q.length) { q[0] = l; let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= q.length) break; if (c + 1 < q.length && q[c + 1][0] < q[c][0]) c++; if (q[i][0] <= q[c][0]) break;[q[i], q[c]] = [q[c], q[i]]; i = c; } } return t[1]; };
  const relax = (n, d, via) => { if (d < (dist.get(n) ?? 1e9)) { dist.set(n, d); prev.set(n, via); push(d, n); } }, f0 = CW[from.road.cls], o0 = from.road.ow, o1 = to.road.ow;
  let direct = 1e9; if (e0 === e1 && !(o0 && to.s < from.s - 1)) direct = Math.abs(from.s - to.s) + (o0 || Math.sign(to.s - from.s) === from.dir || !from.dir || Math.abs(from.s - to.s) < 16 ? 0 : 1e5); // going back the way you came is a last resort (dead ends only)
  relax(e0.b, (e0.s1 - from.s) * f0 + (from.dir === -1 && !o0 ? 1e5 : 0), { edge: e0, first: true, dir: 1 }); if (!o0) relax(e0.a, (from.s - e0.s0) * f0 + (from.dir === 1 ? 1e5 : 0), { edge: e0, first: true, dir: -1 });
  while (q.length) {
    const n = pop(); if (done.has(n)) continue; done.add(n); if (done.has(e1.a) && (o1 || done.has(e1.b))) break; const pr = prev.get(n), dn = dist.get(n);
    for (const e of n.edges) {
      if (closed.has(e.id) || e.road.ow && e.a !== n || (e === pr.edge && n.edges.length > 1)) continue; const R = e.road, m = e.a === n ? e.b : e.a;
      relax(m, dn + e.len * CW[R.cls] * (R.o.cut && !SCOUT && R !== from.road ? 30 : 1) + (R === pr.edge.road || bare(R.name) === bare(pr.edge.road.name) ? 0 : R.link ? 10 : 35), { edge: e, node: n, dir: e.a === n ? 1 : -1 });
    }
  }
  const da = (dist.get(e1.a) ?? 1e9) + to.s - e1.s0, db = o1 ? 1e9 : (dist.get(e1.b) ?? 1e9) + e1.s1 - to.s;
  if (direct < 1e9 && direct <= da && direct <= db) return finish([{ road: from.road, s0: from.s, s1: to.s, edge: e0 }]);
  let n = da < db ? e1.a : e1.b; if (Math.min(da, db) > 1e8) return null;
  const legs = [{ road: to.road, s0: da < db ? e1.s0 : e1.s1, s1: to.s, edge: e1 }];
  while (n) {
    const p = prev.get(n), e = p.edge;
    if (p.first) { legs.unshift({ road: e.road, s0: from.s, s1: p.dir > 0 ? e.s1 : e.s0, edge: e }); break; }
    legs.unshift({ road: e.road, s0: p.dir > 0 ? e.s0 : e.s1, s1: p.dir > 0 ? e.s1 : e.s0, edge: e }); n = p.node;
  }
  return finish(legs);
  function finish(l) { const out = { legs: l, len: 0, turns: [] };
    l.forEach((g, i) => { g.dir = Math.sign(g.s1 - g.s0) || 1; g.at = out.len; out.len += Math.abs(g.s1 - g.s0);
      if (i) { const a = l[i - 1], p = a.road.at(a.s1), pa = a.road.at(a.s1 - a.dir * 14), nb = g.road.at(g.s0 + g.dir * 18), ns = g.road.at(g.s0 + g.dir * 4), d = wrapAng(Math.atan2(nb.x - ns.x, -(nb.z - ns.z)) - Math.atan2(p.x - pa.x, -(p.z - pa.z))), same = bare(a.road.name) === bare(g.road.name), split = g.road.link && !a.road.link;
        if (Math.abs(d) > (same ? .9 : .5) || split || !same && !g.road.link && !a.road.link && Math.abs(d) > .3) out.turns.push({ at: g.at, name: g.road.name, ang: split && Math.abs(d) < .25 ? exitSide(a, g) * .45 : d, x: p.x, z: p.z }); } });
    return out; }
}

// ---------- water and parks, on a grid ----------
const LAND = { d: 10, x0: -14400, z0: -10400, w: 2400, h: 1660, a: null, polys: [] }; LAND.a = new Uint8Array(LAND.w * LAND.h);
{ const get = unpack(LAND_DATA); let x = 0, z = 0; while (get.more()) { const k = get(), n = get(), p = []; for (let i = 0; i < n; i++) { x += get(); z += get(); p.push(x, z); } LAND.polys.push([k, p]); const { d, x0, z0, w, h, a } = LAND, v = k === 1 ? 1 : k === 2 ? 0 : 2; let lo = 1e9, hi = -1e9; for (let i = 1; i < p.length; i += 2) { lo = Math.min(lo, p[i]); hi = Math.max(hi, p[i]); }
  for (let j = Math.max(0, Math.floor((lo - z0) / d)); j <= Math.min(h - 1, Math.floor((hi - z0) / d)); j++) { const y = z0 + (j + .5) * d, c = []; for (let i = 0, m = p.length; i < m; i += 2) { const ax = p[i], az = p[i + 1], bx = p[(i + 2) % m], bz = p[(i + 3) % m]; if (az > y !== bz > y) c.push(ax + (y - az) / (bz - az) * (bx - ax)); } c.sort((p, q) => p - q); for (let i = 0; i + 1 < c.length; i += 2) for (let u = Math.max(0, Math.ceil((c[i] - x0) / d - .5)); u <= Math.min(w - 1, Math.floor((c[i + 1] - x0) / d - .5)); u++) a[j * w + u] = v; } } }
const landAtXZ = (x, z) => { const i = Math.floor((x - LAND.x0) / LAND.d), j = Math.floor((z - LAND.z0) / LAND.d); return i < 0 || j < 0 || i >= LAND.w || j >= LAND.h ? 0 : LAND.a[j * LAND.w + i]; };
const wet = (x, z) => landAtXZ(x, z) === 1, shore = (x, z, r) => wet(x, z) || wet(x + r, z) || wet(x - r, z) || wet(x, z + r) || wet(x, z - r);
let landP; const landPaths = () => landP = landP || [0, 1, 2].map(k => { const p = new Path2D(); for (const [t, v] of LAND.polys) if (t === k) { p.moveTo(v[0], v[1]); for (let i = 2; i < v.length; i += 2) p.lineTo(v[i], v[i + 1]); p.closePath(); } return p; });
const paintLand = (g, X, Z, k, land = '#22272a') => { g.save(); g.transform(k, 0, 0, k, X, Z); const [a, b, c] = landPaths(); g.fillStyle = '#263229'; g.fill(a); g.fillStyle = '#2c5570'; g.fill(b); g.fillStyle = land; g.fill(c); g.restore(); }; // X, Z: where 0,0 of the world lands on the canvas
const LIMIT = [-14250, 9480, -10250, 6060]; // west, east, north, south

// ---------- places and trips ----------
const PLACES = {
  crossroads: { n: '72nd & Dodge', x: .05, y: 0 }, aksarben: { n: 'Aksarben Village', x: .47, y: -.93 },
  oldmarket: { n: 'the Old Market', x: 4.8, y: -.285 }, dundee: { n: 'Dundee', x: 1.75, y: .27 },
  benson: { n: 'Benson', x: .9, y: 1.75 }, blackstone: { n: 'Blackstone', x: 2.75, y: -.13 },
  uno: { n: 'UNO', x: .72, y: 0 }, ballpark: { n: 'the ballpark', x: 4.75, y: .59 },
  zoo: { n: 'the Zoo', x: 4.7, y: -2.42 }, southo: { n: 'South O', x: 3.98, y: -3.55 },
  medcenter: { n: 'the Med Center', x: 2.5, y: -.32 }, westroads: { n: 'Westroads', x: -2.36, y: .25 },
  boystown: { n: 'Boys Town', x: -5.65, y: .24 }, oakview: { n: 'Oakview', x: -5.75, y: -1.77 },
  eppley: { n: 'Eppley Airfield', x: 6.37, y: 2.62 }, station: { n: 'the Durham', x: 4.91, y: -.66 },
  lst: { n: '84th & L', x: -.92, y: -3.27 }, village: { n: '168th & Dodge', x: -7.95, y: .24 },
  north: { n: '30th & Ames', x: 3.5, y: 2.68 }, memorial: { n: 'Memorial Park', x: 1.12, y: 0 },
  creighton: { n: 'Creighton', x: 3.98, y: .42 }, hanscom: { n: 'Hanscom Park', x: 3.2, y: -1.25 },
  miller: { n: 'Miller Park', x: 3.5, y: 3.8 }, field: { n: 'Field Club', x: 2.99, y: -1.45 },
  rockbrook: { n: 'Rockbrook', x: -2.72, y: -1.66 }, millard: { n: 'Millard', x: -5, y: -3.5 },
  maple90: { n: '90th & Maple', x: -1.5, y: 1.62 }, maple120: { n: '120th & Maple', x: -4, y: 2.1 },
  center132: { n: '132nd & Center', x: -5, y: -1.6 }, lake24: { n: '24th & Lake', x: 3.98, y: 1.38 },
  little: { n: 'Little Italy', x: 4.91, y: -1.15 },
};
// the nearest ordinary street at ground level, away from a corner: nobody waits for a ride on the interstate
function placeRoad(x, z) { let b = null, bd = 1e18; for (const r of ROADS) { if (r.link || r.cls === 0 || r.cls === 5 || r.round || r.len < 60) continue; for (let i = 0; i <= r.n; i++) { const d = (r.px[i] - x) ** 2 + (r.pz[i] - z) ** 2; if (d >= bd) continue; const s = i * r.step; if (s < 16 || s > r.len - 16 || r.hAt(s) > .1 || r.stops.some(t => t.node.arms.length > 1 && Math.abs(t.s - s) < 24)) continue; bd = d; b = { road: r, s }; } } return b; }
for (const k in PLACES) { const p = PLACES[k]; p.id = k; const h = placeRoad(p.x * S, -p.y * S); p.road = h.road; p.s = h.s; const q = h.road.at(h.s); p.wx = q.x; p.wz = q.z;
  if (p.road.ow) { let bd = 45 ** 2; for (const r of ROADS) { if (!r.ow || r === p.road || r.link || bare(r.name) !== bare(p.road.name)) continue; for (let i = 0; i <= r.n; i++) { const d = (r.px[i] - q.x) ** 2 + (r.pz[i] - q.z) ** 2, s = i * r.step; if (d >= bd || s < 8 || s > r.len - 8 || r.hAt(s) > .1) continue; const t = r.at(s); if (t.tx * q.tx + t.tz * q.tz > -.8) continue; bd = d; p.alt = { road: r, s }; } } } }

const TRIPS = [
  { id: 'lunch', t: 'Lunch in Aksarben', d: 'You have a half hour. You spent most of it finding your keys.', a: 'crossroads', b: 'aksarben', sky: 'day', diff: 1, zones: 1, shut: 0 },
  { id: 'reuben', t: 'The Reuben run', d: 'Blackstone, birthplace of the Reuben. Farnam is torn up for the streetcar. Obviously.', a: 'benson', b: 'blackstone', sky: 'gold', diff: 2, zones: 2, shut: 0 },
  { id: 'dodge', t: 'Straight down Dodge', d: 'Five miles, one road. How hard could it be?', a: 'crossroads', b: 'oldmarket', sky: 'day', diff: 2, zones: 3, shut: 1 },
  { id: 'pitch', t: 'First pitch', d: 'Game starts when it starts, with or without you.', a: 'uno', b: 'ballpark', sky: 'gold', diff: 3, zones: 3, shut: 1 },
  { id: 'zoo', t: 'Zoo with the kids', d: 'They have to pee. They are not kidding.', a: 'dundee', b: 'zoo', sky: 'rain', diff: 3, zones: 3, shut: 1 },
  { id: 'shift', t: 'Late for shift', d: 'South O to the Med Center before the charge nurse notices.', a: 'southo', b: 'medcenter', sky: 'night', diff: 3, zones: 3, shut: 1 },
  { id: 'freeze', t: 'Freeze, thaw, repeat', d: 'It snowed. It melted. It snowed. The road gave up.', a: 'westroads', b: 'benson', sky: 'snow', diff: 4, zones: 2, shut: 1 },
  { id: 'commute', t: 'The commute', d: 'Boys Town to the Durham in the rain. Pack a spare. Pack two.', a: 'boystown', b: 'station', sky: 'rain', diff: 4, zones: 6, shut: 2 },
  { id: 'flight', t: 'Flight leaves at six', d: 'Oakview to Eppley at night. Clear across town, through every cone the city owns.', a: 'oakview', b: 'eppley', sky: 'night', diff: 5, zones: 8, shut: 2 },
];
