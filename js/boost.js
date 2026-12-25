// Tap to hop. Land steering with the button still down and the hop turns into a drift.
// A little shove for a good long drift, or for leaving a ramp. Fire comes out of the spoiler while it lasts.
const BOOST = { t: 0, d: 1, c: 0, ramp: -9, g: null, NEED: 1.5, REST: 3, sl: -9, on: false, air: 0, by: -9, idle: 0, rest: -9, mini: 0, MINI: .22, kick: -9 };
BOOST.fire = function (sec) { this.t = this.d = sec; P.pitchV -= .5; shake(.12); SND.burst(.5, 'lowpass', 2600, .55, 260); SND.burst(.28, 'bandpass', 900, .4, 2400); SND.tone(150, .4, 'sawtooth', .1, 420); };
// sliding: only the middle of an obstacle can hurt you, the edges you slip past
BOOST.sliding = function () { return !G.auto && G.t < this.sl; };
BOOST.graze = function (o) { if (o.gz && G.t - o.gz < 1.5) return; o.gz = G.t; this.c += .3; SND.burst(.16, 'bandpass', 2600, .3, 1200); const s = Math.sign((o.x - P.x) * Math.cos(P.ang) + (o.z - P.z) * Math.sin(P.ang)) || 1; puff(P.x + Math.cos(P.ang) * s, P.y + .5, P.z + Math.sin(P.ang) * s, 9, { sp: 5, up: 4, g: 11, life: .45, s: .1, c: [1, .75, .3], vx: P.vx * .3, vz: P.vz * .3 }); };
BOOST.clear = function () { this.on = false; this.air = this.idle = this.mini = 0; this.sl = this.by = this.rest = this.kick = -9; this.t = this.c = 0; this.hand = false; if (this.g) this.g.visible = false; };
BOOST.step = function (dt, inp, off) {
  const fx = Math.sin(P.ang), fz = -Math.cos(P.ang), rear = (x, y, z) => [P.x - fz * x - fx * z, P.y + y, P.z + fx * x - fz * z];
  if (!G.auto && G.state === 'drive') {
    // the button is a hop: it must come up again before the next one
    const press = inp.hand && !this.hand, turn = Math.abs(inp.steer) > .25; this.hand = inp.hand;
    if (press && P.ground && !(G.spin > 0) && G.t > this.by) { P.ground = false; P.air = 0; P.vy = clamp(P.vy, 0, .6) + 3.9; P.pitchV += .35; this.air = 1; this.on = false; this.c = 0; this.by = G.t + .55; SND.tone(330, .1, 'sine', .1, 560); }
    else if (this.air === 1 && P.ground) { this.air = 0; this.by = G.t + .2; if (inp.hand) this.idle = -.2, this.air = 2; } // down again, button still held: steer now and it slides
    if (this.air === 2) { if (!inp.hand || (this.idle += dt) > .15) this.air = 0; else if (turn && P.speed > 8 && !off) { this.air = 0; this.idle = 0; this.on = true; if (G.t > this.kick) { this.kick = G.t + 1.4; this.mini = this.MINI; P.pitchV -= .2; SND.burst(.16, 'bandpass', 1300, .22, 2600); } /* landing into the slide gives a tiny kick */ const f = Math.sign(inp.steer); P.rollV += f * .5; } }
    if (this.on) { this.idle = turn ? 0 : this.idle + dt; if (this.idle > .4 || off || P.speed < 7 || G.spin > 0) { this.on = false; this.c = 0; } }
    const held = inp.hand; inp.hand = this.on && held;
    // only a long, real slide earns the shove, and not again straight after the last one
    const sg = Math.abs(inp.steer) > .25 ? Math.sign(inp.steer) : 0, ok = inp.hand && P.ground && !off && P.speed > 8 && !(G.spin > 0);
    if (ok && (P.drift > 1.6 || G.t < this.sl)) this.sl = P.drift > 1.6 ? G.t + .3 : this.sl;
    if (ok && sg) { const was = this.c; if (P.drift > 1.6 && G.t > this.rest) this.c += dt; if (was < this.NEED && this.c >= this.NEED) SND.tone(620, .09, 'square', .06, 930); const hot = this.c >= this.NEED; if (Math.random() < dt * (hot ? 70 : 34)) { const p = rear(Math.random() < .5 ? -.8 : .8, .12, 1.5); puff(...p, 1, { sp: 3, up: 3.4, g: 11, life: .4, s: hot ? .17 : .11, c: hot ? [1, .45, .08] : [1, .86, .5], vx: -fx * 3, vz: -fz * 3 }); } }
    else if (!inp.hand) { if (this.on && !held && this.c >= this.NEED && P.ground && !off) { this.fire(.5 + Math.min(.4, (this.c - this.NEED) * .4)); this.rest = G.t + this.REST; } this.c = 0; }
    if (!held) this.on = false;
    if (P.v > 8 && G.t - this.ramp > 1.4 && P.ground && HZ.rampAt(P.x + fx * 1.2, P.z + fz * 1.2) > .5) { this.ramp = G.t; this.fire(.8); }
  }
  if (this.mini > 0) { this.mini -= dt; if (P.v < 40 + (P.tune || 0) * 4) { P.vx += fx * 11 * dt; P.vz += fz * 11 * dt; } }
  if (this.t > 0) { this.t -= dt; const top = 37 + (P.tune || 0) * 4 + 8; if (P.v < top) { const a = Math.min(17, (top - P.v) * 5) * dt; P.vx += fx * a; P.vz += fz * a; } if (Math.random() < dt * 26) { const p = rear(Math.random() < .5 ? -.55 : .55, 1, 3.2); puff(...p, 1, { sp: 1.4, up: 1.2, g: -1, life: .3, s: .12, c: Math.random() < .5 ? [1, .5, .1] : [1, .8, .25], vx: P.vx * .55, vz: P.vz * .55 }); } }
};
BOOST.draw = function () {
  if (!this.g) { this.g = new THREE.Group(); this.m = [0xff5a10, 0xffb31f, 0xfff2b8].map(c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .94, depthWrite: false, fog: false })); const cone = new THREE.ConeGeometry(1, 1, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5); this.j = []; for (const x of [-.58, .58]) this.m.forEach((m, i) => { const f = new THREE.Mesh(cone, m); f.position.set(x, 1.0, 2.22); f.userData = { r: [.4, .27, .14][i], l: [3.3, 2.3, 1.3][i] }; f.renderOrder = 4 + i; this.g.add(f); this.j.push(f); }); P.ext.add(this.g); }
  const big = this.t > 0, on = big || this.mini > 0; this.g.visible = on; if (!on) return; const k = big ? Math.min(1, this.t / .22) * Math.min(1, (this.d - this.t) / .06 + .4) : .38 * Math.min(1, this.mini / .1); for (const f of this.j) { const q = .8 + Math.random() * .4; f.scale.set(f.userData.r * (.85 + k * .3) * (.9 + Math.random() * .2), f.userData.r * (.85 + k * .3), f.userData.l * k * q); }
};
