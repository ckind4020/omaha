// The route shown before a level, and the real cut-throughs you find by driving them.
const CUT = { got: new Set(), run: {}, list: ROADS.filter(r => r.o.cut) };
try { const a = JSON.parse(localStorage.getItem('omaha-cuts') || '[]'); if (Array.isArray(a)) for (const n of a) if (CUT.list.some(r => r.name === n)) CUT.got.add(n); } catch { }
const hidden = r => !!r.o.cut && !CUT.got.has(r.name); // on the street, not on the map
CUT.watch = function () { // drive a good piece of one and it is yours for good
  if (G.auto || G.state !== 'drive') return; const w = nearRoad(P.x, P.z); if (!w || w.edge > 1 || !hidden(w.road)) { this.last = null; return; }
  const l = this.last; if (l && l.r === w.road) { const d = Math.abs(w.s - l.s); if (d < 30) this.run[w.road.id] = (this.run[w.road.id] || 0) + d; } this.last = { r: w.road, s: w.s };
  if ((this.run[w.road.id] || 0) < Math.min(230, w.road.len * .5)) return; this.got.add(w.road.name); try { localStorage.setItem('omaha-cuts', JSON.stringify([...this.got])); } catch { }
  say(w.road.name, `Shortcut ${this.got.size} of ${this.list.length}. It is on your map now`, 'good'); SND.win();
};
// ---------- the whole route, for three seconds ----------
const PRE = { on: false, cv: null, base: null };
PRE.show = function () { this.on = true; G.count = 4.4; const e = $('route'); $('rtt').textContent = G.trip.t; $('rsub').textContent = `${miles(HZ.planned.len)} miles, ${HZ.planned.turns.length} turn${HZ.planned.turns.length === 1 ? '' : 's'}`; e.hidden = false; $('big').hidden = true; document.body.classList.add('look'); this.paint(); };
PRE.hide = function () { this.on = false; $('route').hidden = true; document.body.classList.remove('look'); };
PRE.tick = function () { if (!this.on) return; if (G.count <= 1.4) this.hide(); else this.line(clamp((4.4 - G.count) / 1.5, 0, 1)); };
PRE.paint = function () {
  const cv = $('rmap'), b = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), W = cv.width = Math.max(200, b.width * dpr | 0), Hh = cv.height = Math.max(200, b.height * dpr | 0), pts = []; for (const l of HZ.planned.legs) for (let s = 0, L = Math.abs(l.s1 - l.s0); s <= L; s += Math.min(14, L || 1)) { const p = l.road.at(l.s0 + l.dir * s); pts.push([p.x, p.z]); if (!L) break; } const q = l => l.road.at(l.s1), e = q(HZ.planned.legs[HZ.planned.legs.length - 1]); pts.push([e.x, e.z]);
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  const u = Math.min(W, Hh), side = W > Hh * 1.25, cap0 = $('rcap'), top = side ? 0 : (cap0.offsetHeight + 18) * dpr, lft = side ? (cap0.offsetLeft + cap0.offsetWidth) * dpr : 0, pad = u * .12, z = Math.min((W - lft - pad * 2) / (x1 - x0 + 1), (Hh - top - pad * 2) / (z1 - z0 + 1), u / 900), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, X = x => (W + lft) / 2 + (x - cx) * z, Y = y => (Hh + top) / 2 + (y - cz) * z, f = Math.round(u * .034), c = this.base = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d'); g.fillStyle = '#22272a'; g.fillRect(0, 0, W, Hh);
  g.fillStyle = '#2c5570'; g.beginPath(); g.moveTo(W + 9, -9); for (let y = -9; y <= Hh + 9; y += 9) g.lineTo(X(riverX((y - (Hh + top) / 2) / z + cz)), y); g.lineTo(W + 9, Hh + 9); g.fill(); g.lineCap = g.lineJoin = 'round';
  const road = r => { g.beginPath(); for (let i = 0; i <= r.n; i += 2) g.lineTo(X(r.px[i]), Y(r.pz[i])); g.lineTo(X(r.px[r.n]), Y(r.pz[r.n])); g.stroke(); }; for (const r of ROADS) if (!hidden(r)) { g.strokeStyle = r.o.cut ? '#7fbf9a' : r.lanes === 3 ? '#7c878f' : '#59636a'; g.lineWidth = u * (r.lanes === 3 ? .0085 : .006); if (r.o.cut) g.setLineDash([u * .012, u * .012]); road(r); g.setLineDash([]); }
  g.font = `700 ${f}px "Barlow Condensed",Arial`; g.textBaseline = 'middle'; g.textAlign = 'center'; const put = [], names = new Map(); for (const l of HZ.planned.legs) { const n = names.get(l.road.name) || { L: 0 }, L = Math.abs(l.s1 - l.s0); n.L += L; if (!(n.b > L)) { n.b = L; const p = l.road.at((l.s0 + l.s1) / 2); n.x = p.x; n.z = p.z; n.v = Math.abs(p.tz) > Math.abs(p.tx); } names.set(l.road.name, n); }
  this.tags = []; for (const [n, o] of [...names].sort((a, b) => b[1].L - a[1].L)) { const t = short(n), w = g.measureText(t).width + f * .7; for (const s of [1, -1, 1.9, -1.9]) { const x = clamp(X(o.x) + (o.v ? s * (w / 2 + u * .02) : 0), lft + w / 2 + 6, W - w / 2 - 6), y = clamp(Y(o.z) + (o.v ? 0 : s * (f * .6 + u * .02)), top + f, Hh - f); if (put.some(p => Math.abs(p[0] - x) < (p[2] + w) / 2 + 3 && Math.abs(p[1] - y) < f * 1.25)) continue; put.push([x, y, w]); this.tags.push([t, x, y, w]); break; } }
  Object.assign(this, { cv, pts: pts.map(p => [X(p[0]), Y(p[1])]), u, f }); this.shut = HZ.zones.filter(q => q.kind === 'full').map(q => { const p = q.road.at((q.s0 + q.s1) / 2); return [X(p.x), Y(p.z)]; }); this.line(0);
};
PRE.line = function (t) {
  const g = this.cv.getContext('2d'), u = this.u, f = this.f, n = Math.max(1, Math.round((this.pts.length - 1) * t * (2 - t))); g.drawImage(this.base, 0, 0); g.lineCap = g.lineJoin = 'round';
  for (const [w, c] of [[.026, '#15171a'], [.017, '#ff8a1f']]) { g.lineWidth = u * w; g.strokeStyle = c; g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(...this.pts[i]); g.stroke(); }
  for (const p of this.shut) { g.strokeStyle = '#ff5a45'; g.lineWidth = u * .007; const k = u * .011; g.beginPath(); g.moveTo(p[0] - k, p[1] - k); g.lineTo(p[0] + k, p[1] + k); g.moveTo(p[0] + k, p[1] - k); g.lineTo(p[0] - k, p[1] + k); g.stroke(); }
  const dot = (p, c, r) => { g.fillStyle = c; g.strokeStyle = '#fff'; g.lineWidth = u * .006; g.beginPath(); g.arc(p[0], p[1], u * r, 0, 7); g.fill(); g.stroke(); }; dot(this.pts[this.pts.length - 1], '#ff8a1f', .019); dot(this.pts[0], '#14a05c', .016);
  g.font = `700 ${f}px "Barlow Condensed",Arial`; g.textBaseline = 'middle'; g.textAlign = 'center'; for (const [t2, x, y, w] of this.tags) { g.fillStyle = 'rgba(21,23,26,.9)'; g.fillRect(x - w / 2, y - f * .6, w, f * 1.2); g.fillStyle = '#f3efe2'; g.fillText(t2, x, y + f * .06); }
};
