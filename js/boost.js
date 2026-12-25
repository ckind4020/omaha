// A little shove: let go of a drift, or leave a ramp. Fire comes out of the spoiler while it lasts.
const BOOST = { t: 0, d: 1, c: 0, sg: 0, seg: 0, ramp: -9, g: null, NEED: .55, sl: -9 };
BOOST.fire = function (sec) { this.t = this.d = sec; P.pitchV -= .5; shake(.12); SND.burst(.5, 'lowpass', 2600, .55, 260); SND.burst(.28, 'bandpass', 900, .4, 2400); SND.tone(150, .4, 'sawtooth', .1, 420); };
// sliding: only the middle of an obstacle can hurt you, the edges you slip past
BOOST.sliding = function () { return !G.auto && G.t < this.sl; };
BOOST.graze = function (o) { if (o.gz && G.t - o.gz < 1.5) return; o.gz = G.t; this.c += .3; SND.burst(.16, 'bandpass', 2600, .3, 1200); const s = Math.sign((o.x - P.x) * Math.cos(P.ang) + (o.z - P.z) * Math.sin(P.ang)) || 1; puff(P.x + Math.cos(P.ang) * s, P.y + .5, P.z + Math.sin(P.ang) * s, 9, { sp: 5, up: 4, g: 11, life: .45, s: .1, c: [1, .75, .3], vx: P.vx * .3, vz: P.vz * .3 }); };
BOOST.clear = function () { this.sl = -9; this.t = this.c = this.sg = this.seg = 0; this.hand = false; if (this.g) this.g.visible = false; };
BOOST.step = function (dt, inp, off) {
  const fx = Math.sin(P.ang), fz = -Math.cos(P.ang), rear = (x, y, z) => [P.x - fz * x - fx * z, P.y + y, P.z + fx * x - fz * z];
  if (!G.auto && G.state === 'drive') {
    // hold drift and steer to charge it; flicking from one side to the other charges it faster
    const sg = Math.abs(inp.steer) > .25 ? Math.sign(inp.steer) : 0, ok = inp.hand && P.ground && !off && P.speed > 8 && !(G.spin > 0);
    if (ok && (P.drift > 1.6 || G.t < this.sl)) this.sl = P.drift > 1.6 ? G.t + .3 : this.sl;
    if (ok && sg) { if (this.sg && sg !== this.sg && this.seg > .1) { this.c += .3; this.seg = 0; } if (sg !== this.sg) this.seg = 0; this.sg = sg; this.seg += dt; const was = this.c; this.c += dt; if (was < this.NEED && this.c >= this.NEED) SND.tone(620, .09, 'square', .06, 930); const hot = this.c >= this.NEED; if (Math.random() < dt * (hot ? 70 : 34)) { const p = rear(Math.random() < .5 ? -.8 : .8, .12, 1.5); puff(...p, 1, { sp: 3, up: 3.4, g: 11, life: .4, s: hot ? .17 : .11, c: hot ? [1, .45, .08] : [1, .86, .5], vx: -fx * 3, vz: -fz * 3 }); } }
    else if (!inp.hand) { if (this.hand && this.c >= this.NEED && P.ground && !off) this.fire(.5 + Math.min(.4, this.c * .2)); this.c = this.sg = this.seg = 0; } else if (off || !P.ground) this.c = 0;
    this.hand = inp.hand;
    if (P.v > 8 && G.t - this.ramp > 1.4 && P.ground && HZ.rampAt(P.x + fx * 1.2, P.z + fz * 1.2) > .5) { this.ramp = G.t; this.fire(.8); }
  }
  if (this.t > 0) { this.t -= dt; const top = 37 + (P.tune || 0) * 4 + 8; if (P.v < top) { const a = Math.min(17, (top - P.v) * 5) * dt; P.vx += fx * a; P.vz += fz * a; } if (Math.random() < dt * 26) { const p = rear(Math.random() < .5 ? -.55 : .55, 1, 3.2); puff(...p, 1, { sp: 1.4, up: 1.2, g: -1, life: .3, s: .12, c: Math.random() < .5 ? [1, .5, .1] : [1, .8, .25], vx: P.vx * .55, vz: P.vz * .55 }); } }
};
BOOST.draw = function () {
  if (!this.g) { this.g = new THREE.Group(); this.m = [0xff5a10, 0xffb31f, 0xfff2b8].map(c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .94, depthWrite: false, fog: false })); const cone = new THREE.ConeGeometry(1, 1, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5); this.j = []; for (const x of [-.58, .58]) this.m.forEach((m, i) => { const f = new THREE.Mesh(cone, m); f.position.set(x, 1.0, 2.22); f.userData = { r: [.4, .27, .14][i], l: [3.3, 2.3, 1.3][i] }; f.renderOrder = 4 + i; this.g.add(f); this.j.push(f); }); P.ext.add(this.g); }
  const on = this.t > 0; this.g.visible = on; if (!on) return; const k = Math.min(1, this.t / .22) * Math.min(1, (this.d - this.t) / .06 + .4); for (const f of this.j) { const q = .8 + Math.random() * .4; f.scale.set(f.userData.r * (.85 + k * .3) * (.9 + Math.random() * .2), f.userData.r * (.85 + k * .3), f.userData.l * k * q); }
};
