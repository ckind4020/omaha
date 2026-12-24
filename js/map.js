// Omaha street grid. Coordinates are in real miles from 72nd & Dodge
// (x = miles east, y = miles north), squeezed so one map mile = S metres.
const S = 560;

const ROAD_DEFS = [
  // name, lanes each way, points [x,y], options
  ['Dodge St', 3, [[-8.3, 0], [4.95, 0]]],
  ['Pacific St', 2, [[-8.3, -1], [2.5, -1]]],
  ['Center St', 2, [[-8.3, -2], [-2.2, -2], [-1.2, -1.8], [-.35, -1.5], [.5, -1.45], [4.7, -1.45]]],
  ['Leavenworth St', 2, [[1.83, -.5], [4.95, -.5]]],
  ['Farnam St', 2, [[1.83, -.13], [4.95, -.13]], { rails: [2.6, 4.95] }],
  ['Howard St', 1, [[4.5, -.31], [4.95, -.31]], { brick: true }],
  ['Cuming St', 2, [[2.2, .55], [4.95, .55]]],
  ['NW Radial Hwy', 2, [[2.2, .55], [1.75, .85], [1.35, 1.3], [1, 1.75]]],
  ['Maple St', 2, [[-8.3, 1.75], [4.5, 1.75]]],
  ['Blondo St', 2, [[-6, 1], [1.62, 1]]],
  ['Ames Ave', 2, [[0, 2.5], [4.5, 2.5]]],
  ['L St', 3, [[-7, -3.3], [4.7, -3.3]]],
  ['Q St', 2, [[-7, -3.8], [4.7, -3.8]]],
  ['Bert Murphy Ave', 1, [[4.7, -2.45], [4.95, -2.45]]],
  ['168th St', 2, [[-8, -2], [-8, 1.75]]],
  ['156th St', 2, [[-7, -3.8], [-7, 1.75]]],
  ['144th St', 3, [[-6, -3.8], [-6, 1.75]]],
  ['132nd St', 2, [[-5, -3.8], [-5, 1.75]]],
  ['120th St', 2, [[-4, -3.8], [-4, 1.75]]],
  ['108th St', 2, [[-3, -3.8], [-3, 1.75]]],
  ['90th St', 3, [[-1.5, -1.87], [-1.5, 1.75]]],
  ['84th St', 2, [[-1, -3.8], [-1, -1]]],
  ['72nd St', 3, [[0, -3.8], [0, 2.5]]],
  ['67th St', 1, [[.42, -1.45], [.42, -1]]],
  ['60th St', 2, [[1, -3.3], [1, 2.5]]],
  ['50th St', 2, [[1.83, -1], [1.83, -.5], [1.83, 0], [1.83, .4], [1.79, .82]]],
  ['Saddle Creek Rd', 2, [[2.05, -.5], [2.11, -.25], [2.15, 0], [2.2, .55]]],
  ['42nd St', 2, [[2.5, -3.3], [2.5, 2.5]]],
  ['30th St', 2, [[3.5, -.5], [3.5, 2.5]]],
  ['24th St', 2, [[4.05, -3.8], [4.05, 2.5]]],
  ['16th St', 2, [[4.5, -1.45], [4.5, 2.5]]],
  ['13th St', 2, [[4.7, -3.8], [4.7, .55]]],
  ['10th St', 2, [[4.95, -2.45], [4.95, .55]]],
  ['Abbott Dr', 2, [[4.95, .55], [5, .9], [5.2, 1.3], [5.6, 1.8], [5.92, 2.3], [5.95, 2.7]]],
];

// Interstates pass overhead: scenery, not drivable.
const OVERPASS_DEFS = [
  ['I-680', [[-3.75, 2.2], [-3.75, -1.6], [-3.6, -2.7]]],
  ['I-80', [[-8.4, -2.9], [-3.6, -2.7], [0, -2.65], [2.5, -2.3], [3.9, -1.9], [5.3, -1.75]]],
  ['I-480', [[3.9, -1.9], [3.85, -.7], [3.88, .3], [4.35, .32], [5.3, .3]]],
];

// ---------- small maths ----------
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrapAng = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash2 = (a, b) => (Math.imul(a + 1013, 374761393) ^ Math.imul(b + 7919, 668265263)) >>> 0;
const pick = (r, a) => a[Math.floor(r() * a.length)];

