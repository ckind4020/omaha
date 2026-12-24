// One Omaha, the same for every route all month. Potholes, roadwork, ramps, closed streets and oddities each have one spot.
// On the 1st, one kind of roadwork leaves town and another takes over its spots. Everything else stays where it was.
const CITY = {
  SEED: 1402, built: null, on: new Map(),
  RING: ['water', 'crane', 'lane', 'slalom', 'trench', 'flag', 'mill', 'pave'], NAME: { water: 'broken water mains', crane: 'cranes', lane: 'lane closures', slalom: 'barrier weaves', trench: 'open trenches', flag: 'flaggers', mill: 'ground-down road', pave: 'wet asphalt' }, // ramps never leave
  ring(i) { return this.RING[(i % 8 + 8) % 8]; },
  swap(M) { return M > 0 ? { out: this.ring(M + 1), in: this.ring(M - 1) } : null; },
  kind(k, M) { return k === this.ring(M + 1) ? this.ring(M - 1) : k === this.ring(M) ? this.ring(M - 2) : k; },
  month(L) { return L.y * 12 + L.m - FIRST; },
  SHUT: [['Cuming St', 1160], ['Pacific St', 5045], ['13th St', 1036], ['84th St', 718], ['NW Radial Hwy', 687], ['L St', 5754]], // the GPS goes around these; the ramps go through
  // nothing sits right on top of a start or a finish
  clear(road, s, pad) { for (const k in PLACES) if (PLACES[k].road === road && Math.abs(PLACES[k].s - s) < pad) return true; return false; },
  shut() { return this._shut = this._shut || this.SHUT.map(([n, s]) => edgeAt(ROADS.find(r => r.name === n), s)); },
  slots() { // where every work zone in town goes, and which way it faces
    if (this._works) return this._works; const r = rng(this.SEED), out = [], shut = this.shut(), far = ROADS.find(q => q.name === 'Farnam St'); let bag = [], last;
    const next = room => { for (let t = 0; t < 30; t++) { if (!bag.length) bag = [...WORKBAG, 'jump'].sort(() => r() - .5); const i = bag.findIndex(k => k !== last && (WORKS[k] ? WORKS[k][0] : 110) < room); if (i >= 0) return last = bag.splice(i, 1)[0]; bag = []; } return null; };
    for (const e of EDGES) { if (e.road === far || e.road.lanes < 2 || e.len < 190 || shut.includes(e)) continue; const n = Math.max(1, Math.floor(e.len / 330)), part = e.len / n; for (let i = 0; i < n; i++) { const room = part - 72; if (r() < .1) continue; const k = next(room); if (!k) continue; const L = WORKS[k] ? WORKS[k][0] : 95 + r() * 15; let s, ok = 0; for (let t = 0; t < 8 && !ok; t++) { s = e.s0 + part * i + 36 + r() * (room - L); ok = !this.clear(e.road, s + L / 2, L / 2 + 80); } const dir = r() < .5 ? 1 : -1; if (ok) out.push({ k, road: e.road, s0: s, s1: s + L, lo: e.s0 + part * i + 36, hi: e.s0 + part * (i + 1) - 36, dir, seed: r() * 1e9 | 0 }); } }
    return this._works = out;
  },
  works(M) { // this month's version
    return (this._m = this._m || {})[M] = this._m[M] || this.slots().map(w => { let k = this.kind(w.k, M); if (k === w.k) return w; const fits = q => (WORKS[q] ? WORKS[q][0] : 105) <= w.hi - w.lo; if (!fits(k)) k = this.RING.find(q => q !== this.ring(M) && q !== this.ring(M + 1) && fits(q)) || 'jump'; const L = WORKS[k] ? WORKS[k][0] : 105, s0 = clamp((w.s0 + w.s1 - L) / 2, w.lo, w.hi - L); return { ...w, k, s0, s1: s0 + L }; });
  },
  trip(L) { const a = PLACES[L.a], b = PLACES[L.b], len = findPath(a, b).len, p = findPath(a, b, new Set(this.shut().map(e => e.id))); return { len, way: p.len, n: this.works(this.month(L)).filter(w => p.legs.some(l => l.road === w.road && l.dir === w.dir && w.s0 > Math.min(l.s0, l.s1) && w.s1 < Math.max(l.s0, l.s1))).length }; },
  open(puddle, M) { // put everything back where it belongs
    HZ.puddle = puddle; if (this.built !== M) this.build(M); HZ.blocks = new Map(); HZ.loose = []; HZ.growth = 1; HZ.last = null; for (const [o, p] of this.home) Object.assign(o, p); for (const h of HZ.zoneHoles) h.hit = 0; this.on.clear(); this.nt = -9; this.in = null; this.found = new Set();
  },
  build(M) {
    HZ.clear(); Object.assign(HZ, { seed: this.SEED, diff: 2, start: null }); this.built = M; this.site = [];
    const lay = (road, s, fn) => { HZ.B = new Builder(); fn(); const c = road.at(s); for (const m in HZ.B.b) { const me = new THREE.Mesh(HZ.B.b[m].geo(), m === 'plate' ? (HZ.plateM || (HZ.plateM = new THREE.MeshStandardMaterial({ map: TEX.plate, color: 0xe0a21a, roughness: .55, metalness: .25, vertexColors: true }))) : MATS[m]); me.castShadow = me.receiveShadow = true; me.visible = false; HZ.siteG.add(me); this.site.push({ me, x: c.x, z: c.z }); } };
    const live = (c, n0) => { for (const g of HZ.liveG.children.slice(n0)) this.site.push({ me: g, x: c.x, z: c.z }); };
    const f = ROADS.find(q => q.name === 'Farnam St'), fs = x => x * S - f.px[0]; for (const [x, l, d] of [[2.62, 120, 1], [4.14, 130, -1], [3.18, 110, 1]]) lay(f, fs(x) + l / 2, () => HZ.addZone(f, fs(x), fs(x) + l, d, 'lane', rng(this.SEED + x * 100 | 0)));
    this.shut().forEach((e, i) => { HZ.closed.add(e.id); lay(e.road, (e.s0 + e.s1) / 2, () => HZ.closeEdge(e, rng(this.SEED + 77 * i))); });
    for (const w of this.works(M)) { const n = HZ.liveG.children.length, m = (w.s0 + w.s1) / 2; lay(w.road, m, () => HZ.addWork(w.k, w.road, w.s0, w.s1, w.dir, rng(w.seed))); live(w.road.at(m), n); }
    this.home = HZ.zoneProps.map(o => [o, { x: o.x, y: o.y, z: o.z, ang: o.ang, up: 1, vx: 0, vy: 0, vz: 0, rx: 0, rz: 0, wx: 0, wz: 0, wy: 0 }]);
    this.parts = []; for (const R of ROADS) { const n = Math.max(1, Math.round(R.len / 400)); for (let i = 0; i < n; i++) { const s0 = R.len * i / n, s1 = R.len * (i + 1) / n, c = R.at((s0 + s1) / 2); this.parts.push({ id: this.parts.length, R, s0, s1, x: c.x, z: c.z, h: (s1 - s0) / 2 }); } }
  },
  near(now) { // only the streets around you are awake
    if (!this.parts || !now && G.t - this.nt < .25 && Math.hypot(P.x - this.px, P.z - this.pz) < 60) return; this.nt = G.t; this.px = P.x; this.pz = P.z;
    for (const s of this.site) s.me.visible = Math.hypot(s.x - P.x, s.z - P.z) < 520;
    for (const c of this.parts) { const d = Math.hypot(c.x - P.x, c.z - P.z) - c.h, on = this.on.get(c.id); if (!on && d < 230) this.wake(c); else if (on && d > 330) { this.on.delete(c.id); for (const k in on.ev) { const gone = new Set(on.ev[k]); EV[k] = EV[k].filter(o => !gone.has(o)); } for (const b of on.ev.beasts) EV.g.remove(b.g); for (const t of on.wr) WR.g.remove(t.g); const w = new Set(on.wr); WR.things = WR.things.filter(t => !w.has(t)); } }
  },
  wake(c) {
    const r = rng(hash2(c.id + 1, this.SEED)), n = WR.things.length; WR.fill(c, r); const wr = WR.things.slice(n), ks = ['people', 'pengs', 'bills', 'beasts', 'jumps'], old = {}, ev = {}; for (const k of ks) { old[k] = EV[k]; EV[k] = []; }
    EV.fill({ len: 190 + c.s1 - c.s0, legs: [{ road: c.R, s0: c.s0, s1: c.s1, dir: 1, at: 150 }] }, rng(hash2(c.id + 1, this.SEED + 9)), c.id); for (const k of ks) { ev[k] = EV[k]; EV[k] = old[k].concat(ev[k]); } this.on.set(c.id, { wr, ev });
  },
  secret() { // made it through a closed street
    if (G.auto || G.state !== 'drive') return; const w = nearRoad(P.x, P.z); if (!w) return; const I = this.in;
    if (I) { const m = (I.z.s0 + I.z.s1) / 2; if (w.road === I.z.road && !this.found.has(I.z.edge.id) && (w.s - m) * I.side < -26) { this.found.add(I.z.edge.id); say('Secret shortcut', `${I.z.road.name} was never really closed`, 'good'); SND.win(); } if (w.road !== I.z.road ? Math.hypot(I.z.road.at(m).x - P.x, I.z.road.at(m).z - P.z) > (I.z.s1 - I.z.s0) / 2 + 40 : w.s < I.z.s0 - 5 || w.s > I.z.s1 + 5) this.in = null; return; }
    const z = HZ.zones.find(q => q.kind === 'full' && q.road === w.road && w.s > q.s0 && w.s < q.s1); if (z) this.in = { z, side: Math.sign(w.s - (z.s0 + z.s1) / 2) || 1 };
  },
};
