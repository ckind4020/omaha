// Pete's shop: a real room with your real car in it.
class Garage {
  constructor() {
    const s = this.s = new THREE.Scene(); s.background = new THREE.Color('#1a1714'); const B = new Builder(); B.frame(0, 0, 0, 0, 1); this.yaw = .62; this.pitch = .2; this.tags = [];
    const quad = (m, a, b, c, d, n, uv, col) => B.k(m).quad(a, b, c, d, n, uv, C(col));
    quad('floor', [-8, 0, 7], [8, 0, 7], [8, 0, -7], [-8, 0, -7], [0, 1, 0], [0, 0, 1.1, 0, 1.1, 1, 0, 1], '#8d877c');
    quad('siding', [-8, 0, -7], [8, 0, -7], [8, 5, -7], [-8, 5, -7], [0, 0, 1], [0, 0, 8, 0, 8, 1.2, 0, 1.2], '#8fa39a'); quad('siding', [-8, 0, 7], [-8, 0, -7], [-8, 5, -7], [-8, 5, 7], [1, 0, 0], [0, 0, 7, 0, 7, 1.2, 0, 1.2], '#8fa39a'); quad('siding', [8, 0, -7], [8, 0, 7], [8, 5, 7], [8, 5, -7], [-1, 0, 0], [0, 0, 7, 0, 7, 1.2, 0, 1.2], '#8fa39a'); quad('siding', [8, 0, 7], [-8, 0, 7], [-8, 5, 7], [8, 5, 7], [0, 0, -1], [0, 0, 8, 0, 8, 1.2, 0, 1.2], '#8fa39a');
    B.box('plain', 0, 0, -6.95, 16, 1.15, .06, '#a3392a', 0, null); B.box('plain', -7.95, 0, 0, .06, 1.15, 14, '#a3392a', 0, null); B.box('plain', 7.95, 0, 0, .06, 1.15, 14, '#a3392a', 0, null); B.box('plain', 0, 0, 6.95, 16, 1.15, .06, '#a3392a', 0, null);
    // roll-up door with daylight, the bench wall, tyre stacks, drums, jack stands
    B.box('plain', -4, 0, -6.9, 4.6, 3.9, .08, '#d3d1c8'); for (let i = 0; i < 7; i++) B.box('plain', -4, .1 + i * .55, -6.84, 4.5, .05, .04, '#9d9a90'); for (let i = 0; i < 4; i++) B.box('glow', -5.5 + i, 2.35, -6.84, .72, .42, .04, '#dcecf5');
    B.box('plain', 3.6, 0, -6.3, 6, .92, 1.1, '#6b4a2e'); B.box('plain', 3.6, .92, -6.3, 6.2, .08, 1.2, '#94704a'); B.box('plain', 3.6, 1.5, -6.9, 6, 1.7, .06, '#7d6243'); const r = rng(8); for (let i = 0; i < 17; i++) { const x = 1 + i * .33, h = .35 + r() * .55; B.box('plain', x, 2.95 - h, -6.84, .06 + r() * .08, h, .04, pick(r, ['#c8ccce', '#8b8f92', '#a3392a', '#2b5d8a'])); B.box('plain', x, 2.9 - h, -6.83, .1, .16, .05, pick(r, ['#c8281c', '#f2b91d', '#26282b'])); } for (let i = 0; i < 8; i++) B.cyl('plain', 1.3 + i * .62, 1, -6.4 + r() * .3, .08 + r() * .06, .08, .2 + r() * .25, pick(r, ['#c8281c', '#2b5d8a', '#e8b21c', '#e9e6dc', '#4f7a4a']), 8);
    const tire = (x, y, z) => { B.cyl('plain', x, y, z, .36, .36, .24, '#1d1e20', 16); B.cyl('plain', x, y + .235, z, .2, .2, .015, '#5d6164', 12); }; for (const [x, z, n] of [[6.7, -3.4, 5], [6.6, -2.4, 4], [5.9, -3, 3], [6.8, 2.6, 6]]) for (let i = 0; i < n; i++) tire(x + (r() - .5) * .06, i * .245, z + (r() - .5) * .06);
    B.box('plain', -6.9, .12, -2.4, .95, 1.35, 1.7, '#b9271c'); for (let i = 0; i < 5; i++) { B.box('plain', -6.41, .22 + i * .25, -2.4, .03, .2, 1.56, '#d23a2c'); B.box('plain', -6.38, .33 + i * .25, -2.4, .04, .03, .9, '#d9dcdd'); } for (const [x, z, c] of [[-6.9, 1.2, '#2b5d8a'], [-6.7, 2.05, '#38424a'], [6.9, .4, '#2b5d8a']]) { B.cyl('plain', x, 0, z, .36, .36, 1.05, c, 14); for (const y of [.33, .68]) B.cyl('plain', x, y, z, .38, .38, .05, c, 14, false); }
    for (const x of [-2.7, 2.7]) { B.box('plain', x, 0, 0, .5, .05, .9, '#3a3d40'); B.box('plain', x, 0, 0, .28, 3.6, .3, '#e0a21a'); B.box('plain', x, 3.6, 0, .34, .2, .4, '#3a3d40'); } B.box('plain', 0, 3.7, 0, 5.7, .2, .26, '#e0a21a'); for (const x of [-1.2, 1.2]) B.box('plain', x, .001, 0, .14, .02, 5.6, '#e8c51c', 0, 'plain');
    for (const [x, z, w, d] of [[1.4, 2.7, 1.1, .8], [-.9, -2.9, .8, .7]]) B.dome('plain', x, -.03, z, w * .5, '#2a2622', 12, 2, .09);
    for (const z of [-3.2, 1.4]) for (const x of [-3, 3]) { B.box('plain', x, 4.72, z, 2.5, .1, .42, '#d9d6cc'); B.box('glow', x, 4.67, z, 2.36, .05, .28, '#fff7e2'); }
    { const w = 5.2, i = 0; B.panel('signs', 3.6, 3.35, -6.86, w, 1.3, [0, .875, .25, 1]); } B.panel('boards', -7.92, 0, 0, .01, .01, [0, 0, .1, .1]);
    for (const m in B.b) { const me = new THREE.Mesh(B.b[m].geo(), MATS[m]); me.receiveShadow = true; me.castShadow = m === 'plain'; s.add(me); }
    this.cal = cnv(256, 320, () => { }); this.calT = tex(this.cal, false); const cm = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.44), new THREE.MeshLambertMaterial({ map: this.calT })); cm.position.set(-.55, 2.35, -6.9); s.add(cm);
    s.add(new THREE.HemisphereLight(0xfff1dc, 0x5a4c40, 1.55)); const k = this.key = new THREE.SpotLight(0xfff0d8, 190, 16, .85, .7, 1.7); k.position.set(2.6, 4.6, -4); k.target.position.set(0, .3, 0); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.bias = -.0006; s.add(k, k.target); const f = new THREE.PointLight(0xffd9a8, 34, 12, 1.6); f.position.set(-3, 3.6, 2.6); s.add(f); s.traverse(o => { if (o.isLight) o.layers.enable(1); });
    this.cam = new THREE.PerspectiveCamera(38, 1, .1, 60); this.cam.layers.enable(1); this.sw = 0;
  }
  // the car wears its damage
  look() { const c = RUN ? RUN.car : { hp: 100 }; P.wear(c.hp); }
  open() {
    this.on = true; this.s.add(P.g); P.g.position.set(0, 0, 0); P.g.rotation.set(0, 0, 0); P.setView(false); P.tilt.position.y = 0; this.lit = G.lights.map(l => l.visible); G.lights.forEach(l => l.visible = false); P.brakeL.material.color.set(0x6b0f0a); this.s.environment = G.env && G.env.texture; for (const m of ['shop', 'glass', 'brick', 'office']) MATS[m].emissiveIntensity = 0; MATS.signs.emissiveIntensity = .5; MATS.siding.color.set('#ffffff'); this.calendar(); this.look();
  }
  close() { if (!this.on) return; this.on = false; scene.add(P.g); setSky(skyNow); }
  calendar() { const j = jobAt(RUN.i), g = this.cal.getContext('2d'); g.fillStyle = '#f4f0e4'; g.fillRect(0, 0, 256, 320); g.fillStyle = '#b9271c'; g.fillRect(0, 0, 256, 78); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 46px "Barlow Condensed",Arial'; g.fillText(j.m, 128, 42); g.strokeStyle = '#a8a08c'; g.lineWidth = 2; for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) { g.strokeRect(12 + x * 33, 92 + y * 42, 33, 42); } g.fillStyle = '#2b2824'; g.font = '700 17px "Barlow Condensed",Arial'; for (let i = 0; i < 30; i++) g.fillText(i + 1, 24 + i % 7 * 33, 106 + (i / 7 | 0) * 42); g.strokeStyle = '#c8281c'; g.lineWidth = 5; g.beginPath(); g.arc(28 + 5 * 33, 114 + 42, 19, 0, 7); g.stroke(); this.calT.needsUpdate = true; }
  frame(dt) {
    this.sw += dt; const w = innerWidth, h = innerHeight, wide = w > 860 || (w > h && w >= 560), sag = P.tires.map(t => t <= 0); let sx = 0, sz = 0; sag.forEach((f, i) => { if (f) { sx += i < 2 ? -.014 : .014; sz += i % 2 ? -.02 : .02; } }); P.tilt.rotation.set(sx, 0, sz); P.wheels.forEach((q, i) => { q.h.position.y = sag[i] ? .27 : .33; q.h.scale.y = sag[i] ? .86 : 1; q.h.rotation.y = i < 2 ? -.32 : 0; });
    const a = this.yaw + Math.sin(this.sw * .25) * .07, d = wide ? 7.6 : 9.2; this.cam.position.set(Math.sin(a) * d * Math.cos(this.pitch), .75 + Math.sin(this.pitch) * d, -Math.cos(a) * d * Math.cos(this.pitch)); this.cam.position.x = clamp(this.cam.position.x, -7.4, 7.4); this.cam.position.z = clamp(this.cam.position.z, -6.4, 6.4); this.cam.lookAt(0, .72, 0); this.cam.aspect = w / h; this.cam.fov = wide ? 40 : 66;
    const pw = wide ? (h <= 520 ? w * .46 : Math.min(480, w * .44)) : 0, ph = wide ? 0 : h * .56; this.cam.setViewOffset(w, h, pw / 2, ph / 2 - (wide ? 0 : 20), w, h); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
    for (const t of this.tags) { _v.set(...t.at); const back = (this.cam.position.x * _v.x * 1.2 + this.cam.position.z * _v.z * .5) < -1.2 && Math.abs(_v.x) > .5; _v.project(this.cam); t.el.style.transform = `translate(${((_v.x + 1) / 2 * w).toFixed(1)}px,${((1 - _v.y) / 2 * h).toFixed(1)}px)`; t.el.classList.toggle('far', back); }
  }
}
let GAR;
function openShop() { G.mode = 'career'; G.state = 'shop'; giveCar(RUN.car); applyUps(); GAR.open(); uiShop(); }
function closeGarage() { if (GAR) GAR.close(); $('shop').hidden = true; }
