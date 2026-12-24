// The shared leaderboard and level links for the public site. Loaded after daily.js, whose store and board it replaces.
const API = 'https://fahubymzgymfestgvbnr.supabase.co/rest/v1/rpc/', APIKEY = 'sb_publishable_OiJ1A-IDvF0In9hO3Ou4jA_ScvOHS5v'; // the public key: it can only call the leaderboard functions
const ME = { id: null, key: null, name: '' }, BC = {}; let joining = null, note = '';
try { const o = JSON.parse(localStorage.getItem('omaha-me') || 'null'); if (o && o.id && o.key) Object.assign(ME, o); } catch { }
const keepMe = () => { try { localStorage.setItem('omaha-me', JSON.stringify(ME)); } catch { } };
async function rpc(fn, a) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
  try { const r = await fetch(API + 'omaha_' + fn, { method: 'POST', headers: { apikey: APIKEY, 'Content-Type': 'application/json' }, body: JSON.stringify(a), signal: c.signal }), j = await r.json().catch(() => null); if (!r.ok) throw new Error(j && j.message || 'http ' + r.status); return j; } finally { clearTimeout(t); }
}
const join = name => ME.id ? Promise.resolve() : joining = joining || rpc('join', { name: name || 'Driver ' + (1000 + Math.random() * 9000 | 0) }).then(j => { Object.assign(ME, j); DB.me.name = j.name; keepMe(); keepDays(); }).finally(() => { joining = null; });
const bkey = (L, own, month) => (month ? L.mk : L.id) + (own ? 'c' : 'f') + (month ? 'm' : '');
async function pull(L, own, month) { const k = bkey(L, own, month), c = BC[k]; if (c && c.busy) return c.busy; const e = BC[k] = { ...c, t: Date.now() }; return e.busy = rpc('board', { day: L.id, own: !!own, month: !!month, me: ME.id }).then(j => { BC[k] = { t: Date.now(), d: j }; DB.st = 'on'; }, () => { BC[k] = { ...c, t: Date.now(), bad: 1 }; if (!c || !c.d) DB.st = 'off'; }).then(() => board()); }
function connect() { DB.st = 'wait'; if (ME.name) DB.me.name = ME.name; }
function share() { }
function ranks() { return []; }
function board() {
  if (!$('daily') || $('daily').hidden || !DY.L) return; for (const [id, on] of [['bday', !DY.month], ['bmon', DY.month], ['bfresh', !DY.own], ['bown', DY.own]]) $(id).setAttribute('aria-pressed', on); $('bmon').textContent = MONTHS[DY.L.m];
  const c = BC[bkey(DY.L, DY.own, DY.month)], rows = c && c.d ? c.d.rows : [], ol = $('dlist'); if (!c || !c.busy && Date.now() - c.t > 20000) pull(DY.L, DY.own, DY.month); ol.textContent = '';
  for (const r of rows) { const li = document.createElement('li'), a = document.createElement('b'), b = document.createElement('span'), v = document.createElement('strong'); a.textContent = r.n; b.textContent = r.name + (r.me ? ' (you)' : ''); v.textContent = usd(r.v); if (r.me) li.className = 'me'; li.append(a, b, v); ol.append(li); }
  $('dnone').hidden = !(c && c.d) || rows.length > 0; $('dnone').textContent = DY.month ? 'Nobody has a score this month yet.' : 'Nobody has finished this one yet. Go be first.';
  $('dnote').textContent = note || (c && c.d ? (ME.id ? '' : 'Pick a name for the board, or just drive and we\u2019ll give you one.') : c && c.bad ? 'The board isn\u2019t loading. You can still drive, and your best stays on this device.' : 'Loading the board\u2026'); $('dnote').hidden = !$('dnote').textContent;
}
async function setName(v) {
  const say = s => { note = s; board(); }; if (!v) return; say('Saving\u2026');
  try { if (ME.id) { ME.name = await rpc('rename', { player: ME.id, key: ME.key, name: v }); keepMe(); } else await join(v); DB.me.name = $('dname').value = ME.name; keepDays(); for (const k in BC) delete BC[k]; say(''); }
  catch (e) { $('dname').value = ME.name; say(e.message === 'bad_name' ? 'That name won\u2019t work. Use 2 to 14 letters or numbers, and keep it clean.' : e.message === 'slow_down' ? 'Too many new names from here today. Try again tomorrow.' : 'That didn\u2019t save. Try again in a minute.'); }
}
// A run is opened when the car starts and closed with its score, so the server knows how long it really took.
const start0 = startDaily; startDaily = function (own) { note = ''; start0(own); const L = G.daily.L; G.daily.run = join().then(() => rpc('start', { player: ME.id, key: ME.key, day: L.id, own: !!own })); G.daily.run.catch(() => { }); };
const rec0 = record; let made = 0; record = function (L, own, score) { made = score; return rec0(L, own, score); };
const done0 = dailyDone; dailyDone = function (ok, why) {
  const { L, own, run } = G.daily, secs = Math.max(1, Math.round(G.t - G.stats.t0)); made = 0; const st = DB.st; DB.st = 'off'; done0(ok, why); DB.st = st; const score = made; if (!ok || !score) return;
  const row = document.createElement('div'), a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = 'Place'; b.textContent = '\u2026'; row.append(a, b); $('er').append(row); const sb = document.createElement('button'); sb.id = 'esh'; sb.textContent = 'Challenge a friend'; sb.onclick = () => sendLink(L, score, sb); $('eb').before(sb);
  (async () => { try { const id = await run; await rpc('finish', { run: id, key: ME.key, score, secs }); delete BC[bkey(L, own, true)]; delete BC[bkey(L, own, false)]; await pull(L, own, false); const d = BC[bkey(L, own, false)].d, me = d && d.rows.find(r => r.me); b.textContent = me ? `${me.n} of ${d.count}` : 'Posted'; } catch { b.textContent = 'Didn\u2019t post'; } })();
};
const end0 = uiEnd; uiEnd = function (...a) { const o = $('esh'); if (o) o.remove(); return end0(...a); };
async function sendLink(L, score, btn) {
  const url = location.origin + location.pathname + '?d=' + L.id, text = `I made ${usd(score)} on Omaha, ${MONTHS[L.m]} ${L.d}. Beat that.`, was = btn.textContent;
  try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: 'Omaha', text, url }); else { await navigator.clipboard.writeText(text + ' ' + url); btn.textContent = 'Link copied'; setTimeout(() => { btn.textContent = was; }, 2200); } } catch (e) { if (e.name !== 'AbortError') { btn.textContent = url; } }
}
// ?d=2026-12-24 opens that day's level, if it is open yet.
function openLink() { const q = /[?&]d=(\d{4})-(\d\d)-(\d\d)/.exec(location.search); if (!q) return; const y = +q[1], m = q[2] - 1, d = +q[3], t = today(), n = y * 372 + m * 31 + d; if (m < 0 || m > 11 || d < 1 || d > new Date(Date.UTC(y, m + 1, 0)).getUTCDate() || y * 12 + m < FIRST || n > t.y * 372 + t.m * 31 + t.d) return; openDaily(); DY.y = y; DY.m = m; DY.L = level(y, m, d); uiDaily(); }
$('dform').addEventListener('submit', e => { e.preventDefault(); e.stopImmediatePropagation(); const v = $('dname').value.trim(); $('dname').blur(); setName(v); });