// ---------- hills: Omaha is not flat ----------
const riverX = z => (5.38 + 1.35 * smooth(.9, 2.2, -z / S)) * S;
function H(x, z) {
  const m = 1 - smooth(3.7 * S, 4.7 * S, x);
  const base = 20 * (1 - smooth(3.0 * S, 5.0 * S, x));
  return base + m * (5.6 * Math.sin(x * .0137 + 1.2 * Math.sin(z * .0045)) * Math.cos(z * .0118 + .6)
    + 2.1 * Math.sin(x * .029 + z * .017) + 1.6 * Math.cos(z * .031 - x * .009))
    + .5 * Math.sin(x * .02) * Math.sin(z * .023);
}

// ---------- roads ----------
class Road {
  constructor(id, [name, lanes, pts, o = {}]) {
    Object.assign(this, { id, name, lanes, o });
    this.hw = lanes === 1 ? 6.2 : lanes * 3.5 + .8;
    this.raw = pts.map(p => [p[0] * S, -p[1] * S]);
    this.build();
  }
  build() {
    const r = this.raw, fine = [];
    if (r.length > 2) {
      const g = i => r[clamp(i, 0, r.length - 1)];
      for (let i = 0; i < r.length - 1; i++) {
        const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), n = 60;
        for (let k = 0; k < n; k++) {
          const t = k / n, t2 = t * t, t3 = t2 * t, L = Math.hypot(c[0] - b[0], c[1] - b[1]);
          const ta = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, tb = Math.hypot(d[0] - b[0], d[1] - b[1]) || 1;
          const f = j => (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * (c[j] - a[j]) / ta * L * .9 + (-2 * t3 + 3 * t2) * c[j] + (t3 - t2) * (d[j] - b[j]) / tb * L * .9;
          fine.push([f(0), f(1)]);
        }
      }
      fine.push(r[r.length - 1]);
    } else fine.push(...r);
    let len = 0; const cum = [0];
    for (let i = 1; i < fine.length; i++) cum.push(len += Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
    const n = Math.max(2, Math.round(len / 7)); this.len = len; this.step = len / n; this.n = n;
    this.px = new Float32Array(n + 1); this.pz = new Float32Array(n + 1);
    let j = 0;
    for (let i = 0; i <= n; i++) {
      const s = i * this.step; while (j < cum.length - 2 && cum[j + 1] < s) j++;
      const t = clamp((s - cum[j]) / (cum[j + 1] - cum[j]), 0, 1);
      this.px[i] = lerp(fine[j][0], fine[j + 1][0], t); this.pz[i] = lerp(fine[j][1], fine[j + 1][1], t);
    }
  }
  // point at distance s, offset `lat` metres to the right of the +s direction
  at(s, lat = 0, out = {}) {
    s = clamp(s, 0, this.len); const f = s / this.step, i = Math.min(this.n - 1, Math.floor(f)), t = f - i;
    let tx = this.px[i + 1] - this.px[i], tz = this.pz[i + 1] - this.pz[i]; const l = Math.hypot(tx, tz); tx /= l; tz /= l;
    out.x = this.px[i] + tx * t * l - tz * lat; out.z = this.pz[i] + tz * t * l + tx * lat; out.tx = tx; out.tz = tz; return out;
  }
  laneLat(lane, dir) { return dir * (this.lanes === 1 ? 2 : .25 + 3.5 * (lane + .5)); }
}
const ROADS = ROAD_DEFS.map((d, i) => new Road(i, d));

// ---------- spatial hash of road pieces ----------
const CELL = 48, segHash = new Map();
const cellKey = (i, j) => i * 100003 + j;
function hashRoads() {
  segHash.clear();
  for (const r of ROADS) for (let i = 0; i < r.n; i++) {
    const a = Math.floor((r.px[i] + r.px[i + 1]) / 2 / CELL), b = Math.floor((r.pz[i] + r.pz[i + 1]) / 2 / CELL);
    const k = cellKey(a, b); let l = segHash.get(k); if (!l) segHash.set(k, l = []); l.push(r.id, i);
  }
}
// nearest road surface: d is distance to centre line, edge is distance beyond the kerb
function nearRoad(x, z, skip = -1, reach = 1) {
  const a = Math.floor(x / CELL), b = Math.floor(z / CELL); let best = null, be = 1e9;
  for (let i = a - reach; i <= a + reach; i++) for (let j = b - reach; j <= b + reach; j++) {
    const l = segHash.get(cellKey(i, j)); if (!l) continue;
    for (let q = 0; q < l.length; q += 2) {
      if (l[q] === skip) continue; const r = ROADS[l[q]], n = l[q + 1];
      const ax = r.px[n], az = r.pz[n], dx = r.px[n + 1] - ax, dz = r.pz[n + 1] - az, L = dx * dx + dz * dz;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / L, 0, 1), ex = x - ax - dx * t, ez = z - az - dz * t, d = Math.hypot(ex, ez), e = d - r.hw;
      if (e < be) { be = e; const l2 = Math.sqrt(L); best = { road: r, s: (n + t) * r.step, d, edge: e, lat: (-dz * ex + dx * ez) / l2, tx: dx / l2, tz: dz / l2 }; }
    }
  }
  return best;
}
hashRoads();
// snap loose ends onto whatever street they meet
for (let pass = 0; pass < 2; pass++) { hashRoads(); for (const r of ROADS) {
  let ch = false;
  for (const e of [0, r.raw.length - 1]) {
    const p = r.raw[e], h = nearRoad(p[0], p[1], r.id, 1);
    if (h && h.d < 45 && h.d > .01) { const q = h.road.at(h.s); r.raw[e] = [q.x, q.z]; ch = true; }
  }
  if (ch) r.build();
} }
hashRoads();

