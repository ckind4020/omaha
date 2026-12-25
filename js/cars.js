// Car bodies, traffic, the player's car and its cockpit.

// ---------- body shapes: paint, trim (glass, tyres, bumpers), lamps ----------
function taper(B, m, y0, y1, a, b, col) { // a,b = [xHalf, zBack, zFront]; front is -z
  const P = (q, y) => [[-q[0], y, q[1]], [q[0], y, q[1]], [q[0], y, q[2]], [-q[0], y, q[2]]], p = P(a, y0), t = P(b, y1), k = B.k(m), c = C(col), uv = [0, 0, 1, 0, 1, 1, 0, 1];
  const nrm = (u, v, w) => { const A = new V3(...u), n = new V3(...v).sub(A).cross(new V3(...w).sub(A)).normalize(); return [n.x, n.y, n.z]; };
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k.quad(p[i], p[j], t[j], t[i], nrm(p[i], p[j], t[j]), uv, c); } k.quad(t[0], t[1], t[2], t[3], [0, 1, 0], uv, c);
}
function wheel(B, m, x, y, z, r, w, side) {
  const k = B.k(m), t = C('#17181a'), n = 14; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, P = (q, o) => [x + o, y + Math.cos(q) * r, z + Math.sin(q) * r], N = [0, Math.cos((a + b) / 2), Math.sin((a + b) / 2)]; k.quad(P(a, -w / 2), P(b, -w / 2), P(b, w / 2), P(a, w / 2), N, [0, 0, 1, 0, 1, 1, 0, 1], t);
    for (const s of [-1, 1]) { const o = s * w / 2, Q = (q, f, oo) => [x + oo, y + Math.cos(q) * r * f, z + Math.sin(q) * r * f], nn = [s, 0, 0]; const tr = (u, v, w2, c) => s > 0 ? k.tri(u, v, w2, nn, c) : k.tri(u, w2, v, nn, c); const q4 = (p1, p2, p3, p4, c) => s > 0 ? k.quad(p1, p2, p3, p4, nn, [0, 0, 1, 0, 1, 1, 0, 1], c) : k.quad(p4, p3, p2, p1, nn, [0, 0, 1, 0, 1, 1, 0, 1], c); q4(Q(a, 1, o), Q(b, 1, o), Q(b, .66, o), Q(a, .66, o), t); q4(Q(a, .66, o), Q(b, .66, o), Q(b, .2, o + s * .02), Q(a, .2, o + s * .02), C(i % 3 ? '#a9adb0' : '#3a3c3e')); tr(Q(a, .2, o + s * .02), Q(b, .2, o + s * .02), [x + o + s * .03, y, z], C('#c9cdd0')); } }
}
// ---------- traffic ----------
const PAINTS = ['#a3201d', '#1f3f73', '#eceae4', '#8f959a', '#1d1f22', '#4d6048', '#b99a55', '#cfd4d8', '#5c7d99', '#7a1d2b', '#d9d2c0', '#2f2f35'];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new V3(), _s = new V3(), _c3 = new THREE.Color();
const carPaint = o => G.lite ? new THREE.MeshStandardMaterial({ roughness: .3, metalness: .2, envMapIntensity: .9, ...o }) : new THREE.MeshPhysicalMaterial({ roughness: .5, metalness: .25, clearcoat: 1, clearcoatRoughness: .07, envMapIntensity: .9, ...o });
let blobT; const blobMat = () => new THREE.MeshBasicMaterial({ map: blobT || (blobT = tex(cnv(64, 128, g => { g.filter = 'blur(9px)'; g.fillStyle = '#fff'; g.fillRect(13, 14, 38, 100); }), false, false)), color: 0, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 });
class Traffic {
  constructor(scene, max) {
    this.max = max; this.cars = []; this.sets = {}; this.mats = { paint: carPaint({ vertexColors: true }), trim: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .22, metalness: .5, envMapIntensity: 1 }), lamp: new THREE.MeshBasicMaterial({ vertexColors: true }) };
    for (const k in VT) { const g = bodyGeo(k), s = {}; for (const p in g) { const m = new THREE.InstancedMesh(g[p], this.mats[p], max); m.count = 0; m.frustumCulled = false; m.castShadow = p !== 'lamp'; m.receiveShadow = p === 'paint'; if (p === 'paint') m.setColorAt(0, _c3.set('#fff')); s[p] = m; scene.add(m); } this.sets[k] = s; }
    this.blob = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), blobMat(), max); this.blob.frustumCulled = false; this.blob.count = 0; this.blob.renderOrder = 3; scene.add(this.blob); this.r = rng(99); this.wait = 0;
  }
  clear() { this.cars.length = 0; }
  spawn(P, near, haz) {
    const r = this.r; for (let tries = 0; tries < 8; tries++) {
      const a = r() * 6.283, d = near ? 60 + r() * 200 : 170 + r() * 110, h = nearRoad(P.x + Math.sin(a) * d, P.z + Math.cos(a) * d); if (!h || h.road.o.cut || h.d > 40 || h.road.lanes === 1) continue;
      const dir = r() < .5 || h.road.ow ? 1 : -1, lane = Math.floor(r() * h.road.lanes), k = r(), type0 = k < .24 ? 'sedan' : k < .4 ? 'hatch' : k < .68 ? 'suv' : k < .86 ? 'pickup' : k < .95 ? 'van' : 'bus', posh = EV && EV.kind === 'rich' && r() < .62; const type = posh ? (r() < .45 ? 'limo' : 'suv') : type0;
      const p = h.road.at(h.s, h.road.laneLat(lane, dir)); if (Math.hypot(p.x - P.x, p.z - P.z) < (near ? 45 : 150)) continue; if (this.cars.some(c => Math.hypot(c.x - p.x, c.z - p.z) < 16 && Math.abs(c.y - p.y) < 3)) continue; if (haz && haz.zoneAt(h.road, h.s, 30)) continue; if (haz && haz.zones.some(z => z.kind === 'full' && z.road === h.road && (z.d1(dir) - h.s) * dir > -5 && (z.d1(dir) - h.s) * dir < 420)) continue; /* nobody drives up to a closed street and parks there */
      const c = { type, road: h.road, s: h.s, dir, lane, lat: h.road.laneLat(lane, dir), v: 9, want: (h.road.cls === 0 ? 17 : 11) + r() * 5, posh, flake: 2 + r() * 7, col: posh ? '#15161a' : type === 'bus' ? '#e9ecec' : pick(r, PAINTS), x: p.x, z: p.z, y: p.y, ang: Math.atan2(p.tx * dir, -p.tz * dir), L: VT[type].L, W: VT[type].W, hit: 0, honk: 0, brake: 0, seen: 0 }; this.cars.push(c); return c;
    }
  }
  update(dt, t, P, haz, evt) {
    const cs = this.cars; for (let i = cs.length - 1; i >= 0; i--) if (Math.hypot(cs[i].x - P.x, cs[i].z - P.z) > 330) cs.splice(i, 1);
    if (cs.length < this.max && (this.wait -= dt) < 0) { this.wait = .12; this.spawn(P, false, haz); }
    const o = {}, me = G.auto ? null : nearRoad(P.x, P.z, -1, 1, P.y);
    for (const c of cs) {
      if (c.hit > 0) { // knocked loose: slides and spins to a stop
        c.x += c.vx * dt; c.z += c.vz * dt; const f = Math.exp(-1.7 * dt); c.vx *= f; c.vz *= f; c.ang += c.w * dt; c.w *= f; c.y = surf(c.x, c.z, c.y); const h = hitSolid(c.x, c.z, 1.2, c.y); if (h) { c.x += h.nx * h.dep; c.z += h.nz * h.dep; const n = c.vx * h.nx + c.vz * h.nz; if (n < 0) { c.vx -= 1.4 * n * h.nx; c.vz -= 1.4 * n * h.nz; } } continue;
      }
      const R = c.road; let want = c.want;
      // lights and road ends
      for (const st of R.stops) { const g = (st.s - c.s) * c.dir; if (g < 0 || g > 60) continue; const arm = st.arm, stop = g - reachOf(arm, -c.dir) - 7 - c.L / 2; if (st.node.real && stop > -3 && signal(st.node, arm.ew, t) > 0) { want = Math.min(want, Math.max(0, stop * .7)); c.lane = R.lanes - 1; } /* they line up on the outside, so the inside lane stays open */ if (stop > -3 && stop < 40 && me && me.road !== R && st.node.arms.length > 1 && !R.link && R.cls > 0 && Math.abs(P.y - c.y) < 3 && P.speed > 7) { const jx = st.node.x - P.x, jz = st.node.z - P.z, jd = Math.hypot(jx, jz); if (jd < 28 + P.speed * 2.6 && jx * P.vx + jz * P.vz > 0) want = Math.min(want, Math.max(0, stop * .9)); } }
      // whoever is in front, the player included
      for (const q of cs) { if (q === c) continue; const dx = q.x - c.x, dz = q.z - c.z; if (Math.abs(dx) + Math.abs(dz) > 45 || Math.abs(q.y - c.y) > 3) continue; const fx = Math.sin(c.ang), fz = -Math.cos(c.ang), al = dx * fx + dz * fz, sd = Math.abs(-dx * fz + dz * fx) ; if (al > 0 && al < 30 && sd < 2) want = Math.min(want, Math.max(0, (al - (c.L + q.L) / 2 - 2.5) * .7)); }
      { const dx = P.x - c.x, dz = P.z - c.z, fx = Math.sin(c.ang), fz = -Math.cos(c.ang), al = dx * fx + dz * fz, sd = Math.abs(-dx * fz + dz * fx); if (al > 0 && al < 26 && sd < 2 && Math.abs(P.y - c.y) < 3) { want = Math.min(want, Math.max(0, (al - c.L / 2 - 5) * .7)); if (al < 12 && (c.honk -= dt) < 0 && P.speed < 4) { c.honk = 3 + this.r() * 5; evt('honk', c); } } }
      const zn = haz && haz.zoneAhead(R, c.s, c.dir, 55); c.hop = 0; if (zn && zn.kind === 'jump' && zn.dir === c.dir) { /* traffic takes the ramp too */ const d = (c.s - zn.d1(c.dir)) * c.dir, u = (d - 39.5) / 23; if (want > 6) want = 17; c.hop = d < 30 ? 0 : u < 0 ? (d - 30) / 9.5 * 1.75 : u < 1 ? 1.75 * (1 - u) + 5 * u * (1 - u) : 0; } else if (zn) { const open = zn.openLane(c.lane); const gd = zn.gate ? (zn.gate(c.dir) - c.s) * c.dir : 0; if (open === null) { if (!zn.gate) want = Math.min(want, Math.max(0, ((zn.d1(c.dir) - c.s) * c.dir - 14) * .6)); else if (gd > c.L / 2) want = Math.min(want, Math.max(0, (gd - c.L / 2 - 2) * .6)); } else if (zn.kind !== 'flag' || gd < 14) c.lane = open; if (zn.clean) want = Math.min(want, 15); } else if (c.lane < 0) c.lane = 0;
      let rush = 0; if (R.lanes > 1) want = CITY.manners(c, cs, want, zn, me, P, r => rush = r);
      if (c.posh && (c.flake -= dt) < 0) { if (c.flake > -2.2) want = 0; else { c.flake = 4 + this.r() * 7; const l = c.lane + (this.r() < .5 ? -1 : 1); if (!zn && l >= 0 && l < R.lanes) c.lane = l; } } // stops dead to look for the hotel
      c.v += clamp(want - c.v, -9 * dt, (rush ? 11 : 3) * dt); c.s += c.v * c.dir * dt; c.brake = want < c.v - .6;
      if ((c.dir > 0 ? R.len - c.s : c.s) < .6) { this.onward(c); if (c.gone) continue; }
      const tl = c.road.laneLat(c.lane, c.dir), dl = clamp(tl - c.lat, -2.2 * dt, 2.2 * dt); c.lat += dl; c.road.at(c.s, c.lat, o); c.x = o.x; c.z = o.z; c.y = o.y + (c.hop || 0); c.ang = Math.atan2(o.tx * c.dir, -o.tz * c.dir) + (dl / dt) * .03 * c.dir;
    }
    for (let i = cs.length - 1; i >= 0; i--) if (cs[i].gone) cs.splice(i, 1);
  }
  onward(c) { // this piece of street ends here: carry on along whatever is straight ahead
    const R = c.road, st = R.stops[c.dir > 0 ? R.stops.length - 1 : 0]; c.gone = 1; if (!st || Math.abs(st.s - c.s) > 3) return; const p = R.at(c.s, c.lat), hx = p.tx * c.dir, hz = p.tz * c.dir; let b = null, bs = .75; for (const a of st.node.arms) if (a.road !== R && !a.road.o.cut) for (const d of a.road.ow ? [1] : [1, -1]) { if ((d > 0 ? a.road.len - a.s : a.s) < 12) continue; const q = a.road.at(a.s + d * 4), k = (q.tx * hx + q.tz * hz) * d - (a.road.link ? .15 : 0) - Math.abs(a.road.lanes - R.lanes) * .02; if (k > bs) { bs = k; b = [a, d]; } } if (!b) return;
    const [a, d] = b, q = onRoad(a.road, p.x, p.z, a.s, 40); c.gone = 0; c.road = a.road; c.dir = d; c.s = d > 0 ? Math.max(q.s, .7) : Math.min(q.s, a.road.len - .7); c.lat = q.lat; const o = {}; let bl = 0, bd = 1e9; for (let l = 0; l < a.road.lanes; l++) { const e = Math.abs(a.road.laneLat(l, d) - q.lat); if (e < bd) { bd = e; bl = l; } } c.lane = bl;
  }
  draw(P) {
    let nb = 0; const n = {}; for (const k in VT) n[k] = 0;
    for (const c of this.cars) { const i = n[c.type]++, s = this.sets[c.type], fx = Math.sin(c.ang) * c.L * .35, fz = -Math.cos(c.ang) * c.L * .35, cy = c.y - (c.hop || 0), a = surf(c.x + fx, c.z + fz, cy + .3), b = surf(c.x - fx, c.z - fz, cy + .3); if (G.roof && c.y > P.y + 3.4) { n[c.type]--; continue; } _e.set(Math.atan2(a - b, c.L * .7), -c.ang, 0, 'YXZ'); _m.compose(_v.set(c.x, (a + b) / 2 + .02, c.z), _q.setFromEuler(_e), _s.set(1, 1, 1)); for (const p in s) s[p].setMatrixAt(i, _m); s.paint.setColorAt(i, _c3.set(c.col)); _m.compose(_v.set(c.x, (a + b) / 2 + .05, c.z), _q, _s.set(c.W * 1.95, 1, c.L * 1.42)); this.blob.setMatrixAt(nb++, _m); } this.blob.count = nb; this.blob.instanceMatrix.needsUpdate = true;
    for (const k in VT) { const s = this.sets[k]; for (const p in s) { s[p].count = n[k]; s[p].instanceMatrix.needsUpdate = true; } if (s.paint.instanceColor) s.paint.instanceColor.needsUpdate = true; }
  }
}

