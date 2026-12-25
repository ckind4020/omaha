// One Omaha, the same for every route all month. Potholes, roadwork, ramps, closed streets and oddities each have one spot.
// On the 1st, one kind of roadwork leaves town and another takes over its spots. Everything else stays where it was.
const CITY = {
  SEED: 1402, built: null, on: new Map(),
  RING: ['water', 'crane', 'lane', 'slalom', 'trench', 'flag', 'mill', 'pave'], NAME: { water: 'broken water mains', crane: 'cranes', lane: 'lane closures', slalom: 'barrier weaves', trench: 'open trenches', flag: 'flaggers', mill: 'ground-down road', pave: 'wet asphalt' }, // ramps never leave
  ring(i) { return this.RING[(i % 8 + 8) % 8]; },
  swap(M) { return M > 0 ? { out: this.ring(M + 1), in: this.ring(M - 1) } : null; },
  kind(k, M) { return k === this.ring(M + 1) ? this.ring(M - 1) : k === this.ring(M) ? this.ring(M - 2) : k; },
  cars(L) { return Math.round((G.lite ? 18 : 30) * (.45 + .085 * L.hard)); }, // Monday is quiet, Sunday is not
  month(L) { return L.y * 12 + L.m - FIRST; },
  SHUT: [['Cuming St', 4.22, .57], ['Pacific St', .23, -.75], ['Leavenworth St', 3.34, -.5], ['Pacific St', -2.3, -.75], ['30th St', 3.48, 1.18], ['Radial Hwy', 2.09, 1.05], ['L St', -1.5, -3.27]], // the GPS goes around these; the ramps go through
  // nothing sits right on top of a start or a finish
  clear(road, s, pad) { for (const k in PLACES) if (PLACES[k].road === road && Math.abs(PLACES[k].s - s) < pad) return true; return false; },
  shut() { // the block nearest each spot that is long enough to jump, flat, and has a way around
    if (this._shut) return this._shut; const out = []; for (const [name, x, y] of this.SHUT) { const c = EDGES.filter(e => bare(e.road.name).endsWith(name) && !e.road.link && e.len > 120 && e.len < 800 && !out.includes(e) && e.road.flat(e.s0, e.s1) && !Object.values(PLACES).some(p => p.road === e.road && p.s > e.s0 - 60 && p.s < e.s1 + 60)).map(e => { const m = e.road.at((e.s0 + e.s1) / 2); return [Math.hypot(m.x - x * S, m.z + y * S), e]; }).filter(q => q[0] < 1500).sort((p, q) => p[0] - q[0]); for (const [, e] of c) { const on = s => ({ road: e.road, s }), a = e.road.edges.find(q => q.b === e.a), b = e.road.edges.find(q => q.a === e.b); if (!a || !b) continue; const w = findPath({ ...on(a.s1 - 5), dir: 1 }, on(b.s0 + 5), new Set([...out, e].map(q => q.id))); if (w && w.len < e.len + 2500) { out.push(e); break; } } } return this._shut = out;
  },
  slots() { // where every work zone in town goes, and which way it faces
    if (this._works) return this._works; const r = rng(this.SEED), out = [], shut = this.shut(); let bag = [], last;
    const next = (room, ow) => { for (let t = 0; t < 30; t++) { if (!bag.length) bag = [...WORKBAG, 'jump'].sort(() => r() - .5); const i = bag.findIndex(k => k !== last && !(ow && (k === 'flag' || k === 'jump')) && (WORKS[k] ? WORKS[k][0] : 110) < room); if (i >= 0) return last = bag.splice(i, 1)[0]; bag = []; } return null; };
    for (const e of EDGES) { if (e.road.o.rails || e.road.link || e.road.round || e.road.lanes < 2 || e.len < 190 || shut.includes(e)) continue; const n = Math.max(1, Math.floor(e.len / 330)), part = e.len / n; for (let i = 0; i < n; i++) { const room = part - 72; if (r() < .1) continue; const k = next(room, e.road.ow); if (!k) continue; const L = WORKS[k] ? WORKS[k][0] : 95 + r() * 15; let s, ok = 0; for (let t = 0; t < 8 && !ok; t++) { s = e.s0 + part * i + 36 + r() * (room - L); ok = !this.clear(e.road, s + L / 2, L / 2 + 80) && e.road.flat(s - 50, s + L + 50); } const dir = r() < .5 || e.road.ow ? 1 : -1; if (ok) out.push({ k, road: e.road, s0: s, s1: s + L, lo: e.s0 + part * i + 36, hi: e.s0 + part * (i + 1) - 36, dir, seed: r() * 1e9 | 0 }); } }
    return this._works = out;
  },
  works(M) { // this month's version
    return (this._m = this._m || {})[M] = this._m[M] || this.slots().map(w => { let k = this.kind(w.k, M); if (k === w.k) return w; const fits = q => !(w.road.ow && (q === 'flag' || q === 'jump')) && (WORKS[q] ? WORKS[q][0] : 105) <= w.hi - w.lo; if (!fits(k)) k = this.RING.find(q => q !== this.ring(M) && q !== this.ring(M + 1) && fits(q)) || (w.road.ow ? 'slalom' : 'jump'); if (!fits(k)) return null; const L = WORKS[k] ? WORKS[k][0] : 105, s0 = clamp((w.s0 + w.s1 - L) / 2, w.lo, w.hi - L); return { ...w, k, s0, s1: s0 + L }; }).filter(Boolean);
  },
  hard(a, b) { // how rough a route is, the same whatever month it is
    const p = findPath(PLACES[a], PLACES[b], new Set(this.shut().map(e => e.id))), on = (road, s, dir) => p.legs.some(l => l.road === road && (!dir || l.dir === dir) && s > Math.min(l.s0, l.s1) && s < Math.max(l.s0, l.s1)); let n = p.len / 700 + p.turns.length * .35; for (const w of this.slots()) if (on(w.road, (w.s0 + w.s1) / 2, w.dir)) n += 1.2; return n;
  },
  trip(L) { const a = PLACES[L.a], b = PLACES[L.b], len = findPath(a, b).len, p = findPath(a, b, new Set(this.shut().map(e => e.id))); return { len, way: p.len, n: this.works(this.month(L)).filter(w => p.legs.some(l => l.road === w.road && l.dir === w.dir && w.s0 > Math.min(l.s0, l.s1) && w.s1 < Math.max(l.s0, l.s1))).length }; },
  open(puddle, M) { // put everything back where it belongs
    HZ.puddle = puddle; if (this.built !== M) this.build(M); HZ.blocks = new Map(); HZ.loose = []; HZ.growth = 1; HZ.last = null; for (const [o, p] of this.home) Object.assign(o, p); for (const h of HZ.zoneHoles) h.hit = 0; this.on.clear(); this.nt = -9; this.in = null; this.found = new Set();
  },
  build(M) { // plan the whole town; the cones and machines go up as you get near them
    HZ.clear(); Object.assign(HZ, { seed: this.SEED, diff: 2, start: null, plan: new Map() }); this.built = M; this.site = []; this.home = []; this.todo = [];
    if (!this.parts) { this.parts = []; this.prt = new Map(); for (const R of ROADS) { if (R.link || R.round || R.ow && R.lanes === 1) continue; const n = Math.max(1, Math.round(R.len / 400)), l = []; for (let i = 0; i < n; i++) { const s0 = R.len * i / n, s1 = R.len * (i + 1) / n, c = R.at((s0 + s1) / 2); l.push({ odd: null, id: this.parts.length + i, R, s0, s1, x: c.x, z: c.z, h: (s1 - s0) / 2 }); } this.parts.push(...l); this.prt.set(R.id, l); } } for (const c of this.parts) c.odd = null;
    const add = (kind, road, s0, s1, fn, o) => { const c = road.at((s0 + s1) / 2), z = { kind, road, s0, s1, fn, x: c.x, z: c.z, ...o }; let l = HZ.plan.get(road.id); if (!l) HZ.plan.set(road.id, l = []); l.push(z); this.todo.push(z); };
    for (const [x, l, d] of [[2.62, 120, 1], [4.14, 130, -1], [3.18, 110, 1]]) { const h = this.farnam(x, l); if (h) { const dir = h.road.ow ? 1 : d; add('lane', h.road, h.s, h.s + l, () => HZ.addZone(h.road, h.s, h.s + l, dir, 'lane', rng(this.SEED + x * 100 | 0)), { dir }); } }
    this.shut().forEach((e, i) => { HZ.closed.add(e.id); add('full', e.road, e.s0, e.s1, () => HZ.closeEdge(e, rng(this.SEED + 77 * i)), { edge: e, dir: 1 }); });
    for (const w of this.works(M)) add(w.k, w.road, w.s0, w.s1, () => HZ.addWork(w.k, w.road, w.s0, w.s1, w.dir, rng(w.seed)), { dir: w.dir, clean: WORKS[w.k] ? 1 : 0 });
  },
  farnam(x, l) { // the streetcar dig, on whichever piece of Farnam runs through here
    let b = null, bd = 1e9; for (const R of ROADS) if (R.name === 'Farnam St' && !R.link && R.lanes > 1) for (const e of R.edges) if (e.len > l + 30) { const s = e.s0 + (e.len - l) / 2, d = Math.abs(R.at(s + l / 2).x - (x * S + l / 2)); if (d < bd && !this.clear(R, s + l / 2, l / 2 + 30)) { bd = d; b = { road: R, s }; } } return bd < 500 ? b : null;
  },
  lay(z) { // put one work zone up
    const n0 = HZ.liveG.children.length, p0 = HZ.zoneProps.length; HZ.B = new Builder(); z.fn(); for (const m in HZ.B.b) { const me = new THREE.Mesh(HZ.B.b[m].geo(), m === 'plate' ? (HZ.plateM || (HZ.plateM = new THREE.MeshStandardMaterial({ map: TEX.plate, color: 0xe0a21a, roughness: .55, metalness: .25, vertexColors: true }))) : MATS[m]); me.castShadow = me.receiveShadow = true; HZ.siteG.add(me); this.site.push({ me, x: z.x, z: z.z }); } for (const g of HZ.liveG.children.slice(n0)) this.site.push({ me: g, x: z.x, z: z.z });
    for (const o of HZ.zoneProps.slice(p0)) this.home.push([o, { x: o.x, y: o.y, z: o.z, ang: o.ang, up: 1, vx: 0, vy: 0, vz: 0, rx: 0, rz: 0, wx: 0, wz: 0, wy: 0 }]); HZ.last = null;
  },
  near(now) { // only the streets around you are awake
    if (!this.parts || !now && G.t - this.nt < .25 && Math.hypot(P.x - this.px, P.z - this.pz) < 60) return; this.nt = G.t; this.px = P.x; this.pz = P.z;
    { let n = 0; this.todo = this.todo.filter(z => { if (n > 0 && !now || Math.hypot(z.x - P.x, z.z - P.z) > 620 + (z.s1 - z.s0) / 2) return true; n++; this.lay(z); return false; }); }
    for (const s of this.site) s.me.visible = Math.hypot(s.x - P.x, s.z - P.z) < (G.lite ? 300 : 520);
    for (const c of this.parts) { const d = Math.hypot(c.x - P.x, c.z - P.z) - c.h, on = this.on.get(c.id); if (!on && d < 230) this.wake(c); else if (on && d > 330) { this.on.delete(c.id); for (const k in on.ev) { const gone = new Set(on.ev[k]); EV[k] = EV[k].filter(o => !gone.has(o)); } for (const b of on.ev.beasts) EV.g.remove(b.g); for (const t of on.wr) WR.g.remove(t.g); const w = new Set(on.wr); WR.things = WR.things.filter(t => !w.has(t)); } }
  },
  wake(c) {
    const r = rng(hash2(c.id + 1, this.SEED)), n = WR.things.length; WR.fill(c, r); const wr = WR.things.slice(n), ks = ['people', 'pengs', 'bills', 'beasts', 'jumps'], old = {}, ev = {}; for (const k of ks) { old[k] = EV[k]; EV[k] = []; }
    EV.fill({ len: 190 + c.s1 - c.s0, legs: [{ road: c.R, s0: c.s0, s1: c.s1, dir: 1, at: 150 }] }, rng(hash2(c.id + 1, this.SEED + 9)), c.id); for (const k of ks) { ev[k] = EV[k]; EV[k] = old[k].concat(ev[k]); } this.on.set(c.id, { wr, ev });
  },
  spots(c) { // up to three per stretch of street, clear of roadwork, corners and starts
    if (c.odd) return c.odd; const r = rng(hash2(c.id + 1, this.SEED)), out = [], ok = s => !(HZ.zoneAt(c.R, s, 40) || this.clear(c.R, s, 60) || c.R.stops.some(t => t.node.arms.length > 1 && Math.abs(t.s - s) < Math.max(38, reachOf(t.arm, Math.sign(s - t.s) || 1) + 20)) || !c.R.flat(s - 25, s + 25) || out.some(o => Math.abs(o.s - s) < 85) || s < c.s0 + 20 || s > c.s1 - 20); if (c.R.hw >= 3) for (let j = 0; j < 3; j++) { const dir = r() < .5 || c.R.ow ? 1 : -1, seed = r() * 1e9 | 0; for (let t = 0; t < 7; t++) { const s = c.s0 + (j + r()) * (c.s1 - c.s0) / 3; if (ok(s)) { out.push({ j, s, dir, seed }); break; } } } return c.odd = out;
  },
  odd(road, s, pad) { const l = this.prt && this.prt.get(road.id); return !!l && l.some(c => s > c.s0 - pad && s < c.s1 + pad && this.spots(c).some(o => Math.abs(o.s - s) < pad)); },
  // Cars never box you in: no two side by side, they take the lane with the pothole, and they hurry through where there is one way past.
  manners(c, cs, want, zn, me, P, rush) {
    const R = c.road, n = R.lanes; for (const q of cs) if (q !== c && !(q.hit > 0) && q.road === R && q.dir === c.dir && q.lane !== c.lane) { const g = (q.s - c.s) * c.dir; if (q.v > 8 && g >= 0 && g < 24 && (g > 0 || q.x > c.x)) want = Math.min(want, Math.max(3, q.v - 4)); }
    let tight = !!zn && zn.kind !== 'full' && (zn.dir === c.dir || zn.kind === 'flag' || zn.kind === 'jump'); const b = Math.floor(c.s / BLOCK);
    if (!zn) for (let i = -1; i < 3; i++) { const k = b + i * c.dir; if (k < 0 || k * BLOCK > R.len) continue; for (const h of HZ.block(R, k).holes) { const g = (h.s - c.s) * c.dir; if (h.d === c.dir && g > -14 && g < 48) c.lane = Math.min(h.l, n - 1); } }
    if (!tight && this.odd(R, c.s + c.dir * 22, 34)) tight = true;
    if (tight && me && me.road === R && want > 5) { const back = (c.s - me.s) * c.dir, same = (P.vx * Math.sin(c.ang) - P.vz * Math.cos(c.ang)) > 3; if (same && back > 0 && back < 75) { rush(1); return Math.max(want, Math.min(28, P.speed + 3)); } }
    if (zn && zn.kind === 'flag' && zn.dir && me && me.road === R && want > 5 && c.s > zn.s0 - 4 && c.s < zn.s1 + 4 && Math.abs(c.s - me.s) < 260) { rush(1); return 24; } // clear the single lane before you get there
    return want;
  },
  secret() { // made it through a closed street
    if (G.auto || G.state !== 'drive') return; const w = nearRoad(P.x, P.z, -1, 1, P.y); if (!w) return; const I = this.in;
    if (I) { const m = (I.z.s0 + I.z.s1) / 2; if (w.road === I.z.road && !this.found.has(I.z.edge.id) && (w.s - m) * I.side < -26) { this.found.add(I.z.edge.id); say('Secret shortcut', `${I.z.road.name} was never really closed`, 'good'); SND.win(); } if (w.road !== I.z.road ? Math.hypot(I.z.road.at(m).x - P.x, I.z.road.at(m).z - P.z) > (I.z.s1 - I.z.s0) / 2 + 40 : w.s < I.z.s0 - 5 || w.s > I.z.s1 + 5) this.in = null; return; }
    const z = HZ.zones.find(q => q.kind === 'full' && q.road === w.road && w.s > q.s0 && w.s < q.s1); if (z) this.in = { z, side: Math.sign(w.s - (z.s0 + z.s1) / 2) || 1 };
  },
};