// ---------- junctions ----------
const NODES = [];
function addNode(x, z, a, sa, b, sb) {
  let n = NODES.find(n => Math.hypot(n.x - x, n.z - z) < 24);
  if (!n) { n = { id: NODES.length, x, z, arms: [] }; NODES.push(n); }
  for (const [r, s] of [[a, sa], [b, sb]]) if (r && !n.arms.some(q => q.road === r)) n.arms.push({ road: r, s });
}
for (const a of ROADS) for (let i = 0; i < a.n; i++) {
  const x1 = a.px[i], z1 = a.pz[i], x2 = a.px[i + 1], z2 = a.pz[i + 1], ci = Math.floor(x1 / CELL), cj = Math.floor(z1 / CELL);
  for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) {
    const l = segHash.get(cellKey(ci + u, cj + v)); if (!l) continue;
    for (let q = 0; q < l.length; q += 2) {
      if (l[q] <= a.id) continue; const b = ROADS[l[q]], k = l[q + 1];
      const x3 = b.px[k], z3 = b.pz[k], x4 = b.px[k + 1], z4 = b.pz[k + 1], D = (x2 - x1) * (z4 - z3) - (z2 - z1) * (x4 - x3);
      if (Math.abs(D) < 1) continue;
      const t = ((x3 - x1) * (z4 - z3) - (z3 - z1) * (x4 - x3)) / D, w = ((x3 - x1) * (z2 - z1) - (z3 - z1) * (x2 - x1)) / D;
      if (t > -.05 && t < 1.05 && w > -.05 && w < 1.05) addNode(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, a, (i + t) * a.step, b, (k + w) * b.step);
    }
  }
}
// dead ends become junctions of one road; ends meeting ends are joined too
for (const r of ROADS) for (const s of [0, r.len]) {
  const p = r.at(s); let n = NODES.find(n => Math.hypot(n.x - p.x, n.z - p.z) < 24);
  if (!n) { n = { id: NODES.length, x: p.x, z: p.z, arms: [] }; NODES.push(n); }
  if (!n.arms.some(q => q.road === r)) n.arms.push({ road: r, s });
}
const EDGES = [];
for (const r of ROADS) {
  r.stops = NODES.flatMap(n => n.arms.filter(a => a.road === r).map(a => ({ s: a.s, node: n }))).sort((a, b) => a.s - b.s);
  for (let i = 0; i < r.stops.length - 1; i++) {
    const a = r.stops[i], b = r.stops[i + 1];
    EDGES.push({ id: EDGES.length, road: r, s0: a.s, s1: b.s, a: a.node, b: b.node, len: b.s - a.s });
  }
}
for (const n of NODES) {
  n.edges = EDGES.filter(e => e.a === n || e.b === n);
  n.real = n.edges.length > 2;                                     // has signals
  n.r = Math.max(...n.arms.map(a => a.road.hw)) + 1;
  for (const a of n.arms) { const p = a.road.at(a.s); a.ew = Math.abs(p.tx) > Math.abs(p.tz); a.other = Math.max(0, ...n.arms.filter(q => q !== a).map(q => q.road.hw)); }
}
const edgeAt = (road, s) => EDGES.find(e => e.road === road && s >= e.s0 - .01 && s <= e.s1 + .01);

// ---------- signals: 0 green, 1 yellow, 2 red ----------
function signal(node, ew, t) {
  const c = (t + node.id * 5.3) % 20, p = ew ? c : (c + 10) % 20;
  return p < 7.6 ? 0 : p < 9.2 ? 1 : 2;
}

