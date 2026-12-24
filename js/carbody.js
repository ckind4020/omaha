// Car bodies as smooth lofted shells: rounded noses, curved glass, real wheel arches.
// Front is -z. Each shape is a set of profiles along its length.
const VT = {
  sedan: { L: 4.6, W: 1.84, wb: 1.38, wr: .33, top: [[-2.3, .6], [-2.05, .72], [-1.5, .82], [-.85, .93], [.9, .95], [1.6, .97], [2.1, .93], [2.3, .8]], cab: [-1.0, -.12, .78, 1.68], roof: 1.44, bw: .8, rw: .58, pil: [.34] },
  hatch: { L: 4.1, W: 1.78, wb: 1.27, wr: .32, top: [[-2.05, .62], [-1.8, .76], [-1.3, .86], [-.8, .97], [1.2, 1.0], [1.8, .98], [2.05, .82]], cab: [-1.05, -.2, 1.35, 1.95], roof: 1.52, bw: .79, rw: .6, pil: [.3, 1.05] },
  suv: { L: 4.8, W: 1.96, wb: 1.42, wr: .39, top: [[-2.4, .74], [-2.2, .92], [-1.6, 1.02], [-.95, 1.1], [1.9, 1.12], [2.25, 1.08], [2.4, .9]], cab: [-1.1, -.35, 1.85, 2.3], roof: 1.8, bw: .86, rw: .69, pil: [.32, 1.32] },
  pickup: { L: 5.5, W: 2.0, wb: 1.75, wr: .41, top: [[-2.75, .78], [-2.5, .97], [-1.9, 1.06], [-1.2, 1.12], [.6, 1.13], [2.6, 1.12], [2.75, 1.0]], cab: [-1.3, -.55, .4, .72], roof: 1.86, bw: .87, rw: .69, pil: [-.05], bed: [.86, 2.6] },
  van: { L: 5.6, W: 2.06, wb: 1.8, wr: .37, top: [[-2.8, .74], [-2.6, .95], [-2.2, 1.1], [-1.9, 1.18], [2.6, 1.2], [2.8, 1.1]], cab: [-2.25, -1.45, 2.6, 2.78], roof: 2.42, bw: .98, rw: .86, pil: [-.55], solid: -.5 },
  limo: { L: 8.2, W: 1.9, wb: 2.95, wr: .34, top: [[-4.1, .62], [-3.85, .75], [-3.2, .86], [-2.5, .95], [2.5, .97], [3.4, .98], [3.85, .94], [4.1, .82]], cab: [-2.7, -1.8, 2.3, 3.25], roof: 1.5, bw: .82, rw: .62, pil: [-1.05, -.1, .85, 1.75] },
  bus: { L: 11, W: 2.55, wb: 3.3, wr: .5, top: [[-5.5, 1.1], [-5.35, 1.2], [5.35, 1.2], [5.5, 1.1]], cab: [-5.48, -5.2, 5.25, 5.47], roof: 3.1, bw: 1.25, rw: 1.12, pil: [-3.6, -2.2, -.8, .6, 2, 3.4, 4.6], bus: 1 },
};
function keyed(K0, z) { if (z <= K0[0][0]) return K0[0][1]; for (let i = 1; i < K0.length; i++) if (z <= K0[i][0]) { const t = (z - K0[i - 1][0]) / (K0[i][0] - K0[i - 1][0]); return lerp(K0[i - 1][1], K0[i][1], t * t * (3 - 2 * t)); } return K0[K0.length - 1][1]; }
// rows of half-rings -> a smooth skin; paintBy says which bucket and colour each cell gets
function skin(zs, ring, paintBy, put, grow = 0) {
  const G2 = zs.map(z => { const h = ring(z), M = h.length - 1, r = []; for (let j = 0; j <= M; j++) r.push([h[j][0], h[j][1], z]); for (let j = M - 1; j >= 0; j--) r.push([-h[j][0], h[j][1], z]); return r; }), n = G2[0].length, M = (n - 1) / 2, N = G2.map((r, i) => r.map((p, j) => { const a = r[Math.min(n - 1, j + 1)], b = r[Math.max(0, j - 1)], c = G2[Math.min(zs.length - 1, i + 1)][j], d = G2[Math.max(0, i - 1)][j], u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]], x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0], l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }));
  for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < n - 1; j++) { const s = j < M ? 1 : -1, jj = j < M ? j : n - 2 - j, t = paintBy((zs[i] + zs[i + 1]) / 2, jj, s); if (!t) continue; put(t[0], [G2[i][j], G2[i][j + 1], G2[i + 1][j + 1], G2[i + 1][j]].map((p, q) => { const m = [N[i][j], N[i][j + 1], N[i + 1][j + 1], N[i + 1][j]][q]; return grow ? [p[0] + m[0] * grow, p[1] + m[1] * grow, p[2] + m[2] * grow] : p; }), [N[i][j], N[i][j + 1], N[i + 1][j + 1], N[i + 1][j]], t[1]); }
}
function carShape(k, hi) {
  const t = VT[k], a = t.W / 2, H2 = t.L / 2, y0 = t.bus ? .36 : .25, top = z => keyed(t.top, z), end = z => clamp((Math.abs(z) - (H2 - .6)) / .6, 0, 1), wid = z => a * (1 - .17 * end(z) ** 3), Ra = t.wr + .075;
  const bot = z => { let b = y0 + .09 * end(z) ** 2; for (const w of [-t.wb, t.wb]) { const d = Math.abs(z - w); if (d < Ra) b = Math.max(b, t.wr + Math.sqrt(Ra * Ra - d * d)); } return b; };
  const body = z => { const T = top(z), w = wid(z), sh = T - .075, b = Math.min(bot(z), sh - .05); return [[w * .955, b], [w * (b > .5 ? 1.012 : 1), lerp(b, sh, .34)], [w * .995, lerp(b, sh, .72)], [w * .95, sh], [w * .85, T - .018], [w * .48, T + .018], [0, T + .03]]; };
  let zs = []; const n = hi ? 24 : 7; for (let i = 0; i <= n; i++) zs.push(-H2 + t.L * i / n); for (const w of [-t.wb, t.wb]) for (const q of hi ? [1.001, .97, .86, .66, .4, .13] : [1.001, .72, .2]) zs.push(w - Ra * q, w + Ra * q); zs.push(-H2 + .1, H2 - .1, ...(hi ? [-H2 + .04, H2 - .04, -H2 + .24, H2 - .24] : [])); zs = zs.sort((p, q) => p - q).filter((z, i, l) => !i || z - l[i - 1] > .012);
  const [c0, c1, c2, c3] = t.cab, belt = z => top(z) - .03, roofAt = z => { const cr = t.roof - .035 * ((z - (c1 + c2) / 2) / ((c2 - c1) / 2)) ** 2; if (z < c1) { const u = (z - c0) / (c1 - c0); return lerp(belt(z), t.roof - .035, 1 - (1 - u) ** 1.35); } if (z > c2) { const u = (c3 - z) / (c3 - c2); return lerp(belt(z), t.roof - .035, 1 - (1 - u) ** 1.35); } return cr; };
  const cabin = z => { const B0 = belt(z), h = Math.max(B0 + .004, roofAt(z)), at = y => lerp(t.bw, t.rw, clamp((y - B0) / (t.roof - B0), 0, 1)) + .05 * Math.sin(clamp((y - B0) / (t.roof - B0), 0, 1) * Math.PI), e = h - B0, m = Math.min(.075, e * .3); return [[t.bw, B0 - .03], [at(B0 + e * .45), B0 + e * .45], [at(h - m), h - m], [at(h) * .92, h - m * .22], [at(h) * .5, h + .012], [0, h + .02]]; };
  let cz = []; const m = hi ? 7 : 3; for (let i = 0; i <= m; i++) cz.push(lerp(c0, c1, i / m), lerp(c2, c3, i / m)); for (let i = 1; i < (hi ? 5 : 2); i++) cz.push(lerp(c1, c2, i / (hi ? 5 : 2))); for (const p of t.pil) cz.push(p - .045, p + .045); if (t.solid !== undefined) cz.push(t.solid); cz = cz.sort((p, q) => p - q).filter((z, i, l) => !i || z - l[i - 1] > .012);
  const glassy = (z, j) => { if (z < c1 || z > c2) return j >= 3 || j < 2 ? !(t.solid !== undefined && z > c2) : false; if (j >= 2) return false; if (t.solid !== undefined && z > t.solid) return false; return !t.pil.some(p => Math.abs(z - p) < .05) && !(z < c1 + .07 && z > c1) && !(z > c2 - .09); };
  return { t, a, H2, body, zs, cabin, cz, glassy, wid, top, bot };
}
const GLASS = '#33434e';
function buildBody(k, hi, put, o = {}) { // put(kind, 4 points, 4 normals, colour): p paint, t trim, l lamp, r tail lamp
  const c = carShape(k, hi), { t, H2 } = c;
  skin(c.zs, c.body, (z, j, s) => o.hood ? (z < c.t.cab[0] + .1 && j >= 2 ? ['p', '#ffffff'] : null) : j === 0 && Math.abs(z) > H2 - .24 ? ['t', '#34373a'] : j === 0 ? ['p', '#dcdcdc'] : (j === 2 && z < -H2 + .24 && !t.bus) ? ['l', '#fff3d0'] : (j === 2 && z > H2 - .24) ? ['r', '#d8201a'] : ['p', '#ffffff'], put); if (o.hood) return c;
  // nose and tail, gently bowed
  for (const e of [-1, 1]) { const R2 = c.body(e * H2), K2 = hi ? 10 : 4; for (let j = 0; j < R2.length - 1; j++) for (let q = 0; q < K2; q++) { const P0 = (jj, qq) => { const u = 1 - 2 * qq / K2, x = R2[jj][0] * u; return [x, R2[jj][1], e * (H2 + .085 * (1 - u * u) * (jj < 5 ? 1 : .2))]; }, N0 = (jj, qq) => { const u = 1 - 2 * qq / K2, v = [u * .5, (jj - 2) * .13, e], l = Math.hypot(...v); return v.map(x => x / l); }, edge = q < K2 * .28 || q >= K2 * .72, mid = q >= K2 * .3 && q < K2 * .7; let col = ['p', '#ffffff']; if (j === 0) col = ['t', '#34373a']; else if (e < 0 && j === 2 && edge) col = ['l', '#fff3d0']; else if (e < 0 && (j === 1 || j === 2) && !edge) col = ['t', '#15181b']; else if (e > 0 && j === 2 && edge) col = ['r', '#d8201a']; else if (e > 0 && j === 1 && mid) col = ['t', '#e6e4da']; const pp = [[j, q], [j, q + 1], [j + 1, q + 1], [j + 1, q]]; if (e > 0) pp.reverse(); put(col[0], pp.map(v => P0(...v)), pp.map(v => N0(...v)), col[1]); } }
  skin(c.cz, c.cabin, (z, j) => c.glassy(z, j) ? ['t', GLASS] : ['p', '#ffffff'], put);
  return c;
}
function bodyGeo(k, wheels = true, split = false) {
  const B = { p: new Builder(), t: new Builder(), l: new Builder(), r: new Builder(), h: new Builder() }, push = kind => (_, P4, N4, col) => { }, put = (kind, P4, N4, col) => { const b = B[kind].k('m'), i = b.p.length / 3, cc = C(col); for (let q = 0; q < 4; q++) { b.p.push(...P4[q]); b.n.push(...N4[q]); b.c.push(...cc); } b.u.push(0, 0, 1, 0, 1, 1, 0, 1); b.i.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  const c = buildBody(k, true, put), { t, a, H2 } = c, T = B.t;
  T.box('m', 0, .17, 0, t.W - .5, t.bus ? .8 : .42, t.L * .84, '#101214'); // underbody, seen through the arches
  if (t.bed) T.box('m', 0, 1.1, (t.bed[0] + t.bed[1]) / 2, t.W * .8, .055, t.bed[1] - t.bed[0], '#1d2023');
  if (t.bus) { T.box('m', 0, 3.1, 1, 1.7, .26, 4.6, '#d8d8d4'); B.l.box('m', 0, 2.78, -H2 - .06, 1.7, .24, .06, '#ff9d2e', 0, null); }
  else { for (const s of [-1, 1]) { B.p.dome('m', s * (t.bw + .16), c.top(t.cab[0] + .5) + .03, t.cab[0] + .42, .1, '#ffffff', 8, 4, 1.05); B.p.box('m', s * (t.bw + .05), c.top(t.cab[0] + .5), t.cab[0] + .42, .14, .035, .06, '#ffffff'); }
    // door shut lines and handles follow the curve of the side
    const lines = [t.cab[0] + .32, ...t.pil, t.cab[2] - (t.bed ? -.12 : 0)].filter(z => Math.abs(Math.abs(z) - t.wb) > t.wr * .6); for (const z of lines) skin([z - .008, z + .008], c.body, (_, j) => j < 3 ? ['t', '#24282b'] : null, put, .004); for (const z of t.pil) for (const s of [-1, 1]) T.box('m', s * (c.wid(z) + .006), c.top(z) - .2, z - .16, .03, .03, .17, '#c9cdd0'); }
  if (wheels) for (const s of [-1, 1]) for (const z of [-t.wb, t.wb]) wheel(T, 'm', s * (a - .125), t.wr, z, t.wr, .24);
  if (split) { const hb = B.h, hp = (kind, P4, N4, col) => { const b = hb.k('m'), i = b.p.length / 3; for (let q = 0; q < 4; q++) { b.p.push(...P4[q]); b.n.push(...N4[q]); b.c.push(1, 1, 1); } b.u.push(0, 0, 1, 0, 1, 1, 0, 1); b.i.push(i, i + 1, i + 2, i, i + 2, i + 3); }; buildBody(k, true, hp, { hood: 1 }); const db = new Builder(); skin([-.62, -.5, -.36, -.2, -.05, .1, .24, .33], c.body, (_, j, s) => s > 0 && j < 4 ? ['p', '#ffffff'] : null, (kind, P4, N4) => { const b = db.k('m'), i = b.p.length / 3; for (let q = 0; q < 4; q++) { b.p.push(...P4[q]); b.n.push(...N4[q]); b.c.push(1, 1, 1); } b.u.push(0, 0, 1, 0, 1, 1, 0, 1); b.i.push(i, i + 1, i + 2, i, i + 2, i + 3); }, .003);
    return { paint: B.p.b.m.geo(), trim: B.t.b.m.geo(), lamp: B.l.b.m.geo(), tail: B.r.b.m.geo(), hood: hb.b.m.geo(), door: db.b.m.geo() }; }
  const L = B.l.k('m'), R3 = B.r.b.m; if (R3) { const o = L.p.length / 3; L.p.push(...R3.p); L.n.push(...R3.n); L.c.push(...R3.c); L.u.push(...R3.u); L.i.push(...R3.i.map(i => i + o)); }
  return { paint: B.p.b.m.geo(), trim: B.t.b.m.geo(), lamp: L.geo() };
}
// light version baked into the ground for parked cars
const PARKED = {};
function parked(kind) {
  if (PARKED[kind]) return PARKED[kind]; const q = [], c = carShape(kind, false), { t, H2 } = c, put = (k, P4, N4, col) => q.push([P4, N4, k === 'p' ? null : col]);
  const thin = (l, gap) => l.filter((z, i) => !i || i === l.length - 1 || z - l[i - 1] > gap), zs = [-H2]; for (const w of [-t.wb, t.wb]) zs.push(w - t.wr - .08, w - .2, w + .2, w + t.wr + .08); zs.push(H2);
  skin(zs.sort((a, b) => a - b), z => { const r = c.body(z); return [r[0], r[2], r[3], r[6]]; }, (z, j) => ['p', '#fff'], put);
  for (const e of [-1, 1]) { const r = c.body(e * H2), v = [[r[0][0], r[0][1]], [-r[0][0], r[0][1]], [-r[3][0], r[3][1]], [r[3][0], r[3][1]]].map(a => [a[0], a[1], e * H2]), w = [[r[3][0], r[3][1]], [-r[3][0], r[3][1]], [-.2, r[6][1]], [.2, r[6][1]]].map(a => [a[0], a[1], e * H2]); for (const u of [v, w]) { if (e > 0) u.reverse(); q.push([u, u.map(() => [0, 0, e]), null]); } for (const s of [-1, 1]) { const x = s * r[2][0] * .72, y = r[2][1], u = [[x + .17, y - .06], [x - .17, y - .06], [x - .17, y + .06], [x + .17, y + .06]].map(a => [a[0], a[1], e * (H2 + .012)]); if (e > 0) u.reverse(); q.push([u, u.map(() => [0, 0, e]), e < 0 ? '#efe9d6' : '#9c211a']); } }
  const [c0, c1, c2, c3] = t.cab; skin([c0, c1, c2, c3], z => { const r = c.cabin(z); return [r[0], r[2], r[5]]; }, (z, j) => (z > c1 && z < c2 && j === 1) ? ['p', '#fff'] : ['t', GLASS], put);
  for (const s of [-1, 1]) for (const z of [-t.wb, t.wb]) { const x = s * (t.W / 2 + .005), P0 = (i, r) => [x, t.wr + Math.cos(i / 6 * 6.283) * r, z + Math.sin(i / 6 * 6.283) * r]; for (const [r, c2] of [[t.wr, '#17181a'], [t.wr * .6, '#9da1a4']]) for (const o of [0, 3]) { const v = [P0(o, r), P0(o + 1, r), P0(o + 2, r), P0(o + 3, r)].map(p => [p[0] + (r < t.wr ? s * .01 : 0), p[1], p[2]]); if (s < 0) v.reverse(); q.push([v, v.map(() => [s, 0, 0]), c2]); } }
  return PARKED[kind] = q;
}
