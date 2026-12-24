// One year in Omaha: twelve jobs, one car. Money, repairs, strikes.
const YEAR = [
  { m: 'January', id: 'first', t: 'First day', d: 'A lunch across town. Learn the car. Learn the holes.', a: 'crossroads', b: 'aksarben', sky: 'day', diff: 1, zones: 2, w: ['jump', 'lane'], shut: 0 },
  { m: 'February', id: 'freeze', t: 'Freeze, thaw, repeat', d: 'It snowed. It melted. It snowed. The road gave up.', a: 'aksarben', b: 'dundee', sky: 'snow', diff: 1, zones: 2, w: ['mill', 'jump'], shut: 0 },
  { m: 'March', id: 'reuben', t: 'The Reuben run', d: 'Blackstone, birthplace of the Reuben. Farnam is torn up for the streetcar, of course.', a: 'benson', b: 'blackstone', sky: 'gold', diff: 2, zones: 3, w: ['jump', 'flag', 'crane'], shut: 0 },
  { m: 'April', id: 'showers', t: 'April showers', d: 'Every hole is full of water. Good luck guessing how deep.', a: 'blackstone', b: 'north', sky: 'rain', diff: 3, zones: 3, w: ['water', 'jump', 'slalom'], shut: 0 },
  { m: 'May', id: 'rich', t: 'Shareholder weekend', d: 'First one without the old man, so every rich person alive flew in to pay respects. None of them look both ways.', a: 'crossroads', b: 'oldmarket', sky: 'day', diff: 2, zones: 2, w: ['crane', 'jump'], shut: 0, ev: 'rich' },
  { m: 'June', id: 'series', t: 'The Series', d: 'Peanuts to the ballpark, through the biggest tailgate in the state. Heads up.', a: 'uno', b: 'ballpark', sky: 'gold', diff: 2, zones: 3, w: ['jump', 'slalom', 'flag'], shut: 1, ev: 'series' },
  { m: 'July', id: 'commute', t: 'The long way home', d: 'Boys Town after dark. The streetlights are more of a suggestion.', a: 'boystown', b: 'uno', sky: 'night', diff: 3, zones: 4, w: ['crane', 'jump', 'water', 'lane'], shut: 1 },
  { m: 'August', id: 'storm', t: 'Storm season', d: 'The charge nurse needs it now. The sky disagrees.', a: 'southo', b: 'medcenter', sky: 'rain', diff: 4, zones: 3, w: ['water', 'jump', 'slalom'], shut: 1 },
  { m: 'September', id: 'zoo', t: 'Zoo break', d: 'Somebody left a gate open. You have the penguins\u2019 fish.', a: 'medcenter', b: 'zoo', sky: 'day', diff: 2, zones: 3, w: ['trench', 'jump', 'pave'], shut: 1, ev: 'zoo' },
  { m: 'October', id: 'cones', t: 'Cone harvest', d: 'The city has to spend the rest of the budget by Friday.', a: 'westroads', b: 'dundee', sky: 'gold', diff: 3, zones: 8, w: ['jump', 'slalom', 'flag', 'crane', 'jump', 'trench', 'lane', 'water'], shut: 2 },
  { m: 'November', id: 'snow', t: 'First snow', d: 'Everyone forgot how to drive. Again.', a: 'oakview', b: 'uno', sky: 'snow', diff: 3, zones: 4, w: ['mill', 'jump', 'flag', 'slalom'], shut: 1 },
  { m: 'December', id: 'flight', t: 'The last flight out', d: 'Westroads to Eppley at night, on whatever is left of your car.', a: 'westroads', b: 'eppley', sky: 'night', diff: 4, zones: 6, w: ['jump', 'crane', 'water', 'slalom', 'flag', 'jump'], shut: 2 },
];
TRIPS.length = 0; TRIPS.push(...YEAR);
const UPS = { // three levels each
  shocks: { n: 'Shocks', c: 320, v: [1, .66, .48, .34], d: l => `Potholes hurt ${[34, 52, 66][l]}% less` }, tread: { n: 'Tires', c: 260, v: [1, .5, .33, .2], d: l => `Wear ${[50, 67, 80][l]}% slower` },
  bar: { n: 'Armor', c: 240, v: [1, .5, .36, .24], d: l => `Crashes hurt ${[50, 64, 76][l]}% less` }, tune: { n: 'Engine', c: 360, d: l => `${[16, 30, 44][l]}% quicker, top speed +${[9, 18, 27][l]} mph` },
};
const upLv = k => +((RUN && RUN.ups[k]) || 0), upCost = k => Math.round(UPS[k].c * [1, 2.2, 4][upLv(k)] / 10) * 10;
const PAINT = [['Red', 0xa3150f], ['Black', 0x0b0d10], ['Blue', 0x0c3680], ['Green', 0x0e4524], ['Orange', 0xc04505], ['Purple', 0x3b1170], ['Yellow', 0xdca008, 1], ['White', 0xd8dadb, 1]]; // last value: dark stripes
// how hard the roads bite, month by month; later years keep climbing
const HARD = i => [.6, .7, .8, .88, .98, 1.02, 1.04, 1.06, 1.08, 1.12, 1.16, 1.2][i % 12] * (i < 12 ? 1 : 1.12 + .12 * Math.floor(i / 12));
const TIRE = ['Front left tire', 'Front right tire', 'Rear left tire', 'Rear right tire'];
const KEEP = { ups: {}, paint: 0, paints: [0] }; try { const k = JSON.parse(localStorage.getItem('omaha-car') || 'null'); if (k && k.ups && Array.isArray(k.paints)) Object.assign(KEEP, k); } catch { } // upgrades and paint outlive the year
const newRun = () => ({ v: 2, i: 0, cash: 60, strikes: 0, car: { hp: 100, tires: [1, 1, 1, 1], align: 0, cracks: 0 }, ups: { ...KEEP.ups }, paint: KEEP.paint, paints: [...KEEP.paints], earned: 0, holes: 0, done: [] });
let RUN = null; try { const r = JSON.parse(localStorage.getItem('omaha-run') || 'null'); if (r && r.v === 2 && r.car && Array.isArray(r.car.tires)) RUN = r; } catch { }
const saveRun = () => { if (RUN) { KEEP.ups = { ...RUN.ups }; KEEP.paint = RUN.paint || 0; KEEP.paints = [...(RUN.paints || [0])]; } try { localStorage.setItem('omaha-car', JSON.stringify(KEEP)); RUN ? localStorage.setItem('omaha-run', JSON.stringify(RUN)) : localStorage.removeItem('omaha-run'); } catch { } };
// after December the year repeats with random routes and worse roads
function jobAt(i) {
  if (i < 12) return YEAR[i]; const r = rng(i * 991 + 7), ks = Object.keys(PLACES), base = YEAR[i % 12], y = Math.floor(i / 12); let a, b, n = 0; if (base.ev) { a = base.a; b = base.b; } else do { a = pick(r, ks); b = pick(r, ks); } while (n++ < 60 && (a === b || Math.hypot(PLACES[a].wx - PLACES[b].wx, PLACES[a].wz - PLACES[b].wz) < 1100 || Math.hypot(PLACES[a].wx - PLACES[b].wx, PLACES[a].wz - PLACES[b].wz) > 4200));
  return { ...base, id: 'y' + i, a, b, t: base.ev ? base.t : 'To ' + PLACES[b].n, d: base.ev ? base.d : 'Year ' + (y + 1) + '. Same city, worse roads.', diff: Math.min(5, base.diff + y), zones: base.zones + y, shut: Math.min(2, base.shut + (y > 1)) };
}
// the fare starts high and drains; at the par pace you arrive with a bit under half of it
const payFor = len => Math.round((250 + len / S * 118) / 5) * 5;
const fareLeft = () => G.job ? clamp(1 - (G.total - G.time) / (G.total * 1.42), 0, 1) : 1;
const payNow = () => G.job && fareLeft() > 0 ? Math.max(0, Math.round(G.job.pay * fareLeft()) - (G.fine || 0) + (G.found || 0)) : 0;
const payColor = () => { const m = moodAt(fareLeft()); return m < 2 ? '#8df0b4' : m < 4 ? '#ffc04a' : '#ff6a4a'; };
const takeCar = () => { RUN.car = { hp: P.hp, tires: [...P.tires], align: P.align, cracks: P.cracks }; };
function giveCar(c) { P.hp = c.hp; P.tires = [...c.tires]; P.align = c.align; P.clearGlass(); P.cracks = 0; for (let i = 0; i < Math.min(9, c.cracks); i++) P.crack(i % 3 === 0); P.cracks = c.cracks; }
// what the shop can fix right now
function repairs() {
  const c = RUN.car, o = []; if (c.hp < 99) { const pts = Math.min(25, Math.ceil(100 - c.hp)); o.push({ k: 'body', n: 'Engine and body', s: Math.round(c.hp) + '% left. Fixes ' + pts, c: Math.max(5, Math.round(pts * 5 / 5) * 5), at: [0, 1.0, -1.5], do() { c.hp = Math.min(100, c.hp + pts); } }); }
  c.tires.forEach((t, i) => { if (t < .97) o.push({ k: 't' + i, n: TIRE[i], s: t <= 0 ? 'Flat' : Math.round(t * 100) + '% left', c: t <= 0 ? 70 : Math.max(15, Math.round((1 - t) * 65 / 5) * 5), bad: t <= 0, at: [i % 2 ? 1 : -1, .42, i < 2 ? -1.38 : 1.38], do() { c.tires[i] = 1; } }); });
  if (c.cracks) o.push({ k: 'glass', n: 'Windshield', s: c.cracks + (c.cracks > 1 ? ' cracks' : ' crack'), c: Math.min(130, 40 + c.cracks * 12), at: [0, 1.36, -.35], do() { c.cracks = 0; } });
  if (Math.abs(c.align) > .1) o.push({ k: 'align', n: 'Alignment', s: Math.abs(c.align) > .5 ? 'Wheel shakes badly' : 'Wheel shakes', c: 55, at: [0, .34, -2.25], do() { c.align = 0; } });
  return o;
}
function buy(k) {
  const f = repairs().find(r => r.k === k), pay = c => { if (RUN.cash < c) { SND.no(); return false; } RUN.cash -= c; return true; }; RUN.paints = RUN.paints || [0];
  if (f) { if (!pay(f.c)) return; f.do(); SND.wrench(); } else if (UPS[k] && upLv(k) < 3) { if (!pay(upCost(k))) return; RUN.ups[k] = upLv(k) + 1; SND.wrench(); } else if (/^p\d$/.test(k)) { const i = +k[1]; if (!RUN.paints.includes(i)) { if (!pay(90)) return; RUN.paints.push(i); } RUN.paint = i; SND.burst(.5, 'highpass', 3000, .2); } else return;
  saveRun(); giveCar(RUN.car); applyUps(); GAR.look(); shopPanel();
}
const applyUps = () => { const own = RUN && (G.mode === 'career' || (G.mode === 'daily' && G.daily.own)), u = own ? RUN.ups : {}; G.ups = u; P.tune = +(u.tune || 0); P.bar.visible = !!u.bar; const c = PAINT[own ? RUN.paint || 0 : 0]; P.paint.color.set(c[1]); HW.stripe.value.set(c[2] ? 0x101214 : 0xe2dfd6); };
function startYear(fresh) { if (fresh || !RUN) RUN = newRun(); saveRun(); G.mode = 'career'; if (RUN.i === 0 && !RUN.last) startJob(); else { G.shopBack = false; openShop(); } }
function startJob() { G.shopBack = false; G.mode = 'career'; closeGarage(); const j = jobAt(RUN.i); runJob(j, 5000 + RUN.i * 131 + (Math.random() * 60 | 0)); giveCar(RUN.car); applyUps(); }
function runJob(j, seed) { G.trip = j; G.auto = false; const p = setup(PLACES[j.a], PLACES[j.b], { ...j, seed, who: 0, weird: WMONTH[j.id] ? j.id : YEAR[(RUN ? RUN.i : 0) % 12].id }); G.total = G.time = pace(p, j.diff); { const f = findPath(PLACES[j.a], PLACES[j.b]); G.job = { pay: payFor(f.len), len: f.len }; } /* the meter pays the short way, closed streets and all */; CUS.dress(PEOPLE[j.id] ? j.id : YEAR[Math.max(0, RUN ? RUN.i % 12 : 0)].id); CUS.place(G.dest, HZ.planned.legs[HZ.planned.legs.length - 1].dir); G.fine = G.found = 0; begin(PLACES[j.b].n, j.m || ''); }
function startTrip(t) { G.mode = 'trip'; closeGarage(); runJob(t, 1000 + TRIPS.indexOf(t) * 77 + (Math.random() * 50 | 0)); applyUps(); }
// a job is over: get paid, or don't
function settle(ok, why) {
  const j = G.trip, s = G.stats; takeCar(); RUN.holes += s.hit; RUN.scared = (RUN.scared || 0) + (s.scared || 0); const L = { t: j.t, m: j.m, ok, why, pay: 0, streak: 0, hit: s.hit, mood: G.mood || 0, who: CUS.p[0], line: CUS.line };
  if (ok) { L.pay = payNow(); L.streak = s.best >= 5 && L.pay ? Math.min(60, s.best * 4) : 0; const sum = L.pay + L.streak; RUN.cash += sum; RUN.earned += sum; RUN.done[RUN.i] = L.pay ? 1 : 0; if (!L.pay) RUN.strikes++; }
  RUN.last = L; const finale = RUN.i === 11; if (why === 'wreck') return endRun('wreck'); if (RUN.strikes >= 3) return endRun('fired'); if (RUN.car.hp < 20) { RUN.car.hp = 20; L.ties = 1; } if (!(finale && !ok)) RUN.i++; // Pete never sends you out on less than 20%
  if (finale && ok) { G.best.year = Math.max(G.best.year || 0, RUN.earned); G.best.endless = 1; save(); saveRun(); return endRun('won'); } saveRun(); G.shopBack = false; openShop();
}