// ---------- the player's car ----------
class Player {
  constructor(scene) {
    this.g = new THREE.Group(); this.tilt = new THREE.Group(); this.g.add(this.tilt); scene.add(this.g); this.ext = new THREE.Group(); this.tilt.add(this.ext);
    buildHero(this);
    const barB = new Builder(); for (const x of [-.55, .55]) barB.box('plain', x, .24, -2.6, .09, .62, .09, '#1b1c1e'); for (const y of [.34, .6, .84]) barB.box('plain', 0, y, -2.63, 1.5, .08, .08, '#26282b'); this.bar = new THREE.Mesh(barB.b.plain.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .5 })); this.bar.castShadow = true; this.bar.visible = false; this.ext.add(this.bar);
    const bl = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 6.9).rotateX(-Math.PI / 2), blobMat()); bl.position.y = .04; bl.renderOrder = 3; this.g.add(bl); this.blobM = bl;
    this.reset(0, 0, 0); this.cockpit();
  }
  reset(x, z, ang, y = H(x, z)) { Object.assign(this, { x, z, ang, y, vy: 0, vx: 0, vz: 0, v: 0, slip: 0, speed: 0, steer: 0, rpm: 0, gear: 1, air: 0, ground: true, lastG: y, spin: 0, roll: 0, pitch: 0, rollV: 0, pitchV: 0, heave: 0, heaveV: 0, hp: 100, tires: [1, 1, 1, 1], align: 0, cracks: 0, drift: 0, shake: 0, steerKick: 0, bounce: 0 }); }
  flats() { return this.tires.filter(t => t <= 0).length; }
  // in: {steer -1..1, gas 0..1, brake 0..1, hand bool}; env: {grip, ramp(x,z)}
  step(dt, inp, env) {
    const fx = Math.sin(this.ang), fz = -Math.cos(this.ang), rx = -fz, rz = fx; let f = this.vx * fx + this.vz * fz, l = this.vx * rx + this.vz * rz; const off = env.off, flats = this.flats(), top = (37 + (this.tune || 0) * 4 - flats * 5) * (off ? .55 : 1) * (this.hp < 25 ? .8 : 1), g = env.grip * (1 - flats * .08);
    const kick = this.steerKick; this.steerKick *= Math.exp(-5 * dt);
    { const back = Math.abs(inp.steer) < Math.abs(this.steer) && inp.steer * this.steer >= 0; this.steer += back ? (inp.steer - this.steer) * (1 - Math.exp(-13 * dt)) : clamp(inp.steer - this.steer, -11 * dt, 11 * dt); } // the wheel unwinds, it doesn't snap
     const st = clamp(this.steer * (1 - .16 * Math.abs(this.align) - .06 * flats) + kick, -1.2, 1.2);
    if (this.ground) {
      const acc = f < top ? (1 + .145 * (this.tune || 0)) * (12.5 + 15 * (1 - smooth(0, 17, Math.abs(f)))) * (1 - Math.pow(clamp(f / top, 0, 1), 2.2) * .92) : 0; if (inp.gas) f += inp.gas * acc * Math.min(1, g * 1.25) * dt; if (inp.brake) { if (f > .5) f -= inp.brake * 21 * g * dt; else f = Math.max(-9, f - inp.brake * 8 * dt); } if (inp.hand) f -= Math.sign(f) * Math.min(Math.abs(f), 7 * dt);
      f -= f * ((off ? .55 : .075) + (env.drag || 0)) * dt + (inp.gas || inp.brake ? 0 : Math.sign(f) * Math.min(Math.abs(f), (inp.coast || 1.5) * dt)); if (f > top) f -= (f - top) * 1.6 * dt;
      if (env.corner && f > env.corner) f -= (f - env.corner) * 1.2 * dt; const slope = clamp((surf(this.x + fx * 2, this.z + fz * 2, this.y + .3) - surf(this.x - fx * 2, this.z - fz * 2, this.y + .3)) / 4, -.3, .3); f -= slope * 7 * dt;
      const sp = Math.abs(f), rate = st * Math.sign(f) * (sp < 5 ? sp / 5 * 2.5 : 2.5 / (1 + (sp - 5) * .034)) * (inp.hand ? 1.5 : env.bite || 1) * (.7 + .3 * g), a = rate * dt + (env.pull || 0) * dt; this.ang = wrapAng(this.ang + a); this.yaw = rate;
      const c = Math.cos(a), s = Math.sin(a), l0 = l * c - f * s; f = f * (c * .35 + .65) + l * s * .4; l = l0; const hold = (inp.hand ? 3.2 : 15) * g * (Math.abs(l) > 5 ? .62 : 1); l *= Math.exp(-hold * dt); this.drift = Math.abs(l);
    } else this.yaw *= .98;
    const nfx = Math.sin(this.ang), nfz = -Math.cos(this.ang); this.vx = nfx * f - nfz * l; this.vz = nfz * f + nfx * l; this.v = f; this.speed = Math.hypot(this.vx, this.vz); this.x += this.vx * dt; this.z += this.vz * dt;
    // height: roll over ramps and crests, fly if the ground drops away
    const G = surf(this.x, this.z, this.ground ? this.y : Math.min(this.y, this.lastG + 1.5)) + env.ramp(this.x, this.z), jr = env.ramp(this.x, this.z) > 0, hug = this.ground && !jr && !this.onJ && G - H(this.x, this.z) > .02 ? .45 : .07; this.onJ = jr; /* freeway ramps hold the car down over the crest, only a real jump lets go; a jump never lands you on the bridge above */ this.vy -= 22 * dt; this.y += this.vy * dt; let land = 0;
    if (this.y <= G + (this.ground ? hug : 0)) { let gv = clamp((G - this.lastG) / dt, -9, 9); const jog = G - this.lastG - (this.gv || 0) * dt; if (this.ground && !jr && Math.abs(jog) > .07 && Math.abs(jog) < 1.9 && G - H(this.x, this.z) > .02) { gv = this.gv || 0; this.heave = clamp(this.heave - jog, -.16, .16); } this.gv = gv; /* two decks that do not quite line up: the springs take it */ if (!this.ground) land = Math.max(0, gv - this.vy); this.y = G; this.vy = gv; this.ground = true; if (!land) this.air = 0; } else { this.ground = false; this.air += dt; } this.lastG = G;
    // body motion on springs
    const ap = clamp((inp.brake ? inp.brake * .05 : 0) - (inp.gas || 0) * .022, -.06, .06) * (this.speed > 1 ? 1 : 0), ar = clamp((this.yaw || 0) * f * .0032, -.09, .09);
    this.pitchV += ((ap - this.pitch) * 90 - this.pitchV * 9) * dt; this.pitch += this.pitchV * dt; this.rollV += ((ar - this.roll) * 70 - this.rollV * 15) * dt; this.roll += this.rollV * dt; this.heaveV += (-this.heave * 170 - this.heaveV * 11) * dt; this.heave = clamp(this.heave + this.heaveV * dt, -.16, .16); this.shake *= Math.exp(-6 * dt); this.spin += f / .33 * dt;
    // gearbox for the ear
    const kph = Math.abs(f); const gear = kph < 7 ? 1 : kph < 13 ? 2 : kph < 20 ? 3 : kph < 28 ? 4 : 5; const lo = [0, 0, 5, 10, 16, 23][gear], hi = [0, 7, 13, 20, 28, 40][gear]; this.gear = gear; this.rpm += ((.22 + .7 * clamp((kph - lo) / (hi - lo), 0, 1)) + (this.ground ? 0 : .2) - this.rpm) * Math.min(1, dt * 9);
    return land;
  }
  draw(dt) {
    const fx = Math.sin(this.ang), fz = -Math.cos(this.ang), yy = this.ground ? this.y : this.lastG, a = surf(this.x + fx * 1.4, this.z + fz * 1.4, yy), b = surf(this.x - fx * 1.4, this.z - fz * 1.4, yy), c = surf(this.x - fz * .8, this.z + fx * .8, yy), d = surf(this.x + fz * .8, this.z - fx * .8, yy);
    this.g.position.set(this.x, this.y + .02, this.z); const tp = this.ground ? Math.atan2(a - b, 2.8) : clamp(this.vy * .025, -.2, .2), tr = this.ground ? Math.atan2(d - c, 1.6) : 0; this.gp = lerp(this.gp || 0, tp, Math.min(1, dt * 12)); this.gr = lerp(this.gr || 0, tr, Math.min(1, dt * 12)); _e.set(this.gp, -this.ang, this.gr, 'YXZ'); this.g.quaternion.setFromEuler(_e);
    const sag = [0, 0]; this.tires.forEach((t, i) => { if (t <= 0) { sag[0] += i < 2 ? -.014 : .014; sag[1] += i % 2 ? -.02 : .02; } }); this.tilt.rotation.set(-this.pitch + sag[0], 0, this.roll + sag[1]); this.tilt.position.y = this.heave;
    this.blobM.material.opacity = this.ground ? .85 : .25; this.wheels.forEach((w, i) => { w.bump *= Math.exp(-14 * dt); w.h.position.y = (this.tires[i] <= 0 ? .27 : .33) - w.bump; w.h.scale.y = this.tires[i] <= 0 ? .86 : 1; w.h.rotation.y = i < 2 ? -this.steer * .5 : 0; w.w.rotation.x = -this.spin; });
  }
  // ---------- cockpit ----------
  cockpit() {
    const g = this.cab = new THREE.Group(); this.tilt.add(g); const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, envMapIntensity: .22, ...o }), dash = M(0x4a484a), soft = M(0x6b665f), trim = M(0x2a2c2f, { roughness: .5 }), cloth = M(0x8d8677);
    const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0, par = g) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); par.add(q); return q; }, box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    // bonnet seen through the glass
    const hm = new THREE.Mesh(this.hoodG, this.paint); hm.receiveShadow = true; g.add(hm);
    // dash: a rolled top built from an extruded profile
    const sh = new THREE.Shape(); sh.moveTo(-.95, .4); sh.lineTo(-.95, .86); sh.quadraticCurveTo(-.93, .915, -.82, .915); sh.lineTo(-.6, .905); sh.quadraticCurveTo(-.5, .895, -.49, .83); sh.lineTo(-.55, .62); sh.lineTo(-.48, .4); const dg = new THREE.ExtrudeGeometry(sh, { depth: 1.66, bevelEnabled: false, curveSegments: 6 }); dg.rotateY(Math.PI / 2); dg.translate(-.83, 0, 0); // profile x -> -z
    dg.applyMatrix4(new THREE.Matrix4().makeScale(1, 1, -1)); dg.index || 0; const dm = new THREE.Mesh(dg, new THREE.MeshStandardMaterial({ color: 0x55524f, roughness: .9, side: THREE.DoubleSide, envMapIntensity: .3 })); g.add(dm); dm.receiveShadow = true;
    // gauge hood + cluster
    this.gauge = cnv(512, 192, () => { }); this.gaugeT = new THREE.CanvasTexture(this.gauge); this.gaugeT.colorSpace = THREE.SRGBColorSpace; add(box(.44, .035, .16), trim, -.36, 1.0, -.6, .12); for (const s of [-1, 1]) add(box(.02, .16, .16), trim, -.36 + s * .215, .925, -.6); add(new THREE.PlaneGeometry(.41, .154), new THREE.MeshBasicMaterial({ map: this.gaugeT }), -.36, .918, -.545, -.18);
    // vents, radio, glovebox
    for (const x of [-.72, .06, .24, .72]) { add(box(.13, .07, .02), trim, x, .83, -.49); for (let k = 0; k < 4; k++) add(box(.12, .006, .02), soft, x, .81 + k * .015, -.484); }
    this.radio = cnv(256, 96, () => { }); this.radioT = new THREE.CanvasTexture(this.radio); this.radioT.colorSpace = THREE.SRGBColorSpace; add(box(.3, .13, .03), trim, .15, .72, -.505, .24); add(new THREE.PlaneGeometry(.2, .075), new THREE.MeshBasicMaterial({ map: this.radioT }), .15, .727, -.485, .24); for (const s of [-1, 1]) add(new THREE.CylinderGeometry(.018, .02, .03, 12), soft, .15 + s * .125, .72, -.485, 1.57 + .24); add(box(.4, .14, .02), soft, .56, .7, -.505, .24);
    // fare meter: the clock, and what the job is still worth
    this.meter = cnv(384, 168, () => { }); this.meterT = new THREE.CanvasTexture(this.meter); this.meterT.colorSpace = THREE.SRGBColorSpace; const mt = new THREE.Group(); mt.position.set(.085, 1.0, -.6); mt.rotation.set(-.16, -.3, 0); g.add(mt); add(box(.3, .148, .07), trim, 0, 0, 0, 0, 0, 0, mt); add(new THREE.PlaneGeometry(.28, .1225), new THREE.MeshBasicMaterial({ map: this.meterT, toneMapped: false }), 0, 0, .036, 0, 0, 0, mt); add(box(.1, .05, .06), trim, 0, -.09, 0, 0, 0, 0, mt);
    // steering wheel
    const sw = this.sw = new THREE.Group(); sw.position.set(-.36, .79, -.32); sw.rotation.x = -.42; g.add(sw); const rim = this.rim = new THREE.Group(); sw.add(rim); add(new THREE.TorusGeometry(.185, .016, 10, 40), trim, 0, 0, 0, 0, 0, 0, rim); add(new THREE.CylinderGeometry(.055, .062, .04, 20), soft, 0, 0, 0, 1.57, 0, 0, rim); add(box(.32, .03, .014), soft, 0, 0, 0, 0, 0, 0, rim); add(box(.03, .17, .014), soft, 0, -.09, 0, 0, 0, 0, rim); add(new THREE.TorusGeometry(.186, .0175, 8, 8, .16), M(0xb9b4a8), 0, 0, 0, 0, 0, 1.49, rim); add(new THREE.CylinderGeometry(.03, .03, .3, 10), trim, 0, -.02, -.17, 1.57, 0, 0, sw);
    // hands at ten and two
    const skin = M(0xc68f6b), slv = M(0x2f4a63); this.hands = []; for (const s of [-1, 1]) { const h = new THREE.Group(); const a = s > 0 ? .35 : Math.PI - .35; h.position.set(Math.cos(a) * .185, Math.sin(a) * .185, .012); rim.add(h); const palm = add(new THREE.SphereGeometry(.036, 12, 10), skin, s * .012, -.012, .014, 0, 0, 0, h); palm.scale.set(.95, 1.2, .8); for (let k = 0; k < 4; k++) add(new THREE.CapsuleGeometry(.0095, .03, 3, 8), skin, -s * .012 + 0, .024 - k * .018, -.008, 1.2, 0, s * .5, h); add(new THREE.CapsuleGeometry(.0105, .03, 3, 8), skin, -s * .016, .02, .022, .3, 0, s * .8, h); this.hands.push(h); const arm = new THREE.Group(); g.add(arm); const cyl = add(new THREE.CylinderGeometry(.042, .056, .42, 12), slv, 0, 0, 0, 0, 0, 0, arm); cyl.position.y = -.21; h.userData.arm = arm; }
    // phone on a dash mount with live GPS
    this.phone = cnv(256, 440, () => { }); this.phoneT = new THREE.CanvasTexture(this.phone); this.phoneT.colorSpace = THREE.SRGBColorSpace; const ph = new THREE.Group(); ph.position.set(.42, 1.0, -.56); ph.rotation.set(-.12, -.28, .02); g.add(ph); add(box(.112, .186, .01), trim, 0, 0, 0, 0, 0, 0, ph); add(new THREE.PlaneGeometry(.102, .175), new THREE.MeshBasicMaterial({ map: this.phoneT }), 0, 0, .0056, 0, 0, 0, ph); add(new THREE.CylinderGeometry(.01, .02, .1, 8), trim, 0, -.12, -.01, 0, 0, 0, ph);
    // pillars, roof, door tops
    const strut = (a, b, w, m) => { const A = new V3(...a), B2 = new V3(...b), L = A.distanceTo(B2), q = add(box(w, L, w * 1.15), m, 0, 0, 0); q.position.copy(A).add(B2).multiplyScalar(.5); q.quaternion.setFromUnitVectors(new V3(0, 1, 0), B2.clone().sub(A).normalize()); return q; };
    for (const s of [-1, 1]) { strut([s * .87, .88, -.86], [s * .69, 1.43, -.12], .062, soft); add(box(.08, .5, 1.9), soft, s * .87, .68, .05); add(box(.05, .06, 1.6), cloth, s * .68, 1.4, .7); strut([s * .84, .9, .52], [s * .68, 1.42, .5], .09, soft); }
    add(box(1.4, .03, 1.7), cloth, 0, 1.445, .72); add(box(1.38, .05, .06), soft, 0, 1.43, -.13); for (const s of [-1, 1]) add(box(.42, .014, .13), cloth, s * .34, 1.41, -.04, .25); add(box(.5, .6, .14), cloth, .4, .75, .75, -.2); 
    // mirror + the corn cob
    this.mirT = new THREE.WebGLRenderTarget(384, 112, { samples: 2 }); this.mirT.texture.colorSpace = THREE.SRGBColorSpace; const mir = new THREE.Group(); mir.position.set(.0, 1.355, -.25); mir.rotation.y = -.24; mir.rotation.x = .05; g.add(mir); add(box(.27, .082, .025), trim, 0, 0, 0, 0, 0, 0, mir); this.mirM = new THREE.MeshBasicMaterial({ map: this.mirT.texture, toneMapped: false }); const mg = new THREE.PlaneGeometry(.25, .068), uv = mg.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, 1 - uv.getX(i)); add(mg, this.mirM, 0, 0, .0135, 0, 0, 0, mir); add(box(.02, .1, .02), trim, .02, 1.4, -.24);
    const cob = this.cob = new THREE.Group(); cob.position.set(.0, 1.31, -.25); g.add(cob); add(new THREE.CylinderGeometry(.0012, .0012, .07, 4), M(0xeeeeee), 0, -.035, 0, 0, 0, 0, cob); const corn = add(new THREE.CapsuleGeometry(.013, .038, 6, 12), M(0xf0b92b), 0, -.105, 0, 0, 0, 0, cob); corn.material.bumpScale = 1; for (let i = 0; i < 26; i++) { const a = i * 2.4, y = -.08 - (i / 26) * .05; add(new THREE.SphereGeometry(.0042, 6, 5), M(0xffd24a), Math.cos(a) * .0125, y, Math.sin(a) * .0125, 0, 0, 0, cob); } for (const s of [-1, 0, 1]) { const q = add(new THREE.ConeGeometry(.012, .06, 6), M(0x5d8a3a), s * .009, -.142 + Math.abs(s) * .008, .004, Math.PI, 0, s * .35, cob); q.scale.z = .5; }
    this.cobA = [0, 0]; this.cobV = [0, 0];
    // windshield: cracks + water, both canvases, with wipers
    this.glassW = 1024; this.glassH = 512; this.crackC = cnv(1024, 512, () => { }); this.wetC = cnv(512, 256, () => { }); this.crackT = new THREE.CanvasTexture(this.crackC); this.wetT = new THREE.CanvasTexture(this.wetC); this.crackT.colorSpace = this.wetT.colorSpace = THREE.SRGBColorSpace;
    const pg = new THREE.PlaneGeometry(1.62, .92), gm = t => new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false }); this.wetM = add(pg, gm(this.wetT), 0, 1.165, -.485, .93); this.crackM = add(pg, gm(this.crackT), 0, 1.165, -.48, .93); this.wetM.renderOrder = 20; this.crackM.renderOrder = 21;
    this.wip = []; for (const x of [-.62, .06]) { const w = new THREE.Group(); w.position.set(x, .905, -.85); w.rotation.x = .93; g.add(w); const a = new THREE.Group(); w.add(a); add(box(.012, .5, .012), trim, 0, .25, .012, 0, 0, 0, a); add(box(.02, .42, .006), trim, 0, .32, .0, 0, 0, 0, a); a.rotation.z = -1.42; this.wip.push(a); } this.wipT = 0; this.wipOn = 0;
    this.eye = new V3(-.36, 1.2, .36); g.traverse(o => o.layers.set(1)); const xg = new THREE.Mesh(new THREE.PlaneGeometry(1.16, .84), this.crackM.material); xg.position.set(0, 1.3, -.61); xg.rotation.set(-1.02, Math.PI, 0, 'YXZ'); this.ext.add(xg);
  }
  wear(hp) { HW.wear.value = clamp((92 - hp) / 82, 0, 1); }
  setView(inside) { this.cab.visible = inside; this.ext.visible = !inside; }
  crack(big) {
    if (G.mode === 'free' && G.safe) return;
    const g = this.crackC.getContext('2d'), r = Math.random, x = 90 + r() * 840, y = 70 + r() * 370, n = big ? 11 : 7, R = (big ? 210 : 95) * (.7 + r() * .7); this.cracks++; g.lineCap = 'round'; const spokes = [];
    for (let i = 0; i < n; i++) { let a = i / n * 6.283 + (r() - .5) * .5, px = x, py = y; const L = R * (.4 + r()), pts = [[x, y]]; for (let k = 0; k < 8; k++) { a += (r() - .5) * .55; px += Math.cos(a) * L / 8; py += Math.sin(a) * L / 8; pts.push([px, py]); } spokes.push(pts); }
    const run = (pts, w) => { for (const [o, c, lw] of [[1.5, 'rgba(20,28,34,.5)', w + .8], [0, 'rgba(236,246,250,.9)', w]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0] + o, p[1] + o) : g.moveTo(p[0] + o, p[1] + o)); g.stroke(); } }; spokes.forEach(p => run(p, big ? 1.8 : 1.2));
    for (let q = 1; q < (big ? 6 : 4); q++) { for (let i = 0; i < n; i++) if (r() < .7) { const a = spokes[i][q], b = spokes[(i + 1) % n][q]; run([a, [(a[0] + b[0]) / 2 + (r() - .5) * 6, (a[1] + b[1]) / 2 + (r() - .5) * 6], b], 1); } } const q = g.createRadialGradient(x, y, 0, x, y, big ? 26 : 14); q.addColorStop(0, 'rgba(245,250,252,.9)'); q.addColorStop(1, 'rgba(245,250,252,0)'); g.fillStyle = q; g.fillRect(x - 30, y - 30, 60, 60); this.crackT.needsUpdate = true;
  }
  clearGlass() { this.wipOn = this.wipT = 0; this.crackC.getContext('2d').clearRect(0, 0, 1024, 512); this.wetC.getContext('2d').clearRect(0, 0, 512, 256); this.crackT.needsUpdate = this.wetT.needsUpdate = true; }
  splash(n = 1) { const g = this.wetC.getContext('2d'), r = Math.random; for (let i = 0; i < 70 * n; i++) { const x = r() * 512, y = r() * 256, s = 1.5 + r() * r() * 7, q = g.createRadialGradient(x - s * .3, y - s * .4, 0, x, y, s); q.addColorStop(0, 'rgba(240,248,252,.75)'); q.addColorStop(.6, 'rgba(190,212,224,.22)'); q.addColorStop(1, 'rgba(230,242,248,.5)'); g.fillStyle = q; g.beginPath(); g.ellipse(x, y, s * .85, s * 1.15, 0, 0, 7); g.fill(); } this.wipOn = 3; this.wetT.needsUpdate = true; } // clear water, nothing else
  // water on the glass; shared by the windshield and the on-screen glass
  cabin(dt, wx, st) { // wx: {rain, snow}
    this.rim.rotation.z = -this.steer * 1.9; // swing hands with the wheel, forearms follow
    this.rim.updateWorldMatrix(true, false); this.hands.forEach((h, i) => { const p = h.getWorldPosition(new V3()); this.cab.worldToLocal(p); const s = i ? 1 : -1, to = new V3(-.36 + s * .3, .56, .22), arm = h.userData.arm; arm.position.copy(p).add(_v.set(0, -.02, .03)); arm.quaternion.setFromUnitVectors(new V3(0, -1, 0), to.sub(arm.position).normalize()); });
    const ax = [-(this.yaw || 0) * this.v * .05, (this.lastV ?? this.v) - this.v]; this.lastV = this.v; const tgt = [clamp(ax[0], -.7, .7), clamp(ax[1] * 4, -.6, .6)]; for (let i = 0; i < 2; i++) { this.cobV[i] += ((tgt[i] - this.cobA[i]) * 60 - this.cobV[i] * 2.2) * dt; this.cobA[i] += this.cobV[i] * dt; } this.cob.rotation.z = this.cobA[0]; this.cob.rotation.x = this.cobA[1];
    const g = this.wetC.getContext('2d'), r = Math.random; let ch = false; if (wx.rain || wx.snow) { this.wipOn = Math.max(this.wipOn, .1); const n = Math.round((wx.rain ? 150 : 40) * dt * (1 + this.speed * .03)) + (r() < .4 ? 1 : 0); for (let i = 0; i < n; i++) { const x = r() * 512, y = r() * 256, s = wx.snow ? 2 + r() * 4 : 1 + r() * 2.4; g.fillStyle = wx.snow ? `rgba(245,250,255,${.5 + r() * .4})` : `rgba(208,222,232,${.3 + r() * .35})`; g.beginPath(); g.ellipse(x, y, s, s * (wx.snow ? 1 : 1.5), 0, 0, 7); g.fill(); } ch = true; }
    if (this.wipOn > 0 || this.wipT > .02) { this.wipT += dt * (wx.rain || wx.snow ? 1.15 : 1.5); if (this.wipT >= 1) { this.wipT = 0; this.wipOn = Math.max(0, this.wipOn - 1); } const a = -1.42 + 1.75 * (.5 - .5 * Math.cos(this.wipT * 6.283)); this.wip.forEach((w, i) => { w.rotation.z = a; const px = i ? 275 : 62, py = 262; g.save(); g.globalCompositeOperation = 'destination-out'; g.strokeStyle = 'rgba(0,0,0,.93)'; g.lineWidth = 20; g.beginPath(); g.moveTo(px - Math.sin(a) * 30, py - Math.cos(a) * 30); g.lineTo(px - Math.sin(a) * 205, py - Math.cos(a) * 205); g.stroke(); g.restore(); }); ch = true; } if (ch) this.wetT.needsUpdate = true;
    if (st && (this.gT = (this.gT || 0) - dt) < 0) { this.gT = .06; this.drawGauges(st); }
  }
  drawMeter() {
    const g = this.meter.getContext('2d'), v = payNow(), m = G.job ? moodAt(fareLeft()) : 1; g.fillStyle = '#120c08'; g.fillRect(0, 0, 384, 168); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = G.job ? payColor() : '#ffb347'; g.font = '800 112px "Barlow Condensed",Arial'; g.fillText(G.job ? '$' + v : 'FREE', 14, 64); g.fillStyle = '#ffb347'; g.font = '600 38px "Barlow Condensed",Arial'; if (G.nav) g.fillText(miles(G.nav.len) + ' mi', 16, 138); if (G.job) { g.save(); g.translate(276, 14); drawFace(g, 92, m, 0, '#ffcd00'); g.restore(); } g.textAlign = 'right'; if (G.mode === 'career') for (let k = 0; k < 3; k++) { g.fillStyle = k < RUN.strikes ? '#ff4a2e' : '#3a2a1e'; g.font = '800 38px "Barlow Condensed",Arial'; g.fillText('X', 368 - (2 - k) * 30, 138); } this.meterT.needsUpdate = true;
  }
  drawGauges(st) {
    this.drawMeter();
    const g = this.gauge.getContext('2d'); g.fillStyle = '#0c0d0f'; g.fillRect(0, 0, 512, 192); const dial = (cx, v, max, step, lab) => { g.save(); g.translate(cx, 104); g.strokeStyle = '#e9e4d6'; g.fillStyle = '#e9e4d6'; g.lineWidth = 3; g.font = '600 17px "Barlow Condensed",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let k = 0; k <= max; k += step) { const a = -2.3 + k / max * 4.6; g.beginPath(); g.moveTo(Math.sin(a) * 78, -Math.cos(a) * 78); g.lineTo(Math.sin(a) * 68, -Math.cos(a) * 68); g.stroke(); g.fillText(k, Math.sin(a) * 53, -Math.cos(a) * 53); } g.font = '600 13px "Barlow Condensed",Arial'; g.fillText(lab, 0, 34); g.rotate(-2.3 + clamp(v / max, 0, 1.04) * 4.6); g.strokeStyle = '#ff6a2b'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 12); g.lineTo(0, -66); g.stroke(); g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fillStyle = '#ff6a2b'; g.fill(); g.restore(); };
    dial(140, this.speed * 2.237, 100, 20, 'mph'); dial(372, this.rpm * 7, 7, 1, 'rpm'); const L = (on, x, t, c) => { g.fillStyle = on ? c : '#26282b'; g.font = '700 15px "Barlow Condensed",Arial'; g.textAlign = 'center'; g.fillText(t, x, 180); }; L(this.tires.some(t => t < .5), 210, 'TIRE', '#ffb02e'); L(this.hp < 45, 256, 'CHECK', '#ffb02e'); L(this.hp < 25, 308, 'STOP', '#ff3b2e'); this.gaugeT.needsUpdate = true;
    const q = this.radio.getContext('2d'); q.fillStyle = '#081512'; q.fillRect(0, 0, 256, 96); q.fillStyle = '#5ff0c0'; q.font = '700 30px "Barlow Condensed",Arial'; q.textAlign = 'left'; q.fillText(st.radio[0], 14, 38); q.font = '600 20px "Barlow Condensed",Arial'; q.fillText(st.radio[1], 14, 72); this.radioT.needsUpdate = true;
  }
}
