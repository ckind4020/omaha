// A new level every day, built from the date. Each month has one theme, and every level in it shares the same madness.
const THEMES = [
  { n: 'The Big Freeze', w: 'Giant snowballs and hungry potholes', k: ['snowball', 'mouth', 'portal'], sky: ['snow', 'day', 'snow', 'night'], hue: 190 },
  { n: 'Hungry Streets', w: 'The potholes have teeth, and there is a fish', k: ['mouth', 'fish', 'portal', 'mouth'], sky: ['snow', 'gold', 'rain'], hue: 300 },
  { n: 'Reuben Madness', w: 'Giant sandwiches, bouncing', k: ['reuben', 'mouth', 'reuben', 'portal'], sky: ['day', 'gold', 'rain'], hue: 40 },
  { n: 'Fish Flood', w: 'Giant fish and a lot of water', k: ['fish', 'portal', 'fish', 'tornado'], sky: ['rain', 'day', 'rain'], hue: 160 },
  { n: 'Money Season', w: 'Giant coins and very rich pedestrians', k: ['coin', 'mouth', 'portal'], sky: ['day', 'gold'], ev: 'rich', hue: 70 },
  { n: 'Baseball Fever', w: 'Giant baseballs and runaway cones', k: ['baseball', 'cones', 'portal', 'baseball'], sky: ['day', 'gold', 'night'], hue: 20 },
  { n: 'Invasion', w: 'UFOs every few blocks', k: ['ufo', 'portal', 'ufo', 'mouth'], sky: ['night', 'gold', 'night'], hue: 110 },
  { n: 'Twister Season', w: 'Tornadoes, with fish in them', k: ['tornado', 'fish', 'tornado', 'portal'], sky: ['rain', 'gold', 'rain'], hue: 230 },
  { n: 'Zoo Break', w: 'The animals are chasing you', k: ['colossus', 'portal', 'mouth'], sky: ['day', 'gold'], ev: 'zoo', hue: 90 },
  { n: 'Cone Uprising', w: 'The cones have had enough', k: ['cones', 'mouth', 'cones', 'portal'], sky: ['gold', 'night', 'day'], hue: 15 },
  { n: 'Leftovers', w: 'Sandwiches, snowballs and a UFO', k: ['reuben', 'snowball', 'ufo', 'portal'], sky: ['gold', 'snow', 'day'], hue: 330 },
  { n: 'Snowed Under', w: 'Giant snowballs, UFOs and shortcuts', k: ['snowball', 'ufo', 'portal', 'mouth'], sky: ['snow', 'night', 'snow', 'gold'], hue: 270 },
];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], FIRST = 2026 * 12 + 11; // levels start December 2026
const pad2 = n => String(n).padStart(2, '0'), mkey = (y, m) => y + '-' + pad2(m + 1);
function today() { // the day flips at midnight in Omaha, for everybody
  if (window.__day) return window.__day; const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date()), v = t => +p.find(q => q.type === t).value; return { y: v('year'), m: v('month') - 1, d: v('day'), left: 1440 - (v('hour') % 24) * 60 - v('minute') };
}
const LV = {};
function level(y, m, d) {
  const id = mkey(y, m) + '-' + pad2(d); if (LV[id]) return LV[id]; const seed = hash2(y * 372 + m * 31 + d, 4021), r = rng(seed), th = THEMES[m], ks = Object.keys(PLACES); for (let i = 0; i < 9; i++) r(); let a, b, n = 0, dist; do { a = pick(r, ks); b = pick(r, ks); dist = Math.hypot(PLACES[a].wx - PLACES[b].wx, PLACES[a].wz - PLACES[b].wz); } while (n++ < 200 && (a === b || dist < 1250 || dist > 3000));
  const dow = new Date(Date.UTC(y, m, d)).getUTCDay(), hard = (dow + 6) % 7, bag = WORKBAG.filter(k => k !== 'jump').sort(() => r() - .5); // Monday is gentle, Sunday is not
  return LV[id] = { id, y, m, d, mk: mkey(y, m), seed, a, b, dow, t: `${The(PLACES[a].n)} to ${PLACES[b].n}`, th, sky: pick(r, th.sky), diff: 1 + Math.round(hard / 2), zones: 3 + (hard > 2) + (hard > 4), w: ['jump', ...bag.slice(0, 4)], shut: hard > 4 ? 1 : 0, ev: th.ev, kinds: th.k, hue: th.hue, face: YEAR[(d * 5 + m) % 12].id };
}
const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
// ---------- your own scores, kept on this device. The shared board is in online.js ----------
const DB = { me: { name: '', m: {} }, rows: [], ref: null, id: null, st: 'wait', busy: 0, dirty: 0 };
try { const o = JSON.parse(localStorage.getItem('omaha-days') || 'null'); if (o && o.m) DB.me = { name: String(o.name || ''), m: o.m }; } catch { }
const keepDays = () => { try { localStorage.setItem('omaha-days', JSON.stringify(DB.me)); } catch { } };
const num = v => typeof v === 'number' && isFinite(v) ? clamp(Math.round(v), 0, 9999) : 0;
const bestOf = (row, L, own) => { const e = row && row.m && row.m[L.mk] && row.m[L.mk][L.d]; return e ? num(own ? e.c : e.f) : 0; };
const monthOf = (row, mk, own) => { const o = row && row.m && row.m[mk]; let n = 0; if (o) for (const d in o) n += Math.min(3000, num(own ? o[d] && o[d].c : o[d] && o[d].f)); return n; };
function record(L, own, score) { const M = DB.me.m[L.mk] = DB.me.m[L.mk] || {}, e = M[L.d] = { f: 0, c: 0, ...M[L.d] }, k = own ? 'c' : 'f', old = num(e[k]); if (score > old) { e[k] = score; keepDays(); share(); } return old; }
// ---------- running one ----------
const DY = { L: null, y: 0, m: 0, own: false, month: false };
function startDaily(own) {
  const L = DY.L; if (own && !RUN) { RUN = newRun(); saveRun(); } DY.own = own; closeGarage(); G.mode = 'daily'; G.daily = { L, own }; runJob({ id: L.face, t: L.t, m: `${MONTHS[L.m]} ${L.d}`, a: L.a, b: L.b, sky: L.sky, diff: L.diff, zones: L.zones, w: L.w, shut: L.shut, ev: L.ev, kinds: L.kinds, hue: L.hue }, L.seed % 1e8); if (L.shut) G.total = G.time = Math.round(G.total * 1.25); if (own) giveCar(RUN.car); applyUps(); P.wear(P.hp);
}
function dailyDone(ok, why) {
  const { L, own } = G.daily, s = G.stats, pay = ok ? payNow() : 0, extra = ok && pay && s.best >= 5 ? Math.min(60, s.best * 4) : 0, care = pay ? Math.round(P.hp * 1.5) : 0, score = pay + extra + care, old = record(L, own, score), up = Math.max(0, score - old); let sub = !ok ? (own ? 'Pete towed it home with 20% left.' : 'Fresh car, though. Go again.') : !score ? 'You got there. You did not get paid.' : old ? (up ? `You beat your ${usd(old)}.` : `Your best is still ${usd(old)}.`) : 'First run on this level.';
  if (own) { takeCar(); if (RUN.car.hp < 20) RUN.car.hp = 20; RUN.cash += up; if (up) sub += old ? ` The extra ${usd(up)} is yours.` : ` ${usd(up)} is yours.`; saveRun(); } const R0 = ranks(L, own, false), i = R0.findIndex(r => r.me), rows = [['Fare', usd(pay)], ['Dodging', usd(extra)], [`Car, ${Math.round(Math.max(0, P.hp))}% left`, usd(care)], ['Place', score && i >= 0 && DB.st === 'on' ? `${i + 1} of ${R0.length}` : 'None yet']]; if (DB.st !== 'on') rows.pop();
  document.body.classList.remove('meet'); $('estrip').innerHTML = ''; uiEnd(ok ? usd(score) : 'The road won', sub, rows, [ok ? 'Beat that' : 'Try again', () => startDaily(own)], [own ? 'Levels and garage' : 'Back to the levels', () => { attract(); uiDaily(); }], ok && score ? 'won' : 'lost'); G.state = 'over';
}
// ---------- the screen ----------
function openDaily() { const t = today(); DY.y = t.y; DY.m = t.m; DY.L = level(t.y, t.m, t.d); DY.month = false; uiDaily(); }
function uiDaily() {
  if (!DY.L) return openDaily(); const t = today(), L = DY.L, now = L.y === t.y && L.m === t.m && L.d === t.d, th = THEMES[DY.m]; only('daily'); document.body.classList.remove('meet'); if (window.scrollTo) window.scrollTo(0, 0);
  $('dday').textContent = now ? `Today, ${MONTHS[L.m]} ${L.d}` : `${WD[L.dow]}, ${MONTHS[L.m]} ${L.d}`; $('droute').textContent = L.t; $('dtheme').textContent = `${L.th.n}. ${L.th.w}.`; const len = LEN[L.id] = LEN[L.id] || findPath(PLACES[L.a], PLACES[L.b]).len; $('dfacts').innerHTML = [['Trip', miles(len) + ' mi'], ['Weather', SKYN[L.sky]], ['Fare up to', usd(payFor(len))], ['Roadwork', L.zones + ' zones']].map(a => `<div><dt>${a[0]}</dt><dd>${a[1]}</dd></div>`).join('');
  const bf = bestOf(DB.me, L, 0), bc = bestOf(DB.me, L, 1); $('dfresh').querySelector('span').textContent = bf ? `Your best: ${usd(bf)}` : 'Same car for everyone'; const lv = RUN ? Object.values(RUN.ups).reduce((a, b) => a + +b, 0) : 0; $('down').querySelector('span').textContent = bc ? `Your best: ${usd(bc)}` : `${RUN ? Math.round(RUN.car.hp) : 100}% condition, ${lv || 'no'} upgrade${lv === 1 ? '' : 's'}`; $('dgar').textContent = `Garage, ${usd(RUN ? RUN.cash : 60)}`;
  $('dmon').textContent = `${MONTHS[DY.m]}: ${th.n}`; $('dprev').disabled = DY.y * 12 + DY.m <= FIRST; $('dnext').disabled = DY.y * 12 + DY.m >= t.y * 12 + t.m; const days = new Date(Date.UTC(DY.y, DY.m + 1, 0)).getUTCDate(), lead = new Date(Date.UTC(DY.y, DY.m, 1)).getUTCDay(), cur = DY.y === t.y && DY.m === t.m; let h = '<i></i>'.repeat(lead);
  for (let d = 1; d <= days; d++) { const lock = cur && d > t.d, q = { mk: mkey(DY.y, DY.m), d }, b = Math.max(bestOf(DB.me, q, 0), bestOf(DB.me, q, 1)), sel = L.y === DY.y && L.m === DY.m && L.d === d; h += `<button data-d="${d}" ${lock ? 'disabled' : ''} class="${b ? 'ok' : ''}${cur && d === t.d ? ' now' : ''}${sel ? ' sel' : ''}" aria-label="${MONTHS[DY.m]} ${d}${b ? ', best ' + usd(b) : ''}${lock ? ', not open yet' : ''}"><b>${d}</b>${b ? `<span>${usd(b)}</span>` : ''}</button>`; } $('dcal').innerHTML = h;
  $('dleft').textContent = t.left ? `Next level in ${Math.floor(t.left / 60)} h ${t.left % 60} min` : ''; if (document.activeElement !== $('dname')) $('dname').value = DB.me.name; board();
}
const LEN = {};
function dailyUI() {
  const on = (id, f) => $(id).addEventListener('click', f), wake = f => () => { SND.start(); f(); }; on('today', openDaily); on('dback', uiMenu); on('dfresh', wake(() => startDaily(false))); on('down', wake(() => startDaily(true))); on('dgar', wake(() => { if (!RUN) { RUN = newRun(); saveRun(); } G.shopBack = true; openShop(); }));
  const mv = n => { const k = DY.y * 12 + DY.m + n; DY.y = Math.floor(k / 12); DY.m = k % 12; const t = today(); DY.L = level(DY.y, DY.m, DY.y === t.y && DY.m === t.m ? t.d : 1); uiDaily(); }; on('dprev', () => mv(-1)); on('dnext', () => mv(1)); $('dcal').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) { DY.L = level(DY.y, DY.m, +b.dataset.d); uiDaily(); } });
  on('bday', () => { DY.month = false; board(); }); on('bmon', () => { DY.month = true; board(); }); on('bfresh', () => { DY.own = false; board(); }); on('bown', () => { DY.own = true; board(); }); $('dform').addEventListener('submit', e => { e.preventDefault(); DB.me.name = $('dname').value.trim().slice(0, 14); keepDays(); $('dname').blur(); share(); board(); }); connect();
}