// ---------- shortest way there ----------
function findPath(from, to, closed = new Set()) {
  // from/to: {road,s}; from.dir = +1/-1 prefers carrying on ahead
  const dist = new Map(), prev = new Map(), done = new Set(), q = [];
  const relax = (n, d, via) => { if (d < (dist.get(n) ?? 1e9)) { dist.set(n, d); prev.set(n, via); q.push(n); } };
  const e0 = edgeAt(from.road, from.s), e1 = edgeAt(to.road, to.s); if (!e0 || !e1) return null;
  let direct = 1e9;
  if (e0 === e1) direct = Math.abs(from.s - to.s) + (Math.sign(to.s - from.s) === from.dir || !from.dir || Math.abs(from.s - to.s) < 16 ? 0 : 1e5); // going back the way you came is a last resort (dead ends only)
  relax(e0.b, e0.s1 - from.s + (from.dir === -1 ? 1e5 : 0), { edge: e0, first: true, dir: 1 });
  relax(e0.a, from.s - e0.s0 + (from.dir === 1 ? 1e5 : 0), { edge: e0, first: true, dir: -1 });
  while (q.length) {
    let bi = 0; for (let i = 1; i < q.length; i++) if (dist.get(q[i]) < dist.get(q[bi])) bi = i;
    const n = q.splice(bi, 1)[0]; if (done.has(n)) continue; done.add(n);
    const pr = prev.get(n);
    for (const e of n.edges) {
      if (closed.has(e.id) || (e === pr.edge && n.edges.length > 1)) continue;
      const m = e.a === n ? e.b : e.a, turn = e.road === pr.edge.road ? 0 : 35;
      relax(m, dist.get(n) + e.len + turn, { edge: e, node: n, dir: e.a === n ? 1 : -1 });
    }
  }
  const da = (dist.get(e1.a) ?? 1e9) + to.s - e1.s0, db = (dist.get(e1.b) ?? 1e9) + e1.s1 - to.s;
  if (direct <= da && direct <= db) { const L = [{ road: from.road, s0: from.s, s1: to.s, edge: e0 }]; return finish(L); }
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
      if (i) { const a = l[i - 1], p = a.road.at(a.s1), pa = a.road.at(a.s1 - a.dir * 12), nb = g.road.at(g.s0 + g.dir * 12);
        const h1 = Math.atan2(p.x - pa.x, -(p.z - pa.z)), h2 = Math.atan2(nb.x - p.x, -(nb.z - p.z)), d = wrapAng(h2 - h1);
        if (a.road !== g.road || Math.abs(d) > .9) out.turns.push({ at: g.at, name: g.road.name, ang: d, x: p.x, z: p.z }); } });
    return out; }
}

// ---------- places and trips ----------
const PLACES = {
  crossroads: { n: '72nd & Dodge', x: .04, y: 0 }, aksarben: { n: 'Aksarben Village', x: .42, y: -1.2 },
  oldmarket: { n: 'the Old Market', x: 4.84, y: -.31 }, dundee: { n: 'Dundee', x: 1.83, y: .12 },
  benson: { n: 'Benson', x: 1.12, y: 1.75 }, blackstone: { n: 'Blackstone', x: 2.75, y: -.13 },
  uno: { n: 'UNO', x: .7, y: 0 }, ballpark: { n: 'the ballpark', x: 4.66, y: .55 },
  zoo: { n: 'the Zoo', x: 4.86, y: -2.45 }, southo: { n: 'South O', x: 4.05, y: -3.65 },
  medcenter: { n: 'the Med Center', x: 2.5, y: -.32 }, westroads: { n: 'Westroads', x: -2.35, y: 0 },
  boystown: { n: 'Boys Town', x: -5.75, y: 0 }, oakview: { n: 'Oakview', x: -6.2, y: -2 },
  eppley: { n: 'Eppley Airfield', x: 5.95, y: 2.62 }, station: { n: 'the Durham', x: 4.95, y: -.62 },
  lst: { n: '84th & L', x: -.95, y: -3.3 }, village: { n: '168th & Dodge', x: -7.95, y: 0 },
  north: { n: '30th & Ames', x: 3.5, y: 2.45 }, memorial: { n: 'Memorial Park', x: 1.2, y: 0 },
};
for (const k in PLACES) { const p = PLACES[k]; p.id = k; const h = nearRoad(p.x * S, -p.y * S); p.road = h.road; p.s = h.s; const q = h.road.at(h.s); p.wx = q.x; p.wz = q.z; }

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
